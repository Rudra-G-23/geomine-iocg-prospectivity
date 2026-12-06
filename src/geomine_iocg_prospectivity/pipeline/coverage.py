#!/usr/bin/env python3
"""Estimate raster valid-data fractions on a 500 m subgrid, without changing B3 scores.

One raster at a time; temporary masks are byte-sized and removed automatically.
Run from the repository root: uv run python scripts/build_phase4_coverage.py
"""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject
from rasterio.windows import Window

from geomine_iocg_prospectivity.analyst.coverage import sha256
from geomine_iocg_prospectivity.paths import ROOT

DATA = ROOT / "data/processed/phase-b3"
CONFIG = ROOT / "docs/phases/p1/phase-b3/feature_config_v1.json"
MANIFEST = ROOT / "docs/phases/p1/phase-b3/results/manifest.json"
SAMPLES = 10
GRID = 5000
THIN = 0.8


def sampled_mask(path, transform, shape, temporary):
    """Nearest sample centre validity. Outside raster is invalid, zero is valid."""
    target = np.zeros(shape, dtype=np.uint8)
    with rasterio.open(path) as src:
        profile = {
            "driver": "GTiff",
            "width": src.width,
            "height": src.height,
            "count": 1,
            "dtype": "uint8",
            "crs": src.crs,
            "transform": src.transform,
            "nodata": 0,
            "compress": "deflate",
            "tiled": True,
            "blockxsize": 256,
            "blockysize": 256,
        }
        with rasterio.open(temporary, "w", **profile) as mask:
            for y in range(0, src.height, 1024):
                for x in range(0, src.width, 1024):
                    win = Window(x, y, min(1024, src.width - x), min(1024, src.height - y))
                    a = src.read(1, window=win, masked=True)
                    valid = ~np.ma.getmaskarray(a) & np.isfinite(a.data)
                    # Explicit normalized-input sentinel, already established in source audit.
                    valid &= a.data != 2147483647
                    mask.write(valid.astype(np.uint8), 1, window=win)
    with rasterio.open(temporary) as mask:
        reproject(
            source=rasterio.band(mask, 1),
            destination=target,
            src_transform=mask.transform,
            src_crs=mask.crs,
            dst_transform=transform,
            dst_crs="EPSG:3577",
            resampling=Resampling.nearest,
            src_nodata=0,
            dst_nodata=0,
            init_dest_nodata=True,
            num_threads=1,
            warp_mem_limit=64,
        )
    return target


def main():
    import polars as pl

    manifest = json.loads(MANIFEST.read_text())
    config = json.loads(CONFIG.read_text())
    if sha256(CONFIG) != manifest["config_sha256"]:
        raise ValueError("B3 feature configuration hash mismatch")
    cells_path = DATA / "phase_b3_cells.parquet"
    serving_hash = sha256(cells_path)
    if (
        serving_hash
        != manifest["outputs"]["data/processed/phase-b3/phase_b3_cells.parquet"]["sha256"]
    ):
        raise ValueError("B3 serving hash mismatch")
    cells = pl.read_parquet(
        cells_path, columns=["cell_id", "grid_row", "grid_col", "improved_baseline_score"]
    )
    if cells.height != manifest["cells"] or cells["cell_id"].n_unique() != cells.height:
        raise ValueError("Unexpected cell table")
    rows = cells["grid_row"].to_numpy()
    cols = cells["grid_col"].to_numpy()
    rmax = int(rows.max())
    cmin = int(cols.min())
    h = int(rows.max() - rows.min() + 1)
    w = int(cols.max() - cols.min() + 1)
    tr = from_origin(cmin * GRID, (rmax + 1) * GRID, GRID / SAMPLES, GRID / SAMPLES)
    shape = (h * SAMPLES, w * SAMPLES)
    if shape[0] * shape[1] > 20_000_000:
        raise ValueError("Unexpected sample grid size; inspect grid before allocating")
    result = []
    hashes = {}
    criteria = []
    with TemporaryDirectory(prefix="geomine-coverage-") as tmp:
        for feature in config["features"]:
            name = feature["column"]
            layer = feature["layer"]
            rel = f"data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data/{layer}.tif"
            path = ROOT / rel
            digest = sha256(path)
            if digest != manifest["input_hashes"].get(rel):
                raise ValueError(f"Raster lineage mismatch: {layer}")
            hashes[rel] = digest
            criteria.append(name)
            temporary = Path(tmp) / "validity.tif"
            high = sampled_mask(path, tr, shape, temporary)
            fractions = high.reshape(h, SAMPLES, w, SAMPLES).mean(axis=(1, 3))
            sampled = fractions[rmax - rows, cols - cmin]
            result.append(sampled)
            temporary.unlink()
            print(name, "thin cells:", int(np.count_nonzero(sampled < THIN)))
    arr = np.column_stack(result)
    output = DATA / "phase4_sampled_coverage.json"
    meta_path = DATA / "phase4_coverage_manifest.json"
    # Atomic replacement of derived files only. Does not touch scientific artifacts.
    temp = output.with_suffix(".json.tmp")
    temp.write_text(
        json.dumps(
            {
                "criteria": criteria,
                "rows": {
                    cid: [round(float(v), 2) for v in vals]
                    for cid, vals in zip(cells["cell_id"].to_list(), arr)
                },
            },
            separators=(",", ":"),
        )
    )
    temp.replace(output)
    thin = (arr < THIN).any(axis=1)
    meta = {
        "method": "nearest source-mask sample at centres of regular equal-area subcells; approximate, not exact fractional overlap",
        "samples_per_axis": SAMPLES,
        "sample_spacing_m": GRID / SAMPLES,
        "thin_threshold_fraction": THIN,
        "threshold_basis": "documented engineering heuristic, not tuned on deposits or scores",
        "serving_sha256": serving_hash,
        "input_raster_sha256": hashes,
        "coverage_sha256": sha256(output),
        "producer_sha256": sha256(Path(__file__)),
        "cells": cells.height,
        "thin_cells": int(thin.sum()),
        "nonzero_score_thin_cells": int(
            (thin & (cells["improved_baseline_score"].to_numpy() > 0)).sum()
        ),
    }
    temp = meta_path.with_suffix(".json.tmp")
    temp.write_text(json.dumps(meta, indent=2) + "\n")
    temp.replace(meta_path)
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
