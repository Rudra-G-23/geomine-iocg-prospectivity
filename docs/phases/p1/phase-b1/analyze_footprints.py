"""Compare Phase 1B footprint candidates on the fixed 5 km grid."""

from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from pathlib import Path

import geopandas as gpd
import numpy as np
import rasterio
from affine import Affine
from rasterio.enums import Resampling
from rasterio.vrt import WarpedVRT
from shapely.geometry import box

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "src"))
from geomine_iocg_prospectivity.phase1a import (  # noqa: E402
    BRIEF_BOUNDS,
    GRID_CRS,
    RAW,
    label_records,
    make_grid,
)

OUTPUT = Path(__file__).resolve().parent
RESOLUTION = 5000
SOURCE_LAYERS = ("S6_norm_int", "D3_norm_int", "P3_norm_int", "T1b1_norm_int")


def coverage(
    path: Path, transform, shape, rows: np.ndarray, cols: np.ndarray
) -> tuple[np.ndarray, np.ndarray]:
    """Return valid area means and conservative sampled cell coverage."""
    with rasterio.open(path) as source:
        if source.crs != rasterio.crs.CRS.from_epsg(4283) or source.nodata is None:
            raise ValueError(f"Unexpected CRS or NoData: {path}")
        with WarpedVRT(
            source,
            crs=GRID_CRS,
            transform=transform,
            width=shape[1],
            height=shape[0],
            resampling=Resampling.average,
            dtype="float32",
            nodata=source.nodata,
            warp_mem_limit=64,
        ) as warped:
            band = warped.read(1, masked=True)
            area_mean_valid = ~np.ma.getmaskarray(band)[rows, cols]
        sample_factor = 5
        with WarpedVRT(
            source,
            crs=GRID_CRS,
            transform=transform * Affine.scale(1 / sample_factor),
            width=shape[1] * sample_factor,
            height=shape[0] * sample_factor,
            resampling=Resampling.nearest,
            nodata=source.nodata,
            warp_mem_limit=64,
        ) as sampled:
            mask = sampled.read_masks(1) > 0
            full_sampled = mask.reshape(shape[0], sample_factor, shape[1], sample_factor).all(
                axis=(1, 3)
            )
            return area_mean_valid, full_sampled[rows, cols]


