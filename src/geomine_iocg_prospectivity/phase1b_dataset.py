"""Build a coverage-aware, 5 km IOCG evidence table from the supplied GA data."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import polars as pl
import rasterio
from pyproj import Transformer
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from shapely import contains_xy

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data/raw/TISA_IOCG_Prospectivity"
FEATURES = ROOT / "docs/phases/p1/phase-b2/feature_eligibility.json"
BRIEF_BOUNDS = (130.25, -22.55, 142.12, -13.11)
GRID_CRS = "EPSG:3577"
DATUMS = {"GDA94": "EPSG:4283", "GDA2020": "EPSG:7844", "WGS84": "EPSG:4326"}


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def grid_index(x: float, y: float, resolution: int) -> tuple[int, int]:
    """Assign points on a line to the cell above or to the right."""
    return math.floor(y / resolution), math.floor(x / resolution)


def cell_id(row: int, col: int) -> str:
    return f"r{row}_c{col}"


def load_features() -> list[dict]:
    config = json.loads(FEATURES.read_text())
    features = config["features"]
    if len({f["column"] for f in features}) != len(features):
        raise ValueError("Duplicate feature columns")
    for feature in features:
        name = feature["source_layer"]
        if name in {"P2a_norm_int", "P2b_norm_int"}:
            raise ValueError("Deposit-informed criterion is prohibited")
        if feature["eligibility"] != "APPROVED_CORE" or not re.fullmatch(
            r"(?:S[1-6][ab]?|D[1-3][a-d]?|P[1-4][ab]?|T[1-3](?:a|b[1-4]|c[1-4])?)_norm_int", name
        ):
            raise ValueError(f"Ineligible feature: {name}")
        if feature["component"] not in "SDPT" or any(
            x in name.lower() for x in ("final", "iocg_c", "deposit")
        ):
            raise ValueError(f"Prohibited feature: {name}")
    if {f["component"] for f in features} != set("SDPT"):
        raise ValueError("One or more mineral-system components are absent")
    return features


def make_grid(polygon, resolution: int) -> tuple[pl.DataFrame, rasterio.Affine, tuple[int, int]]:
    xmin, ymin, xmax, ymax = polygon.bounds
    col_min, col_max = math.floor(xmin / resolution), math.ceil(xmax / resolution)
    row_min, row_max = math.floor(ymin / resolution), math.ceil(ymax / resolution)
    cols = np.arange(col_min, col_max, dtype=np.int32)
    rows = np.arange(row_min, row_max, dtype=np.int32)
    cc, rr = np.meshgrid(cols, rows)
    xx = (cc.ravel() + 0.5) * resolution
    yy = (rr.ravel() + 0.5) * resolution
    # Centroid inclusion makes edge-cell
    # membership independent of raster NoData and deposit locations.
    inside = contains_xy(polygon, xx, yy)
    cc, rr, xx, yy = cc.ravel()[inside], rr.ravel()[inside], xx[inside], yy[inside]
    lon, lat = Transformer.from_crs(GRID_CRS, "EPSG:4326", always_xy=True).transform(xx, yy)
    table = pl.DataFrame(
        {
            "cell_id": [cell_id(int(r), int(c)) for r, c in zip(rr, cc)],
            "grid_row": rr,
            "grid_col": cc,
            "x_m": xx,
            "y_m": yy,
            "longitude": lon,
            "latitude": lat,
            "spatial_block_id": [
                cell_id(int(math.floor(y / 50000)), int(math.floor(x / 50000)))
                for x, y in zip(xx, yy)
            ],
        }
    )
    transform = from_origin(col_min * resolution, row_max * resolution, resolution, resolution)
    return table, transform, (row_max - row_min, col_max - col_min)


def extract_feature(
    path: Path, transform, shape: tuple[int, int], table: pl.DataFrame, name: str
) -> pl.DataFrame:
    with rasterio.open(path) as src:
        if src.crs != rasterio.crs.CRS.from_epsg(4283) or src.nodata is None:
            raise ValueError(f"Unexpected CRS or NoData: {path}")
        with WarpedVRT(
            src,
            crs=GRID_CRS,
            transform=transform,
            width=shape[1],
            height=shape[0],
            resampling=Resampling.average,
            dtype="float32",
            nodata=src.nodata,
            warp_mem_limit=64,
        ) as vrt:
            values = vrt.read(1, masked=True)
            valid = ~np.ma.getmaskarray(values)
            selected_row = (transform.f - table["y_m"].to_numpy()) / -transform.e - 0.5
            selected_col = (table["x_m"].to_numpy() - transform.c) / transform.a - 0.5
            r, c = np.rint(selected_row).astype(int), np.rint(selected_col).astype(int)
            selected_valid = valid[r, c]
            selected_values = values.data[r, c].astype(np.float32)
            selected_values[~selected_valid] = np.nan
            return pl.DataFrame(
                {
                    "cell_id": table["cell_id"],
                    name: selected_values,
                    f"coverage_{name}": selected_valid,
                    f"missing_{name}": ~selected_valid,
                }
            ).with_columns(pl.col(name).fill_nan(None))


def label_records(
    path: Path, polygon, resolution: int, datum: str
) -> tuple[pl.DataFrame, pl.DataFrame, dict]:
    raw = pd.read_excel(
        path,
        sheet_name="Australia",
        usecols=[
            "Deposit",
            "Longitude",
            "Latitude",
            "Principal deposit group",
            "Principal deposit type",
        ],
    )
    rows = pl.from_pandas(raw)
    named = rows.filter(
        pl.col("Deposit").is_not_null()
        & (pl.col("Deposit").cast(pl.String).str.strip_chars() != "")
    )
    numeric = named.with_columns(
        pl.col("Longitude").cast(pl.Float64, strict=False),
        pl.col("Latitude").cast(pl.Float64, strict=False),
    ).filter(pl.col("Longitude").is_finite() & pl.col("Latitude").is_finite())
    bounded = numeric
    iocg = bounded.filter(pl.col("Principal deposit group") == "Iron oxide copper-gold")
    types = iocg["Principal deposit type"].to_list()
    x, y = Transformer.from_crs(DATUMS[datum], GRID_CRS, always_xy=True).transform(
        iocg["Longitude"].to_numpy(), iocg["Latitude"].to_numpy()
    )
    inside = contains_xy(polygon, x, y)
    audited = iocg.with_columns(
        pl.Series("x_m", x), pl.Series("y_m", y), pl.Series("in_footprint", inside)
    )
    audited = audited.with_columns(
        pl.Series(
            "cell_id",
            [cell_id(*grid_index(float(xx), float(yy), resolution)) for xx, yy in zip(x, y)],
        )
    )
    positive = audited.filter(pl.col("in_footprint"))["cell_id"].unique().sort()
    counts = {
        "named": named.height,
        "numeric_coordinates": numeric.height,
        "coordinate_records": bounded.height,
        "iocg_group": iocg.height,
        "tennant_creek_type": sum("Tennant Creek-type" in str(t) for t in types),
        "ernest_henry_type": sum("Ernest Henry-type" in str(t) for t in types),
        "inside_footprint": int(np.count_nonzero(inside)),
        "unique_positive_cells": positive.len(),
    }
    return pl.DataFrame({"cell_id": positive}), audited, counts


def build(resolution: int, datum: str, output: Path) -> dict:
    if resolution <= 0 or 50000 % resolution:
        raise ValueError("Resolution must be positive and divide 50,000 metres")
    output.mkdir(parents=True, exist_ok=True)
    mask_path = RAW / "IOCG_Prospectivity/TISA_Investigation_Area/TISA_Investigation_Area.shp"
    mask = gpd.read_file(mask_path)
    if mask.crs.to_epsg() != 4283 or len(mask) != 1:
        raise ValueError("Unexpected study-area geometry")
    polygon = mask.to_crs(GRID_CRS).geometry.iloc[0]
    from shapely.geometry import box
    from shapely.ops import unary_union

    raster_polygons = []
    extent_sources = {}
    for raster_path in sorted((RAW / "IOCG_Input_Data").glob("*_norm_int.tif")):
        with rasterio.open(raster_path) as source:
            extent_sources[str(raster_path.relative_to(ROOT))] = {
                "bounds": list(source.bounds),
                "crs": str(source.crs),
                "sha256": sha256_file(raster_path),
            }
            raster_polygons.append(
                gpd.GeoSeries([box(*source.bounds).segmentize(0.05)], crs=source.crs)
                .to_crs(GRID_CRS)
                .iloc[0]
            )
    polygon = unary_union(raster_polygons)
    table, transform, shape = make_grid(polygon, resolution)
    features = load_features()
    source_dir = RAW / "IOCG_Input_Data"
    for feature in features:
        name = feature["column"]
        path = source_dir / f"{feature['source_layer']}.tif"
        table = table.join(
            extract_feature(path, transform, shape, table, name),
            on="cell_id",
            how="left",
            validate="1:1",
        )
    import importlib.util

    spec = importlib.util.spec_from_file_location(
        "footprints", ROOT / "docs/phases/p1/phase-b1/analyze_footprints.py"
    )
    coverage_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(coverage_module)
    rr = np.rint((transform.f - table["y_m"].to_numpy()) / -transform.e - 0.5).astype(int)
    cc = np.rint((table["x_m"].to_numpy() - transform.c) / transform.a - 0.5).astype(int)
    keep = np.ones(table.height, dtype=bool)
    for feature in features:
        valid, sampled = coverage_module.coverage(
            source_dir / f"{feature['source_layer']}.tif", transform, shape, rr, cc
        )
        keep &= valid & sampled
    candidate_cells = table.height
    table = table.filter(keep)
    labels_path = ROOT / "data/raw/149917_01_1.xlsx"
    positives, audit, counts = label_records(labels_path, polygon, resolution, datum)
    audit = audit.with_columns(
        pl.col("cell_id").is_in(table["cell_id"].implode()).alias("in_modelling_coverage")
    )
    positives = audit.filter(pl.col("in_modelling_coverage")).select("cell_id").unique()
    counts["unique_positive_cells"] = positives.height
    counts["covered_records"] = audit.filter(pl.col("in_modelling_coverage")).height
    table = table.join(
        positives.with_columns(pl.lit(True).alias("known_iocg")), on="cell_id", how="left"
    )
    table = table.with_columns(
        pl.col("known_iocg").fill_null(False),
        pl.when(pl.col("known_iocg"))
        .then(pl.lit("positive"))
        .otherwise(pl.lit("unlabelled"))
        .alias("label_status"),
    )
    if table["cell_id"].n_unique() != table.height:
        raise ValueError("Duplicate grid cells")
    if table["known_iocg"].sum() != counts["unique_positive_cells"]:
        raise ValueError("Positive labels do not match grid")
    comparison = table.select("cell_id")
    comparison_sources = {}
    expert_paths = sorted((RAW / "IOCG_Prospectivity").glob("IOCG_Final*.tif"))
    for path in expert_paths:
        name = "expert_" + path.stem.lower()
        comparison = comparison.join(
            extract_feature(path, transform, shape, table, name), on="cell_id", validate="1:1"
        )
        comparison_sources[name] = {
            "source": str(path.relative_to(ROOT)),
            "role": "comparison_only",
            "aggregation": "mean",
            "training_allowed": False,
        }
    if not comparison_sources:
        raise ValueError("No GA final comparison maps found")
    comparison.write_parquet(output / "phase1b_expert_comparison.parquet")
    (output / "phase1b_expert_schema.json").write_text(
        json.dumps(comparison_sources, indent=2) + "\n"
    )
    table.write_parquet(output / "phase1b_cells.parquet")
    audit.write_parquet(output / "phase1b_deposit_audit.parquet")
    schema = {
        "cell_id": {"type": "string", "units": None, "role": "identifier"},
        "grid_row": {"type": "integer", "units": None, "role": "grid"},
        "grid_col": {"type": "integer", "units": None, "role": "grid"},
        "x_m": {"type": "float", "units": "m EPSG:3577", "role": "location"},
        "y_m": {"type": "float", "units": "m EPSG:3577", "role": "location"},
        "longitude": {"type": "float", "units": "degrees EPSG:4326", "role": "location"},
        "latitude": {"type": "float", "units": "degrees EPSG:4326", "role": "location"},
        "spatial_block_id": {"type": "string", "units": "50 km block", "role": "validation"},
        "known_iocg": {"type": "boolean", "units": None, "role": "label"},
        "label_status": {"type": "string", "units": None, "role": "label"},
    }
    for feature in features:
        name = feature["column"]
        source = str((source_dir / f"{feature['source_layer']}.tif").relative_to(ROOT))
        schema[name] = {
            "type": "float32",
            "units": "GA normalised criterion units",
            "role": "predictor",
            "component": feature["component"],
            "source": source,
            "meaning": feature["parent"] + " criterion area mean",
            "modelling_eligibility": "APPROVED_CORE",
            "training_allowed": True,
        }
        for prefix in ("coverage_", "missing_"):
            schema[prefix + name] = {
                "type": "boolean",
                "units": None,
                "role": "coverage",
                "source": source,
                "meaning": (
                    "Valid warped raster value"
                    if prefix == "coverage_"
                    else "No valid warped raster value"
                ),
                "modelling_eligibility": "COVERAGE_INDICATOR",
            }
    meanings = {
        "cell_id": "Stable fixed-origin grid identifier",
        "grid_row": "Northing index",
        "grid_col": "Easting index",
        "x_m": "Cell centroid easting",
        "y_m": "Cell centroid northing",
        "longitude": "Cell centroid longitude",
        "latitude": "Cell centroid latitude",
        "spatial_block_id": "50 km spatial validation group",
        "known_iocg": "At least one known IOCG deposit in cell",
        "label_status": "Positive or unlabelled status",
    }
    for name, meaning in meanings.items():
        schema[name].update(
            {
                "meaning": meaning,
                "source": "derived_grid"
                if name not in ("known_iocg", "label_status")
                else str(labels_path.relative_to(ROOT)),
                "modelling_eligibility": "EXCLUDED_LOCATION_OR_LABEL"
                if name in ("longitude", "latitude", "x_m", "y_m", "known_iocg", "label_status")
                else "INDEX_OR_VALIDATION_ONLY",
            }
        )
    (output / "phase1b_schema.json").write_text(json.dumps(schema, indent=2) + "\n")
    outputs = [
        output / name
        for name in (
            "phase1b_cells.parquet",
            "phase1b_deposit_audit.parquet",
            "phase1b_expert_comparison.parquet",
            "phase1b_schema.json",
            "phase1b_expert_schema.json",
        )
    ]
    inputs = [
        labels_path,
        *sorted(mask_path.parent.glob(mask_path.stem + ".*")),
        *(source_dir / f"{feature['source_layer']}.tif" for feature in features),
        *expert_paths,
    ]
    stats = {
        "resolution_m": resolution,
        "datum_assumption": datum,
        "grid_origin_m": [0, 0],
        "footprint": "union of all 31 input raster extents; complete core coverage at 25 subcell centres",
        "candidate_cells": candidate_cells,
        "coverage_helper_sha256": sha256_file(
            ROOT / "docs/phases/p1/phase-b1/analyze_footprints.py"
        ),
        "extent_sources": extent_sources,
        "producing_command": "python -m geomine_iocg_prospectivity.phase1b_dataset",
        "cells": table.height,
        "labels": counts,
        "feature_coverage": {
            f["column"]: int(table[f"coverage_{f['column']}"].sum()) for f in features
        },
        "feature_config": str(FEATURES.relative_to(ROOT)),
        "feature_config_sha256": hashlib.sha256(FEATURES.read_bytes()).hexdigest(),
        "code_sha256": sha256_file(Path(__file__)),
        "inputs": {
            str(p.relative_to(ROOT)): {"bytes": p.stat().st_size, "sha256": sha256_file(p)}
            for p in inputs
        },
        "outputs": {
            str(p.relative_to(ROOT)): {"bytes": p.stat().st_size, "sha256": sha256_file(p)}
            for p in outputs
        },
    }
    (output / "phase1b_manifest.json").write_text(json.dumps(stats, indent=2) + "\n")
    return stats


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--resolution", type=int, default=5000)
    parser.add_argument("--datum", choices=DATUMS, default="GDA94")
    parser.add_argument("--output", type=Path, default=ROOT / "data/processed/phase-1b")
    args = parser.parse_args()
    print(json.dumps(build(args.resolution, args.datum, args.output), indent=2))


if __name__ == "__main__":
    main()
