#!/usr/bin/env python3
"""Export verified Phase B3 rows to a local Phase 3 snapshot without starting FastAPI.

The three bundled canonical Python modules are byte-for-byte copies of the reviewed
source archive. In an integrated GeoMine checkout, these same imports resolve to
that checkout's canonical modules. No scoring or distance policy is reimplemented.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import importlib.metadata
import json
import math
import os
import platform
import time
import warnings
from collections import defaultdict
from datetime import UTC, datetime
from pathlib import Path

import numpy as np  # noqa: E402
import polars as pl  # noqa: E402
from pyproj import CRS, Transformer  # noqa: E402

from geomine_iocg_prospectivity.explanation import (  # noqa: E402
    COMPONENTS,
    CRITERION_DESCRIPTIONS,
    explain_cell,
)
from geomine_iocg_prospectivity.paths import ROOT
from geomine_iocg_prospectivity.phase1b_dataset import (  # noqa: E402
    cell_id,
    grid_index,
    sha256_file,
)
from geomine_iocg_prospectivity.pipeline.provenance import git_revision
from geomine_iocg_prospectivity.serving_contract import (  # noqa: E402
    CONFIG_PATH,
    MODEL_VERSION,
    load_known_deposits,
    load_serving_cells,
)

SOURCE_REVISION = git_revision(ROOT)
SCHEMA_VERSION = "geomine-snapshot-v1"
GRID_M = 5000
RESULTS = ROOT / "docs/phases/p1/phase-b3/results"
TO_GRID = Transformer.from_crs("EPSG:4326", "EPSG:3577", always_xy=True)
TO_WGS = Transformer.from_crs("EPSG:3577", "EPSG:4326", always_xy=True)
DEFAULT_OUTPUT = ROOT / "frontend/public/snapshot"
GRID_COLUMNS = [
    "cell_id",
    "grid_row",
    "grid_col",
    "longitude",
    "latitude",
    "score",
    "percentile",
    "source",
    "energy",
    "pathway",
    "deposition",
    "known_iocg",
    "chunk",
]


def write_json(path: Path, value: object) -> None:
    """Use strict JSON so invalid scientific values cannot become NaN literals."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )


def file_record(path: Path, logical_name: str | None = None) -> dict:
    return {
        "path": logical_name or path.relative_to(ROOT).as_posix(),
        "sha256": sha256_file(path),
        "bytes": path.stat().st_size,
    }