def summarize(name: str, geometry, apply_coverage_rule: bool) -> tuple[dict, list[dict]]:
    grid, transform, shape = make_grid(geometry, RESOLUTION)
    x = grid["x_m"].to_numpy()
    y = grid["y_m"].to_numpy()
    raster_rows = np.rint((transform.f - y) / -transform.e - 0.5).astype(int)
    raster_cols = np.rint((x - transform.c) / transform.a - 0.5).astype(int)
    coverage_by_layer = {}
    fully_sampled_by_layer = {}
    all_four = np.ones(grid.height, dtype=bool)
    all_four_area_mean = np.ones(grid.height, dtype=bool)
    for layer in SOURCE_LAYERS:
        valid, fully_sampled = coverage(
            RAW / "IOCG_Input_Data" / f"{layer}.tif", transform, shape, raster_rows, raster_cols
        )
        coverage_by_layer[layer] = int(valid.sum())
        fully_sampled_by_layer[layer] = int(fully_sampled.sum())
        all_four_area_mean &= valid
        all_four &= valid & fully_sampled
    included = all_four if apply_coverage_rule else np.ones(grid.height, dtype=bool)
    selected = grid.filter(included.tolist())
    _, audit, _ = label_records(ROOT / "data/raw/149917_01_1.xlsx", geometry, RESOLUTION, "GDA94")
    selected_ids = set(selected["cell_id"].to_list())
    records = audit.filter(audit["in_footprint"] & audit["cell_id"].is_in(selected_ids))
    positive_ids = set(records["cell_id"].to_list())
    blocks = Counter(selected["spatial_block_id"].to_list())
    positive_blocks = Counter(
        selected.filter(selected["cell_id"].is_in(positive_ids))["spatial_block_id"].to_list()
    )
    block_rows = [
        {
            "footprint": name,
            "spatial_block_id": block,
            "cells": count,
            "positive_cells": positive_blocks[block],
        }
        for block, count in sorted(blocks.items())
    ]
    subtypes = Counter(records["Principal deposit type"].to_list())
    summary = {
        "candidate": name,
        "grid_cells_before_coverage_rule": grid.height,
        "grid_cells_selected": selected.height,
        "area_km2_selected": selected.height * RESOLUTION * RESOLUTION / 1_000_000,
        "grid_bbox_epsg3577_m": [float(min(x)), float(min(y)), float(max(x)), float(max(y))],
        "feature_valid_cells_before_rule": coverage_by_layer,
        "feature_fully_sampled_cells_before_rule": fully_sampled_by_layer,
        "all_four_area_mean_valid_cells_before_rule": int(all_four_area_mean.sum()),
        "all_four_valid_cells_before_rule": int(all_four.sum()),
        "feature_coverage_percent_before_rule": {
            layer: round(100 * count / grid.height, 3) for layer, count in coverage_by_layer.items()
        },
        "iocg_records_selected": records.height,
        "iocg_subtype_records_selected": dict(sorted(subtypes.items())),
        "unique_positive_cells": len(positive_ids),
        "spatial_blocks_total": len(blocks),
        "spatial_blocks_with_positives": sum(count > 0 for count in positive_blocks.values()),
        "positive_cells_per_occupied_block": dict(sorted(positive_blocks.items())),
        "coverage_rule": "all four reference rasters have valid area means and valid nearest-neighbour support at all 25 one-km subcell centres"
        if apply_coverage_rule
        else "supplied polygon only",
    }
    if apply_coverage_rule:
        easting = {row["cell_id"]: row["x_m"] for row in selected.iter_rows(named=True)}
        northing = {row["cell_id"]: row["y_m"] for row in selected.iter_rows(named=True)}
        folds = []
        for side in ("west", "east"):
            test_ids = {
                cid for cid, xcoord in easting.items() if (xcoord < 600000) == (side == "west")
            }
            train_ids = (
                {cid for cid, xcoord in easting.items() if xcoord >= 650000}
                if side == "west"
                else {cid for cid, xcoord in easting.items() if xcoord < 550000}
            )
            test_positive = test_ids & positive_ids
            train_positive = train_ids & positive_ids
            min_distance = min(
                (
                    np.hypot(easting[a] - easting[b], northing[a] - northing[b])
                    for a in test_positive
                    for b in train_positive
                ),
                default=None,
            )
            test_records = records.filter(records["cell_id"].is_in(test_ids))
            folds.append(
                {
                    "held_out_region": side,
                    "split_easting_m": 600000,
                    "training_exclusion_from_split_m": 50000,
                    "test_cells": len(test_ids),
                    "training_cells_after_embargo": len(train_ids),
                    "test_positive_cells": len(test_positive),
                    "training_positive_cells_after_embargo": len(train_positive),
                    "test_iocg_subtype_records": dict(
                        sorted(Counter(test_records["Principal deposit type"].to_list()).items())
                    ),
                    "nearest_test_to_training_positive_m": None
                    if min_distance is None
                    else round(float(min_distance), 1),
                }
            )
        summary["regional_two_fold_proposal"] = folds
    return summary, block_rows


def main() -> None:
    mask_path = RAW / "IOCG_Prospectivity/TISA_Investigation_Area/TISA_Investigation_Area.shp"
    mask = gpd.read_file(mask_path)
    if len(mask) != 1 or mask.crs.to_epsg() != 4283:
        raise ValueError("Unexpected investigation polygon")
    polygon = mask.to_crs(GRID_CRS).geometry.iloc[0]
    geographic_box = gpd.GeoSeries([box(*BRIEF_BOUNDS).segmentize(0.05)], crs="EPSG:4326")
    regional_box = geographic_box.to_crs(GRID_CRS).iloc[0]
    supplied, supplied_blocks = summarize("supplied_polygon", polygon, False)
    regional, regional_blocks = summarize("brief_box_all_four_covered", regional_box, True)
    result = {
        "status": "VERIFIED_LOCAL",
        "grid_crs": GRID_CRS,
        "cell_resolution_m": RESOLUTION,
        "grid_origin_m": [0, 0],
        "brief_bounds_lonlat": BRIEF_BOUNDS,
        "datum_assumption": "GDA94 for workbook positions; source datum unverified",
        "layers": list(SOURCE_LAYERS),
        "candidates": [supplied, regional],
    }
    (OUTPUT / "footprint_comparison.json").write_text(json.dumps(result, indent=2) + "\n")
    with (OUTPUT / "footprint_blocks.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(
            stream,
            fieldnames=["footprint", "spatial_block_id", "cells", "positive_cells"],
            lineterminator="\n",
        )
        writer.writeheader()
        writer.writerows(supplied_blocks + regional_blocks)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
