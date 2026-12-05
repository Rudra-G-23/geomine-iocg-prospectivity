"""Audit deposit containment and datum sensitivity without changing the footprint."""

import json

import geopandas as gpd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import polars as pl
import rasterio
from pyproj import Transformer
from shapely import Point, box

from geomine_iocg_prospectivity.phase1a import (
    BRIEF_BOUNDS,
    DATUMS,
    GRID_CRS,
    RAW,
    ROOT,
    cell_id,
    grid_index,
    label_records,
)


def main():
    out = ROOT / "data/processed/phase-1a"
    images = ROOT / "docs/phases/p1/phase-a2/imgs"
    images.mkdir(parents=True, exist_ok=True)
    mask = gpd.read_file(
        RAW / "IOCG_Prospectivity/TISA_Investigation_Area/TISA_Investigation_Area.shp"
    )
    polygon = mask.to_crs(GRID_CRS).geometry.iloc[0]
    _, records, counts = label_records(ROOT / "data/raw/149917_01_1.xlsx", polygon, 5000, "GDA94")
    cells = pl.read_parquet(out / "phase1a_cells.parquet")
    ids = set(cells["cell_id"])
    records = records.with_columns(
        pl.Series("in_selected_cell", [i in ids for i in records["cell_id"]]),
        pl.Series(
            "polygon_covers",
            [polygon.covers(Point(x, y)) for x, y in zip(records["x_m"], records["y_m"])],
        ),
    )
    coverage = []
    for path in sorted((RAW / "IOCG_Input_Data").glob("*_norm_int.tif")):
        with rasterio.open(path) as src:
            points = list(zip(records["Longitude"], records["Latitude"]))
            values = list(src.sample(points, masked=True))
            valid = [
                not bool(np.ma.getmaskarray(v)[0]) and float(v[0]) != src.nodata for v in values
            ]
            coverage.append(
                {
                    "raster": path.name,
                    "valid_candidate_deposits": sum(valid),
                    "total_candidate_deposits": len(valid),
                }
            )
            records = records.with_columns(pl.Series("valid_" + path.stem, valid))
    base_x, base_y = records["x_m"].to_numpy(), records["y_m"].to_numpy()
    datums = []
    for name, crs in DATUMS.items():
        tr = Transformer.from_crs(crs, GRID_CRS, always_xy=True)
        x, y = tr.transform(records["Longitude"].to_numpy(), records["Latitude"].to_numpy())
        mapped = [cell_id(*grid_index(xx, yy, 5000)) for xx, yy in zip(x, y)]
        datums.append(
            {
                "datum": name,
                "maximum_shift_m": float(np.hypot(x - base_x, y - base_y).max()),
                "changed_cell_assignments": sum(a != b for a, b in zip(mapped, records["cell_id"])),
                "transform_description": tr.description,
                "accuracy_m": tr.accuracy,
            }
        )
    records.write_parquet(out / "phase1a_footprint_audit.parquet")
    summary = {
        "status": "VERIFIED_LOCAL",
        "polygon_crs": str(mask.crs),
        "polygon_valid": bool(polygon.is_valid),
        "polygon_bounds_degrees": list(mask.total_bounds),
        "assignment_bounds": list(BRIEF_BOUNDS),
        "counts": counts,
        "selected_cell_records": records["in_selected_cell"].sum(),
        "contains_covers_differences": int(
            (records["in_footprint"] != records["polygon_covers"]).sum()
        ),
        "raster_point_coverage": coverage,
        "datum_sensitivity": datums,
        "subtype_counts": records.group_by("Principal deposit type")
        .agg(
            pl.len().alias("brief_bounds_records"),
            pl.col("in_footprint").sum().alias("polygon_records"),
            pl.col("in_selected_cell").sum().alias("selected_cell_records"),
        )
        .to_dicts(),
    }
    (out / "phase1a_spatial_verification.json").write_text(json.dumps(summary, indent=2) + "\n")
    fig, ax = plt.subplots(figsize=(10, 8))
    mask.boundary.plot(ax=ax, color="black", label="Supplied investigation polygon")
    x, y = box(*BRIEF_BOUNDS).exterior.xy
    ax.plot(x, y, color="gray", linestyle="--", label="Assignment bounding box")
    with rasterio.open(RAW / "IOCG_Input_Data/S6_norm_int.tif") as src:
        x, y = box(*src.bounds).exterior.xy
        ax.plot(x, y, color="blue", linestyle=":", label="Input raster rectangular extent")
    for kind, marker in [("Tennant Creek", "o"), ("Ernest Henry", "^")]:
        for inside, color in [(True, "forestgreen"), (False, "firebrick")]:
            part = records.filter(
                pl.col("Principal deposit type").str.contains(kind)
                & (pl.col("in_footprint") == inside)
            )
            ax.scatter(
                part["Longitude"],
                part["Latitude"],
                marker=marker,
                color=color,
                s=65,
                label=f"{kind}: " + ("retained" if inside else "excluded"),
                edgecolors="white",
                linewidth=0.4,
            )
    ax.set(
        xlabel="Longitude (assumed GDA94)",
        ylabel="Latitude (assumed GDA94)",
        title="Known IOCG records: boundary and raster-extent comparison",
    )
    ax.legend(fontsize=8, loc="upper left")
    ax.grid(alpha=0.2)
    fig.tight_layout()
    fig.savefig(images / "phase1a_deposit_footprints.png", dpi=160)
    plt.close(fig)
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
