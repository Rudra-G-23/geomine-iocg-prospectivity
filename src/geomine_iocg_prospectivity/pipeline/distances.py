"""Build nearest workbook-deposit distances for every frozen serving cell."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
import polars as pl
from pyproj import Transformer
from sklearn.neighbors import NearestNeighbors

from geomine_iocg_prospectivity.phase1b_dataset import ROOT, sha256_file
from geomine_iocg_prospectivity.pipeline.provenance import git_revision
from geomine_iocg_prospectivity.serving_contract import (
    DISTANCE_PATH,
    MANIFEST_PATH,
    load_serving_cells,
)

WORKBOOK = ROOT / "data/raw/149917_01_1.xlsx"


def build_distances() -> pl.DataFrame:
    """Return the closest coordinate-valid workbook record for each cell centroid."""
    cells = load_serving_cells()
    manifest = json.loads(MANIFEST_PATH.read_text())
    expected = manifest["input_hashes"]["data/raw/149917_01_1.xlsx"]
    if sha256_file(WORKBOOK) != expected:
        raise ValueError("Workbook SHA-256 differs from Phase B3 manifest")
    coordinates = (
        pd.read_excel(WORKBOOK, sheet_name="Australia", usecols=["Longitude", "Latitude"])
        .apply(pd.to_numeric, errors="coerce")
        .dropna()
    )
    lon = coordinates["Longitude"].to_numpy()
    lat = coordinates["Latitude"].to_numpy()
    valid = (-180 <= lon) & (lon <= 180) & (-90 <= lat) & (lat <= 90)
    x, y = Transformer.from_crs("EPSG:4283", "EPSG:3577", always_xy=True).transform(
        lon[valid], lat[valid]
    )
    deposits = np.column_stack((x, y))
    deposits = deposits[np.isfinite(deposits).all(axis=1)]
    if len(deposits) != manifest["target_exclusion_deposit_count"]:
        raise ValueError("Coordinate-valid deposit count differs from Phase B3 manifest")
    centroids = cells.select("x_m", "y_m").to_numpy()
    nearest, _ = (
        NearestNeighbors(n_neighbors=1, algorithm="kd_tree").fit(deposits).kneighbors(centroids)
    )
    return pl.DataFrame(
        {
            "cell_id": cells["cell_id"],
            "nearest_coordinate_valid_workbook_deposit_m": nearest[:, 0],
        }
    )


def main():
    distances = build_distances()
    DISTANCE_PATH.parent.mkdir(parents=True, exist_ok=True)
    distances.write_parquet(DISTANCE_PATH)
    manifest = {
        "status": "VERIFIED_LOCAL",
        "producer_command": "python -m geomine_iocg_prospectivity.pipeline.distances",
        "producer_git_revision": git_revision(ROOT),
        "producer_code_sha256": sha256_file(Path(__file__)),
        "serving_contract_code_sha256": sha256_file(
            ROOT / "src/geomine_iocg_prospectivity/serving_contract.py"
        ),
        "inputs": {
            "data/processed/phase-b3/phase_b3_cells.parquet": sha256_file(
                ROOT / "data/processed/phase-b3/phase_b3_cells.parquet"
            ),
            "data/raw/149917_01_1.xlsx": sha256_file(WORKBOOK),
        },
        "parameters": {
            "deposit_sheet": "Australia",
            "coordinate_fields": ["Longitude", "Latitude"],
            "workbook_datum_assumption": "GDA94 / EPSG:4283 (unverified)",
            "target_crs": "EPSG:3577",
            "distance_unit": "metres",
            "coordinate_valid_deposit_count": json.loads(MANIFEST_PATH.read_text())[
                "target_exclusion_deposit_count"
            ],
            "algorithm": "Euclidean nearest neighbour from cell centroid to deposit point",
            "role": "Post-score target exclusion only; never a model predictor",
        },
        "output": {
            "path": str(DISTANCE_PATH.relative_to(ROOT)),
            "sha256": sha256_file(DISTANCE_PATH),
            "bytes": DISTANCE_PATH.stat().st_size,
            "rows": distances.height,
            "schema": {name: str(dtype) for name, dtype in distances.schema.items()},
        },
    }
    (DISTANCE_PATH.parent / "phase2_distance_manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n"
    )
    print(f"Wrote {distances.height} nearest-deposit distances to {DISTANCE_PATH}")


if __name__ == "__main__":
    main()