def source_identity(inputs: list[dict], code: list[dict]) -> str:
    """Identify actual input/code bytes, including ZIP checkouts and dirty trees."""
    content = {
        "inputs": sorted(inputs, key=lambda item: item["path"]),
        "code": sorted(code, key=lambda item: item["path"]),
    }
    return (
        "sha256:"
        + hashlib.sha256(
            json.dumps(content, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest()
    )


def checked_result(name: str, manifest: dict) -> Path:
    path = RESULTS / name
    key = f"docs/phases/p1/phase-b3/results/{name}"
    expected = manifest["outputs"][key]
    if sha256_file(path) != expected["sha256"] or path.stat().st_size != expected["bytes"]:
        raise ValueError(f"Reviewed result differs from its B3 manifest: {name}")
    return path


def assert_finite_cells(cells: pl.DataFrame) -> None:
    """Add explicit null/finite/type checks to the canonical frozen-table validator."""
    if cells["cell_id"].null_count() or cells["model_version"].null_count():
        raise ValueError("Null serving identifiers or model versions")
    for name in ("grid_row", "grid_col"):
        if cells.schema[name] not in (pl.Int32, pl.Int64):
            raise ValueError(f"Grid indices must be integers: {name}")
    for name in ("known_iocg",):
        if cells.schema[name] != pl.Boolean or cells[name].null_count():
            raise ValueError(f"Serving labels must be non-null booleans: {name}")
    names = [
        "longitude",
        "latitude",
        "x_m",
        "y_m",
        "improved_baseline_score",
        "selected_percentile",
        *[f"component_{c}" for c in COMPONENTS],
    ]
    for name in names:
        if cells[name].null_count() or not np.isfinite(cells[name].to_numpy()).all():
            raise ValueError(f"Non-finite or missing serving numeric field: {name}")
    if cells.filter(
        (pl.col("improved_baseline_score") < 0) | (pl.col("improved_baseline_score") > 100)
    ).height:
        raise ValueError("E2 score outside [0, 100]")
    statuses = set(cells["label_status"].unique().to_list())
    if statuses != {"positive", "unlabelled"}:
        raise ValueError(f"Unexpected positive/unlabelled semantics: {statuses}")
    if not (cells["known_iocg"] == (cells["label_status"] == "positive")).all():
        raise ValueError("Known-IOCG flag disagrees with label status")


def export_targets(cells: pl.DataFrame, manifest: dict) -> list[dict]:
    """Preserve the verified saved list and derive explanations from canonical code."""
    path = checked_result("greenfield_targets.csv", manifest)
    targets = pl.read_csv(path)
    if (
        targets["cell_id"].n_unique() != targets.height
        or targets["rank"].n_unique() != targets.height
    ):
        raise ValueError("Duplicate saved target IDs or ranks")
    if targets["rank"].to_list() != list(range(1, targets.height + 1)):
        raise ValueError("Saved target ranks must be consecutive in stored order")
    by_id = {r["cell_id"]: r for r in cells.iter_rows(named=True)}
    output = []
    previous = []
    for saved in targets.iter_rows(named=True):
        row = by_id.get(saved["cell_id"])
        if row is None:
            raise ValueError(f"Saved target not in serving support: {saved['cell_id']}")
        for target_name, cell_name in [
            ("longitude", "longitude"),
            ("latitude", "latitude"),
            ("selected_score", "improved_baseline_score"),
            ("selected_percentile", "selected_percentile"),
        ]:
            if not math.isclose(saved[target_name], row[cell_name], rel_tol=0, abs_tol=1e-10):
                raise ValueError(f"Saved target {target_name} differs: {saved['cell_id']}")
        distance = saved["nearest_coordinate_valid_workbook_deposit_m"]
        if not math.isfinite(distance) or distance < 10000:
            raise ValueError("Invalid saved target exclusion distance")
        if row["improved_baseline_score"] <= 0:
            raise ValueError("Saved target must have a strictly positive E2 score")
        if any(math.hypot(row["x_m"] - p["x_m"], row["y_m"] - p["y_m"]) < 20000 for p in previous):
            raise ValueError("Saved targets violate 20 km projected spacing")
        previous.append(row)
        explanation = explain_cell(row)
        output.append(
            {
                "rank": saved["rank"],
                "cell_id": row["cell_id"],
                "latitude": row["latitude"],
                "longitude": row["longitude"],
                "score": row["improved_baseline_score"],
                "percentile": row["selected_percentile"],
                "percentile_interpretation": "average rank among all study cells",
                "components": explanation["components"],
                "model_version": MODEL_VERSION,
                "nearest_known_deposit_km": distance / 1000,
                "geological_reason": " ".join(
                    explanation["favorable_evidence"] + explanation["limiting_evidence"]
                ),
            }
        )
    return output


def geometry_fixtures(cells: pl.DataFrame, projection: str) -> tuple[dict, list[float]]:
    """Reference vertices, containing-cell cases, shared edges and display curvature."""
    vertices = set()
    for r, c in cells.select("grid_row", "grid_col").iter_rows():
        vertices.update(((r, c), (r, c + 1), (r + 1, c), (r + 1, c + 1)))
    ordered_vertices = sorted(vertices)
    rr = np.array([v[0] for v in ordered_vertices], dtype=float)
    cc = np.array([v[1] for v in ordered_vertices], dtype=float)
    lo, la = TO_WGS.transform(cc * GRID_M, rr * GRID_M)
    shared = {v: [float(lon), float(lat)] for v, lon, lat in zip(ordered_vertices, lo, la)}
    bounds = [float(lo.min()), float(la.min()), float(lo.max()), float(la.max())]
    ids = [
        "r-451_c175",
        "r-422_c45",
        "r-332_c101",
        cells["cell_id"][0],
        cells["cell_id"][-1],
    ]
    fixture_cells = []
    for identifier in dict.fromkeys(ids):
        row = cells.filter(pl.col("cell_id") == identifier).row(0, named=True)
        r, c = row["grid_row"], row["grid_col"]
        ring = [
            shared[(r, c)],
            shared[(r, c + 1)],
            shared[(r + 1, c + 1)],
            shared[(r + 1, c)],
            shared[(r, c)],
        ]
        fixture_cells.append(
            {
                "cell_id": identifier,
                "grid_row": r,
                "grid_col": c,
                "centroid_projected": [row["x_m"], row["y_m"]],
                "centroid_wgs84": [row["longitude"], row["latitude"]],
                "corners_wgs84": ring,
            }
        )
    queries = []
    support = set(cells["cell_id"].to_list())
    for name, lat, lon in [
        ("Cloncurry", -20.70, 140.50),
        ("Tennant Creek", -19.65, 134.19),
        ("Outside support", 0, 0),
    ]:
        x, y = TO_GRID.transform(lon, lat)
        r, c = grid_index(x, y, GRID_M)
        identifier = cell_id(r, c)
        queries.append(
            {
                "name": name,
                "latitude": lat,
                "longitude": lon,
                "x_m": x,
                "y_m": y,
                "cell_id": identifier if identifier in support else None,
            }
        )
    edge_cases = []
    for y in [-2255000.01, -2255000.0, -2254999.99, -0.01, 0.0, 0.01]:
        x = 877500.0
        lon, lat = TO_WGS.transform(x, y)
        r, c = grid_index(x, y, GRID_M)
        edge_cases.append(
            {
                "x_m": x,
                "y_m": y,
                "longitude": lon,
                "latitude": lat,
                "grid_row": r,
                "grid_col": c,
                "exact_projected_boundary": y % GRID_M == 0,
            }
        )
    # A cell polygon uses straight Mercator segments between transformed corners.
    # Measure chord midpoint error in the analysis CRS over every unique grid edge.
    edges = set()
    for r, c in cells.select("grid_row", "grid_col").iter_rows():
        edges.update(
            (
                ((r, c), (r, c + 1)),
                ((r, c + 1), (r + 1, c + 1)),
                ((r + 1, c), (r + 1, c + 1)),
                ((r, c), (r + 1, c)),
            )
        )
    edge_list = list(edges)
    a = np.array([[v[0][1] * GRID_M, v[0][0] * GRID_M] for v in edge_list], dtype=float)
    b = np.array([[v[1][1] * GRID_M, v[1][0] * GRID_M] for v in edge_list], dtype=float)
    to_mercator = Transformer.from_crs("EPSG:3577", "EPSG:3857", always_xy=True)
    from_mercator = Transformer.from_crs("EPSG:3857", "EPSG:3577", always_xy=True)
    ax, ay = to_mercator.transform(a[:, 0], a[:, 1])
    bx, by = to_mercator.transform(b[:, 0], b[:, 1])
    mx, my = from_mercator.transform((np.array(ax) + bx) / 2, (np.array(ay) + by) / 2)
    error = np.hypot(mx - (a[:, 0] + b[:, 0]) / 2, my - (a[:, 1] + b[:, 1]) / 2)
    if float(error.max()) > 1.0:
        raise ValueError("Undensified browser edges exceed the declared 1 m display tolerance")
    return {
        "crs": "EPSG:3577",
        "proj4": projection,
        "grid_origin_m": [0, 0],
        "grid_resolution_m": GRID_M,
        "transform_tolerance_m": 0.01,
        "display_edge_tolerance_m": 1,
        "shared_vertex_count": len(vertices),
        "tested_unique_edges": len(edges),
        "max_mercator_chord_midpoint_error_in_analysis_m": float(error.max()),
        "cells": fixture_cells,
        "queries": queries,
        "negative_row_edge_cases": edge_cases,
        "boundary_policy": "floor(x / 5000), floor(y / 5000); exact lines belong to north/east cells; inverse transform floating point may move an exactly constructed geographic line by tiny roundoff",
    }, bounds


def export_snapshot(
    cells_path: Path, audit_path: Path, output: Path, generated_at: str | None = None
) -> dict:
    start = time.perf_counter()
    b3_manifest = json.loads((RESULTS / "manifest.json").read_text())
    config = json.loads(CONFIG_PATH.read_text())
    grid_manifest = json.loads((ROOT / "data/processed/phase-1b/phase1b_manifest.json").read_text())
    if grid_manifest.get("resolution_m") != GRID_M or grid_manifest.get("grid_origin_m") != [0, 0]:
        raise ValueError(
            "Recorded analysis-grid origin or resolution disagrees with serving contract"
        )
    if sha256_file(CONFIG_PATH) != b3_manifest["config_sha256"]:
        raise ValueError("Feature configuration differs from B3 manifest")
    cells = load_serving_cells(cells_path)
    assert_finite_cells(cells)
    deposits = load_known_deposits(audit_path)
    audit = pl.read_parquet(audit_path)
    targets = export_targets(cells, b3_manifest)
    metrics_path = checked_result("metrics.csv", b3_manifest)
    with metrics_path.open(newline="") as stream:
        metrics = []
        for row in csv.DictReader(stream):
            metrics.append(
                {
                    k: v
                    if k in {"fold", "model"}
                    else (
                        int(v)
                        if k
                        in {
                            "cells",
                            "positives",
                            "zero_scores",
                            "cells_in_ties",
                            "distinct_scores",
                        }
                        else float(v)
                    )
                    for k, v in row.items()
                }
            )
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", UserWarning)
        projection = CRS.from_epsg(3577).to_proj4().replace(" +type=crs", "")
    fixtures, bounds = geometry_fixtures(cells, projection)
    if generated_at is None:
        epoch = os.getenv("SOURCE_DATE_EPOCH")
        instant = datetime.fromtimestamp(int(epoch), UTC) if epoch else datetime.now(UTC)
        generated_at = instant.isoformat(timespec="seconds").replace("+00:00", "Z")
    zero = cells.filter(pl.col("improved_baseline_score") == 0)
    in_footprint = audit.filter(pl.col("in_footprint"))
    covered = in_footprint.filter(pl.col("in_modelling_coverage"))
    if set(covered["cell_id"].to_list()) != set(
        cells.filter(pl.col("known_iocg"))["cell_id"].to_list()
    ):
        raise ValueError("Deposit audit coverage disagrees with serving positive cells")
    inputs = [
        file_record(cells_path, "data/processed/phase-b3/phase_b3_cells.parquet"),
        file_record(audit_path, "data/processed/phase-1b/phase1b_deposit_audit.parquet"),
        file_record(CONFIG_PATH),
        file_record(RESULTS / "manifest.json"),
        file_record(metrics_path),
        file_record(RESULTS / "greenfield_targets.csv"),
        file_record(ROOT / "data/processed/phase-1b/phase1b_manifest.json"),
    ]
    code = [
        file_record(ROOT / f)
        for f in [
            "src/geomine_iocg_prospectivity/pipeline/snapshot.py",
            "src/geomine_iocg_prospectivity/explanation.py",
            "src/geomine_iocg_prospectivity/serving_contract.py",
            "src/geomine_iocg_prospectivity/phase1b_dataset.py",
        ]
    ]
    revision = source_identity(inputs, code)
    distribution = [{"label": "0", "min": 0, "max": 0, "count": zero.height}]
    for lower in range(0, 100, 20):
        count = cells.filter(
            (pl.col("improved_baseline_score") > lower)
            & (pl.col("improved_baseline_score") <= lower + 20)
        ).height
        distribution.append(
            {
                "label": f">{lower}–{lower + 20}",
                "min": lower,
                "max": lower + 20,
                "count": count,
            }
        )
    counts = {
        "cells": cells.height,
        "zero_score_cells": zero.height,
        "nonzero_score_cells": cells.height - zero.height,
        "known_iocg_records": deposits.height,
        "covered_iocg_records": covered.height,
        "positive_cells": int(cells["known_iocg"].sum()),
        "saved_targets": len(targets),
        "audited_cell_ids": in_footprint["cell_id"].n_unique(),
        "zero_score_percentile": zero["selected_percentile"][0],
        "coordinate_valid_workbook_records_for_saved_distances": b3_manifest[
            "target_exclusion_deposit_count"
        ],
    }
    metadata = {
        "schema_version": SCHEMA_VERSION,
        "mode": "snapshot",
        "generated_at": generated_at,
        "source_revision": revision,
        "git_revision": SOURCE_REVISION,
        "source_kind": "SHA-256 of actual input/configuration and producer code records",
        "study_area": "Tennant Creek–Mount Isa IOCG study footprint",
        "grid_resolution_m": GRID_M,
        "grid_crs": "EPSG:3577",
        "display_crs": "EPSG:4326",
        "grid_origin_m": [0, 0],
        "grid_proj4": projection,
        "cell_count": cells.height,
        "bounds": bounds,
        "counts": counts,
        "data_sources": [
            "Geoscience Australia TISA IOCG normalized criterion rasters",
            "Australian mineral deposits workbook 149917_01_1.xlsx (audit overlay and producer-recorded saved target distances)",
        ],
        "feature_definitions": config["features"],
        "component_definitions": config["components"],
        "criterion_descriptions": CRITERION_DESCRIPTIONS,
        "selected_model": {
            "name": "E2 expanded geological baseline",
            "version": MODEL_VERSION,
            "score_formula": "100 * (source * energy * pathway * deposition) ** 0.25",
            "component_rule": "maximum of two available normalized criteria / 1000",
            "probability": False,
        },
        "evaluated_alternatives": [
            "E0 geological baseline",
            "E3 logistic",
            "E3 bagged logistic",
        ],
        "comparison_only": "GA expert final potential; never a predictor",
        "spatial_validation": metrics,
        "score_distribution": distribution,
        "score_summary": {
            "min": cells["improved_baseline_score"].min(),
            "max": cells["improved_baseline_score"].max(),
            "mean": cells["improved_baseline_score"].mean(),
            "median": cells["improved_baseline_score"].median(),
        },
        "capabilities": {
            "targetMode": "saved",
            "hasDepositSubtypes": False,
            "hasGaGrid": False,
            "hasMeasuredThinCoverage": False,
        },
        "saved_target_rule": {
            "min_km_from_known": 10,
            "spacing_km": 20,
            "source_deposit_count": b3_manifest["target_exclusion_deposit_count"],
            "distances_independently_recomputed": False,
            "label": "Saved targets — 10 km exclusion, 20 km spacing",
        },
        "ga_comparison": {
            "source": "IOCG_Final.tif",
            "aggregation": "mean",
            "scale": "original GA raster units",
            "observed_min": cells["expert_iocg_final"].min(),
            "observed_max": cells["expert_iocg_final"].max(),
            "note": "Separate expert reference. Nominal calibration is not specified by the supplied schema; do not compare its numerical magnitude with E2.",
        },
        "datum": {
            "workbook": "GDA94 / EPSG:4283 assumption; unconfirmed",
            "grid": "GDA94 / Australian Albers EPSG:3577",
            "display": "WGS84 / EPSG:4326",
            "note": "Deposit coordinates retain the established API representation of audited workbook positions. Existing datum sensitivity found unchanged 5 km cell assignments; original workbook datum remains unconfirmed.",
        },
        "coverage": {
            "thin_coverage": None,
            "status": "Not assessed",
            "criterion_flags": "Boolean criterion validity; not fractional area coverage or a confidence score",
        },
        "limitations": [
            "Scores are relative geological evidence rankings, not discovery probabilities, grades, tonnages or drilling recommendations.",
            "A zero component makes the geometric mean zero; valid zero is nonresponse, not missing data or proof of mineral absence.",
            "Unlabelled cells are not confirmed negative deposits.",
            "Workbook coordinate datum is an unverified GDA94 assumption.",
            "Parent-map provenance and label independence remain unresolved.",
            "Model selection used inspected validation deposits; these are development results, not an untouched final test.",
            "Criterion availability does not measure within-cell raster coverage. Thin coverage is not assessed.",
            "Only the verified saved target list is available. Distances inherit producer provenance and were not recomputed from the two uploaded Parquets.",
            "Dynamic distance and spacing filters require phase_b3_deposit_distances.parquet and the matching phase2_distance_manifest.json.",
            "The broader input-raster footprint is the approved modelling support; cell polygons do not guarantee validity of every source pixel.",
        ],
        "inputs": inputs,
        "attribution": "Contains data from Geoscience Australia, licensed under CC BY 4.0.",
    }
    rows = cells.to_dicts()
    chunks: dict[str, dict] = defaultdict(dict)
    grid = []
    for row in rows:
        chunk = row["spatial_block_id"]
        if not all(ch in "r_c-0123456789" for ch in chunk):
            raise ValueError("Unsafe spatial block identifier")
        chunks[chunk][row["cell_id"]] = explain_cell(row)
        grid.append(
            [
                row["cell_id"],
                row["grid_row"],
                row["grid_col"],
                row["longitude"],
                row["latitude"],
                row["improved_baseline_score"],
                row["selected_percentile"],
                *[row[f"component_{c}"] for c in COMPONENTS],
                bool(row["known_iocg"]),
                chunk,
            ]
        )
    if output.exists() and any(output.iterdir()) and not (output / "manifest.json").exists():
        raise ValueError(
            "Refusing to replace a nonempty output directory without a snapshot manifest"
        )
    output.mkdir(parents=True, exist_ok=True)
    old_outputs = set()
    if (output / "manifest.json").exists():
        previous = json.loads((output / "manifest.json").read_text())
        old_outputs = {f["path"] for f in previous.get("outputs", [])}
    write_json(output / "metadata.json", metadata)
    write_json(
        output / "grid.json",
        {
            "schema_version": SCHEMA_VERSION,
            "model_version": MODEL_VERSION,
            "crs": "EPSG:3577",
            "proj4": projection,
            "grid_origin_m": [0, 0],
            "grid_resolution_m": GRID_M,
            "columns": GRID_COLUMNS,
            "cells": grid,
            "count": cells.height,
            "bounds": bounds,
        },
    )
    write_json(
        output / "deposits.geojson",
        {
            "type": "FeatureCollection",
            "count": deposits.height,
            "features": [
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "Point",
                        "coordinates": [r["longitude"], r["latitude"]],
                    },
                    "properties": {
                        "cell_id": r["cell_id"],
                        "deposit_name": r["deposit_name"],
                        "record_type": "known_iocg_deposit",
                    },
                }
                for r in deposits.iter_rows(named=True)
            ],
        },
    )
    positives = [r for r in rows if r["known_iocg"]]
    write_json(
        output / "positive-cells.geojson",
        {
            "type": "FeatureCollection",
            "count": len(positives),
            "features": [
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "Point",
                        "coordinates": [r["longitude"], r["latitude"]],
                    },
                    "properties": {
                        "cell_id": r["cell_id"],
                        "record_type": "known_iocg_cell_centroid",
                    },
                }
                for r in positives
            ],
        },
    )
    write_json(output / "targets.json", targets)
    write_json(output / "geometry-fixtures.json", fixtures)
    for chunk, values in sorted(chunks.items()):
        write_json(output / "explanations" / f"{chunk}.json", values)
    current_names = {
        "metadata.json",
        "grid.json",
        "deposits.geojson",
        "positive-cells.geojson",
        "targets.json",
        "geometry-fixtures.json",
        *[f"explanations/{k}.json" for k in chunks],
    }
    for stale in old_outputs - current_names:
        path = (output / stale).resolve()
        if path.is_relative_to(output.resolve()) and path.is_file():
            path.unlink()
    outputs = [file_record(output / name, name) for name in sorted(current_names)]
    versions = {
        name: importlib.metadata.version(name)
        for name in [
            "polars",
            "numpy",
            "pyproj",
            "geopandas",
            "pandas",
            "rasterio",
            "shapely",
        ]
    }
    manifest = {
        "schema_version": SCHEMA_VERSION,
        "model_version": MODEL_VERSION,
        "generated_at": generated_at,
        "source_revision": revision,
        "git_revision": SOURCE_REVISION,
        "source_kind": metadata["source_kind"],
        "producer_command": "python -m geomine_iocg_prospectivity.pipeline.snapshot",
        "python": platform.python_version(),
        "dependencies": versions,
        "code": code,
        "inputs": inputs,
        "counts": counts,
        "capabilities": metadata["capabilities"],
        "grid": {
            "crs": "EPSG:3577",
            "origin_m": [0, 0],
            "resolution_m": GRID_M,
            "proj4": projection,
        },
        "outputs": outputs,
        "output_count": len(outputs),
        "output_bytes": sum(o["bytes"] for o in outputs),
        "explanation_chunks": len(chunks),
        "largest_explanation_chunk_bytes": max(
            (output / "explanations" / f"{c}.json").stat().st_size for c in chunks
        ),
        "explanation_policy": "Exact canonical explain_cell output; 50 km spatial block chunks; no API startup import",
        "distance_provenance": "Verified saved CSV only; distances to all 1,069 workbook records not independently recomputed here",
        "dynamic_targets": {
            "available": False,
            "missing_path": "data/processed/phase-b3/phase_b3_deposit_distances.parquet",
        },
        "geometry_check": {
            "transform_tolerance_m": 0.01,
            "display_edge_tolerance_m": 1.0,
            "max_mercator_chord_midpoint_error_in_analysis_m": fixtures[
                "max_mercator_chord_midpoint_error_in_analysis_m"
            ],
            "tested_unique_edges": fixtures["tested_unique_edges"],
        },
    }
    write_json(output / "manifest.json", manifest)
    lineage_path = ROOT / "data/processed/phase-3/snapshot_manifest.json"
    write_json(lineage_path, manifest)
    print(
        json.dumps(
            {
                "status": "verified",
                "output": str(output),
                "seconds": round(time.perf_counter() - start, 3),
                "counts": counts,
                "chunks": len(chunks),
                "output_bytes": manifest["output_bytes"],
                "largest_chunk_bytes": manifest["largest_explanation_chunk_bytes"],
                "geometry": manifest["geometry_check"],
            },
            indent=2,
        )
    )
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--cells",
        type=Path,
        default=ROOT / "data/processed/phase-b3/phase_b3_cells.parquet",
    )
    parser.add_argument(
        "--deposits",
        type=Path,
        default=ROOT / "data/processed/phase-1b/phase1b_deposit_audit.parquet",
    )
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument(
        "--generated-at", help="Explicit ISO UTC timestamp for byte-reproducible export"
    )
    args = parser.parse_args()
    export_snapshot(args.cells, args.deposits, args.output, args.generated_at)


if __name__ == "__main__":
    main()
