"""Validate the frozen Phase B3 serving table and post-score deposit distances."""

from __future__ import annotations

import json
import re
from pathlib import Path

import numpy as np
import polars as pl
from pyproj import Transformer

from geomine_iocg_prospectivity.explanation import validate_serving_scores
from geomine_iocg_prospectivity.phase1b_dataset import sha256_file
from geomine_iocg_prospectivity.runtime import ARTIFACT_ROOT as ROOT

DATA_PATH = ROOT / "data/processed/phase-b3/phase_b3_cells.parquet"
DISTANCE_PATH = ROOT / "data/processed/phase-b3/phase_b3_deposit_distances.parquet"
DEPOSIT_AUDIT_PATH = ROOT / "data/processed/phase-1b/phase1b_deposit_audit.parquet"
DEPOSIT_AUDIT_MANIFEST = ROOT / "data/processed/phase-1b/phase1b_manifest.json"
MANIFEST_PATH = ROOT / "docs/phases/p1/phase-b3/results/manifest.json"
CONFIG_PATH = ROOT / "docs/phases/p1/phase-b3/feature_config_v1.json"
MODEL_VERSION = "phase-b3-v1"
GRID_M = 5000
COMPONENTS = ("source", "energy", "pathway", "deposition")


def validate_serving_cells(cells: pl.DataFrame) -> None:
    """Reject altered, incoherent, or ambiguous serving data."""
    config = json.loads(CONFIG_PATH.read_text())
    names = tuple(item["column"] for item in config["features"])
    required = {
        "cell_id",
        "grid_row",
        "grid_col",
        "x_m",
        "y_m",
        "longitude",
        "latitude",
        "improved_baseline_score",
        "selected_percentile",
        "expert_iocg_final",
        "model_version",
        *names,
    }
    for component in COMPONENTS:
        required.update((f"component_{component}", f"complete_{component}"))
    for name in names:
        required.update((f"coverage_{name}", f"missing_{name}"))
    absent = required - set(cells.columns)
    if absent:
        raise ValueError(f"Serving table missing columns: {sorted(absent)}")
    if cells.height != 30380 or cells["cell_id"].n_unique() != cells.height:
        raise ValueError("Serving table requires 30,380 unique cell IDs")
    if cells["model_version"].unique().to_list() != [MODEL_VERSION]:
        raise ValueError("Unexpected serving model version")
    rows = cells["grid_row"].to_numpy()
    cols = cells["grid_col"].to_numpy()
    ids = cells["cell_id"].to_list()
    if any(not re.fullmatch(r"r-?\d+_c-?\d+", item) for item in ids):
        raise ValueError("Invalid cell ID")
    if any(item != f"r{row}_c{col}" for item, row, col in zip(ids, rows, cols)):
        raise ValueError("Cell IDs disagree with grid indices")
    if not np.allclose(cells["x_m"].to_numpy(), (cols + 0.5) * GRID_M, atol=1e-8):
        raise ValueError("Projected x coordinates disagree with grid")
    if not np.allclose(cells["y_m"].to_numpy(), (rows + 0.5) * GRID_M, atol=1e-8):
        raise ValueError("Projected y coordinates disagree with grid")
    lon = cells["longitude"].to_numpy()
    lat = cells["latitude"].to_numpy()
    if not (np.isfinite(lon).all() and np.isfinite(lat).all()):
        raise ValueError("Geographic coordinates must be finite")
    if not ((130.25 <= lon).all() and (lon <= 142.12).all()):
        raise ValueError("Longitude outside study bounds")
    if not ((-22.55 <= lat).all() and (lat <= -13.11).all()):
        raise ValueError("Latitude outside study bounds")
    projected_x, projected_y = Transformer.from_crs(
        "EPSG:4326", "EPSG:3577", always_xy=True
    ).transform(lon, lat)
    if not np.allclose(projected_x, cells["x_m"].to_numpy(), rtol=0, atol=0.01):
        raise ValueError("Longitude disagrees with EPSG:3577 centroid")
    if not np.allclose(projected_y, cells["y_m"].to_numpy(), rtol=0, atol=0.01):
        raise ValueError("Latitude disagrees with EPSG:3577 centroid")

    for name in names:
        values = cells[name].to_numpy()
        covered = cells[f"coverage_{name}"].to_numpy()
        missing = cells[f"missing_{name}"].to_numpy()
        if not np.array_equal(covered, ~missing):
            raise ValueError(f"Contradictory coverage flags: {name}")
        if not np.array_equal(covered, np.isfinite(values)):
            raise ValueError(f"Coverage disagrees with values: {name}")
        if np.any(covered & ((values < 0) | (values > 1000))):
            raise ValueError(f"Criterion outside [0, 1000]: {name}")

    component_values = []
    for component in COMPONENTS:
        criteria = config["components"][component]
        actual = cells[f"component_{component}"].to_numpy()
        expected = np.nanmax(cells.select(criteria).to_numpy().astype(float), axis=1) / 1000
        if not np.allclose(actual, expected, rtol=0, atol=1e-12, equal_nan=True):
            raise ValueError(f"Component disagrees with criterion maxima: {component}")
        complete = np.isfinite(cells.select(criteria).to_numpy()).all(axis=1)
        if not np.array_equal(cells[f"complete_{component}"].to_numpy(), complete):
            raise ValueError(f"Component coverage disagrees with criteria: {component}")
        component_values.append(actual)
    expected_score = 100 * np.prod(np.column_stack(component_values), axis=1) ** 0.25
    score = cells["improved_baseline_score"].to_numpy()
    if not np.allclose(score, expected_score, rtol=0, atol=1e-10, equal_nan=True):
        raise ValueError("Selected score does not reconstruct from four components")
    expected_percentile = pl.Series(score).rank("average").to_numpy() / cells.height * 100
    percentile = cells["selected_percentile"].to_numpy()
    if not np.allclose(percentile, expected_percentile, rtol=0, atol=1e-10):
        raise ValueError("Percentile disagrees with average rank")
    if np.any((percentile < 0) | (percentile > 100)):
        raise ValueError("Percentile outside [0, 100]")


