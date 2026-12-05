"""Regression checks for the real exported snapshot and rejected altered data."""

from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
import polars as pl
import pytest
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
SCRIPT_SPEC = importlib.util.spec_from_file_location(
    "snapshot_exporter", ROOT / "scripts/export_phase3_snapshot.py"
)
exporter = importlib.util.module_from_spec(SCRIPT_SPEC)
SCRIPT_SPEC.loader.exec_module(exporter)

from geomine_iocg_prospectivity.explanation import explain_cell  # noqa: E402
from geomine_iocg_prospectivity.phase1b_dataset import grid_index, sha256_file  # noqa: E402
from geomine_iocg_prospectivity.serving_contract import (  # noqa: E402
    load_known_deposits,
    load_serving_cells,
    validate_serving_cells,
)

SNAPSHOT = ROOT / "frontend/public/snapshot"


@pytest.fixture(scope="module")
def cells():
    return load_serving_cells(ROOT / "data/processed/phase-b3/phase_b3_cells.parquet")


@pytest.fixture(scope="module")
def grid():
    return json.loads((SNAPSHOT / "grid.json").read_text())


def test_all_grid_rows_preserve_stored_values(cells, grid):
    assert grid["count"] == cells.height
    assert len({r[0] for r in grid["cells"]}) == cells.height
    assert grid["columns"] == exporter.GRID_COLUMNS
    expected = cells.select(
        [
            "cell_id",
            "grid_row",
            "grid_col",
            "longitude",
            "latitude",
            "improved_baseline_score",
            "selected_percentile",
            "component_source",
            "component_energy",
            "component_pathway",
            "component_deposition",
            "known_iocg",
            "spatial_block_id",
        ]
    ).rows()
    assert [tuple(row) for row in grid["cells"]] == expected


def test_all_canonical_explanations_match(cells):
    by_id = {row["cell_id"]: row for row in cells.iter_rows(named=True)}
    seen = set()
    for path in (SNAPSHOT / "explanations").glob("*.json"):
        values = json.loads(path.read_text())
        assert len(values) <= 100  # 50km blocks on a 5km lattice
        for identifier, explanation in values.items():
            assert identifier not in seen
            assert explanation == explain_cell(by_id[identifier])
            assert explanation["thin_coverage"] is None
            seen.add(identifier)
    assert seen == set(by_id)


def test_manifest_checksums_and_counts(cells):
    manifest = json.loads((SNAPSHOT / "manifest.json").read_text())
    metadata = json.loads((SNAPSHOT / "metadata.json").read_text())
    for entry in manifest["outputs"]:
        path = SNAPSHOT / entry["path"]
        assert sha256_file(path) == entry["sha256"]
        assert path.stat().st_size == entry["bytes"]
    for entry in manifest["inputs"]:
        assert sha256_file(ROOT / entry["path"]) == entry["sha256"]
    for entry in manifest["code"]:
        assert sha256_file(ROOT / entry["path"]) == entry["sha256"]
    counts = metadata["counts"]
    assert counts["cells"] == cells.height == 30380
    assert (
        counts["zero_score_cells"]
        == cells.filter(pl.col("improved_baseline_score") == 0).height
        == 28040
    )
    assert counts["nonzero_score_cells"] == 2340
    assert counts["positive_cells"] == cells["known_iocg"].sum() == 25
    assert sum(b["count"] for b in metadata["score_distribution"]) == cells.height
    assert metadata["capabilities"] == {
        "targetMode": "saved",
        "hasDepositSubtypes": False,
        "hasGaGrid": False,
        "hasMeasuredThinCoverage": False,
    }
    assert metadata["coverage"]["thin_coverage"] is None


def test_deposit_overlay_uses_canonical_selection_and_positions():
    canonical = load_known_deposits(ROOT / "data/processed/phase-1b/phase1b_deposit_audit.parquet")
    exported = json.loads((SNAPSHOT / "deposits.geojson").read_text())
    assert exported["count"] == canonical.height == 28
    for feature, row in zip(exported["features"], canonical.iter_rows(named=True)):
        assert feature["geometry"]["coordinates"] == [row["longitude"], row["latitude"]]
        assert feature["properties"] == {
            "cell_id": row["cell_id"],
            "deposit_name": row["deposit_name"],
            "record_type": "known_iocg_deposit",
        }


def test_saved_targets_preserve_rank_distance_and_new_explanation(cells):
    b3 = json.loads((ROOT / "docs/phases/p1/phase-b3/results/manifest.json").read_text())
    targets = json.loads((SNAPSHOT / "targets.json").read_text())
    assert targets == exporter.export_targets(cells, b3)
    assert len(targets) == 20
    assert targets[0]["cell_id"] == "r-332_c101"
    assert targets[0]["score"] == pytest.approx(84.97128837263645)
    assert all(t["score"] > 0 and t["nearest_known_deposit_km"] >= 10 for t in targets)
    assert all("weakest component" in t["geological_reason"] for t in targets)


@pytest.mark.parametrize(
    "latitude,longitude,expected",
    [
        (-20.70, 140.50, "r-451_c175"),
        (-19.65, 134.19, "r-422_c45"),
    ],
)
def test_exact_acceptance_coordinates(latitude, longitude, expected, cells):
    transform = Transformer.from_crs(4326, 3577, always_xy=True)
    x, y = transform.transform(longitude, latitude)
    r, c = grid_index(x, y, 5000)
    identifier = f"r{r}_c{c}"
    assert identifier == expected
    row = cells.filter(pl.col("cell_id") == identifier).row(0, named=True)
    explanation = explain_cell(row)
    assert explanation["score"] == 0
    assert explanation["components"]["deposition"] == 0
    assert not explanation["percentile_is_informative"]
    assert "deposition" in explanation["zero_score_explanation"]
    assert "not proof of mineral absence" in explanation["zero_score_explanation"]


def test_geometry_reference_shared_edges_centroids_and_negative_rows(cells):
    fixture = json.loads((SNAPSHOT / "geometry-fixtures.json").read_text())
    forward = Transformer.from_crs(4326, 3577, always_xy=True)
    for row in fixture["cells"]:
        ring = row["corners_wgs84"]
        assert ring[0] == ring[-1]
        x0, y0 = row["grid_col"] * 5000, row["grid_row"] * 5000
        expected = [
            (x0, y0),
            (x0 + 5000, y0),
            (x0 + 5000, y0 + 5000),
            (x0, y0 + 5000),
            (x0, y0),
        ]
        actual = [forward.transform(*point) for point in ring]
        assert np.allclose(actual, expected, rtol=0, atol=0.01)
        center = forward.transform(*row["centroid_wgs84"])
        assert x0 < center[0] < x0 + 5000 and y0 < center[1] < y0 + 5000
        assert np.allclose(center, row["centroid_projected"], rtol=0, atol=0.01)
    assert grid_index(1, -0.01, 5000) == (-1, 0)
    assert grid_index(1, -5000, 5000) == (-1, 0)
    assert grid_index(1, -5000.01, 5000) == (-2, 0)
    for case in fixture["negative_row_edge_cases"]:
        assert grid_index(case["x_m"], case["y_m"], 5000) == (
            case["grid_row"],
            case["grid_col"],
        )
        if not case["exact_projected_boundary"]:
            x, y = forward.transform(case["longitude"], case["latitude"])
            assert grid_index(x, y, 5000) == (case["grid_row"], case["grid_col"])
    assert fixture["tested_unique_edges"] == 61122
    assert fixture["max_mercator_chord_midpoint_error_in_analysis_m"] < 1
    assert fixture["queries"][-1]["cell_id"] is None


@pytest.mark.parametrize(
    "mutation",
    [
        "duplicate",
        "wrong_version",
        "altered_score",
        "altered_component",
        "altered_percentile",
        "missing_flag",
        "wrong_row",
        "nan_coordinate",
    ],
)
def test_canonical_validator_rejects_tampering(cells, mutation):
    if mutation == "duplicate":
        bad = pl.concat([cells.slice(0, 1), cells.slice(0, cells.height - 1)])
    elif mutation == "wrong_version":
        bad = cells.with_columns(pl.lit("invented-model").alias("model_version"))
    else:
        field, value = {
            "altered_score": ("improved_baseline_score", 99.0),
            "altered_component": ("component_source", 0.123),
            "altered_percentile": ("selected_percentile", 99.0),
            "missing_flag": ("missing_source_s6", True),
            "wrong_row": ("grid_row", 5),
            "nan_coordinate": ("latitude", float("nan")),
        }[mutation]
        bad = cells.with_columns(
            pl.when(pl.col("cell_id") == cells["cell_id"][0])
            .then(pl.lit(value))
            .otherwise(pl.col(field))
            .alias(field)
        )
    with pytest.raises(ValueError):
        validate_serving_cells(bad)


def test_loader_rejects_changed_parquet_bytes(tmp_path):
    path = tmp_path / "bad.parquet"
    path.write_bytes(b"PAR1not-a-real-table")
    with pytest.raises(ValueError, match="SHA-256"):
        load_serving_cells(path)


def test_known_audit_loader_rejects_changed_bytes(tmp_path):
    path = tmp_path / "bad-audit.parquet"
    path.write_bytes(b"PAR1not-a-real-table")
    with pytest.raises(ValueError, match="SHA-256"):
        load_known_deposits(path)


def test_export_finite_guard_rejects_null_and_mislabeled_rows(cells):
    for bad in [
        cells.with_columns(pl.lit(None).cast(pl.Float64).alias("improved_baseline_score")),
        cells.with_columns(pl.lit("negative").alias("label_status")),
        cells.with_columns(pl.lit(False).alias("known_iocg")),
    ]:
        with pytest.raises(ValueError):
            exporter.assert_finite_cells(bad)


def test_zero_and_one_missing_criterion_are_distinct(cells):
    row = cells.filter(pl.col("cell_id") == "r-451_c175").row(0, named=True)
    row["trap_t1b1"] = None
    row["missing_trap_t1b1"] = True
    row["coverage_trap_t1b1"] = False
    explanation = explain_cell(row)
    assert explanation["score"] == 0
    assert explanation["criteria"]["trap_t1b1"] is None
    assert explanation["criteria"]["trap_t1c4"] == 0
    assert "trap_t1b1" in explanation["missing_criteria"]
    assert explanation["coverage"]["trap_t1b1"] is False
    assert not explanation["complete_coverage"]
    assert explanation["thin_coverage"] is None