def load_serving_cells(path: Path | None = None) -> pl.DataFrame:
    """Load and validate the versioned B3 artifact."""
    path = path or DATA_PATH
    manifest = json.loads(MANIFEST_PATH.read_text())
    if manifest["selected_serving_family"] != "expanded_geological_baseline":
        raise ValueError("Manifest does not select the geological baseline")
    if manifest["selected_model_version"] != MODEL_VERSION:
        raise ValueError("Manifest selected model version disagrees with serving contract")
    expected_hash = manifest["outputs"]["data/processed/phase-b3/phase_b3_cells.parquet"]["sha256"]
    if not path.is_file():
        raise FileNotFoundError(f"Serving data missing: {path}")
    if sha256_file(path) != expected_hash:
        raise ValueError("Serving Parquet SHA-256 differs from Phase B3 manifest")
    cells = pl.read_parquet(path)
    validate_serving_cells(cells)
    validate_serving_scores(cells)
    return cells


def load_deposit_distances(
    path: Path | None = None, cells: pl.DataFrame | None = None
) -> pl.DataFrame:
    """Load nearest-deposit distances used only after scoring."""
    path = path or DISTANCE_PATH
    if not path.is_file():
        raise FileNotFoundError(f"Deposit-distance table missing: {path}")
    manifest = json.loads((DISTANCE_PATH.parent / "phase2_distance_manifest.json").read_text())
    if sha256_file(path) != manifest["output"]["sha256"]:
        raise ValueError("Deposit-distance table SHA-256 differs from stage manifest")
    distances = pl.read_parquet(path)
    columns = {"cell_id", "nearest_coordinate_valid_workbook_deposit_m"}
    if set(distances.columns) != columns or distances["cell_id"].n_unique() != distances.height:
        raise ValueError("Invalid deposit-distance table schema or duplicate IDs")
    values = distances["nearest_coordinate_valid_workbook_deposit_m"].to_numpy()
    if not np.isfinite(values).all() or np.any(values < 0):
        raise ValueError("Invalid nearest-deposit distances")
    if cells is not None and set(distances["cell_id"]) != set(cells["cell_id"]):
        raise ValueError("Distance table does not match serving cell IDs")
    return distances


def load_known_deposits(path: Path | None = None) -> pl.DataFrame:
    """Return coordinate-valid IOCG deposit records inside the study footprint."""
    path = path or DEPOSIT_AUDIT_PATH
    if not path.is_file():
        raise FileNotFoundError(f"Known-deposit audit missing: {path}")
    manifest = json.loads(DEPOSIT_AUDIT_MANIFEST.read_text())
    outputs = manifest["outputs"]
    # Preserve readability of historical artifacts while accepting the producer's
    # current canonical path. Never guess by filename alone.
    audit_record = outputs.get("data/processed/phase-1b/phase1b_deposit_audit.parquet")
    if audit_record is None:
        audit_record = outputs["data/processed/phase1b_deposit_audit.parquet"]
    expected = audit_record["sha256"]
    if sha256_file(path) != expected:
        raise ValueError("Known-deposit audit SHA-256 differs from Phase 1B manifest")
    audit = pl.read_parquet(path)
    required = {
        "Deposit",
        "Principal deposit group",
        "Principal deposit type",
        "Longitude",
        "Latitude",
        "in_footprint",
        "cell_id",
    }
    if not required.issubset(audit.columns):
        raise ValueError("Known-deposit audit lacks required fields")
    deposits = audit.filter(pl.col("in_footprint"))
    if (
        deposits.is_empty()
        or not (deposits["Principal deposit group"] == "Iron oxide copper-gold").all()
    ):
        raise ValueError("Unexpected in-footprint deposit classification")
    lon = deposits["Longitude"].to_numpy()
    lat = deposits["Latitude"].to_numpy()
    if not (np.isfinite(lon).all() and np.isfinite(lat).all()):
        raise ValueError("Known-deposit coordinates must be finite")
    if not ((-180 <= lon).all() and (lon <= 180).all()):
        raise ValueError("Known-deposit longitudes are invalid")
    if not ((-90 <= lat).all() and (lat <= 90).all()):
        raise ValueError("Known-deposit latitudes are invalid")
    return deposits.select(
        pl.col("Deposit").alias("deposit_name"),
        pl.col("Principal deposit type").alias("deposit_type"),
        pl.col("Longitude").alias("longitude"),
        pl.col("Latitude").alias("latitude"),
        "cell_id",
    )
