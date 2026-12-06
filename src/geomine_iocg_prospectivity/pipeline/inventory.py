"""Inventory source metadata with Python readers; record unreadable layers."""

from __future__ import annotations

import argparse
import csv
import json
import zipfile
from pathlib import Path

import openpyxl
import pyogrio
import rasterio

from geomine_iocg_prospectivity.paths import ROOT
from geomine_iocg_prospectivity.pipeline.provenance import atomic_json, utc_now


def write_csv(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    columns = sorted({key for row in rows for key in row})
    with path.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def inventory(root: Path = ROOT, output: Path | None = None) -> dict:
    output = output or root / "data/processed/inventory"
    output.mkdir(parents=True, exist_ok=True)
    raw = root / "data/raw"
    dataset = raw / "TISA_IOCG_Prospectivity"
    layers: list[dict] = []
    for path in sorted(dataset.rglob("*.tif")):
        # The package can contain a second archival folder. Inventory it, but
        # only the reviewed canonical IOCG_Input_Data path feeds the model.
        entry = {
            "path": path.relative_to(root).as_posix(),
            "kind": "raster",
            "role": "comparison_only"
            if "IOCG_Prospectivity" in path.parts[len(root.parts) + 3 :]
            else "source_candidate_requires_allowlist",
        }
        try:
            with rasterio.open(path) as raster:
                entry.update(
                    status="readable",
                    driver=raster.driver,
                    crs=str(raster.crs),
                    width=raster.width,
                    height=raster.height,
                    bands=raster.count,
                    dtype=",".join(raster.dtypes),
                    nodata=raster.nodata,
                    bounds=list(raster.bounds),
                    resolution=list(raster.res),
                )
        except (OSError, rasterio.errors.RasterioError) as exc:
            entry.update(status="unreadable", error=str(exc))
        layers.append(entry)
    for path in sorted(dataset.rglob("*.shp")):
        entry = {"path": path.relative_to(root).as_posix(), "kind": "vector", "role": "context"}
        try:
            info = pyogrio.read_info(path)
            entry.update(
                status="readable",
                crs=info.get("crs"),
                geometry=info.get("geometry_type"),
                feature_count=int(info.get("features", -1)),
                fields=[str(value) for value in info.get("fields", [])],
                bounds=[float(value) for value in info.get("total_bounds", [])],
            )
        except (OSError, ValueError, RuntimeError) as exc:
            entry.update(status="unreadable", error=str(exc))
        layers.append(entry)
    for path in sorted(dataset.rglob("*.gdb")):
        if not path.is_dir():
            continue
        entry = {"path": path.relative_to(root).as_posix(), "kind": "file_geodatabase"}
        try:
            entry["vector_layers"] = pyogrio.list_layers(path).tolist()
            entry["vector_status"] = "listed"
        except (OSError, ValueError, RuntimeError) as exc:
            entry.update(vector_status="unreadable", vector_error=str(exc))
        try:
            with rasterio.open(path) as container:
                entry["raster_subdatasets"] = list(container.subdatasets)
                entry["raster_status"] = "listed"
        except (OSError, rasterio.errors.RasterioError) as exc:
            entry.update(raster_status="unreadable", raster_error=str(exc))
        entry["note"] = "Bundled TIFF/Shapefile counterparts support the reproducible pipeline."
        layers.append(entry)
    fields: list[dict] = []
    workbooks = []
    for path in (raw / "149917_01_1.xlsx", dataset / "IOCG Assessment Criteria Table.xlsx"):
        workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
        try:
            sheets = []
            for sheet in workbook:
                first = next(sheet.iter_rows(values_only=True), ())
                names = [str(value) if value is not None else "" for value in first]
                sheets.append(
                    {
                        "sheet": sheet.title,
                        "physical_rows": sheet.max_row,
                        "physical_columns": sheet.max_column,
                        "first_row": names,
                    }
                )
                for index, name in enumerate(names, 1):
                    if name:
                        fields.append(
                            {
                                "path": path.relative_to(root).as_posix(),
                                "sheet": sheet.title,
                                "column_number": index,
                                "first_row_value": name,
                            }
                        )
            workbooks.append({"path": path.relative_to(root).as_posix(), "sheets": sheets})
        finally:
            workbook.close()
    archive = raw / "130587_00_1.zip"
    if not archive.is_file():
        archive = raw / "zip/130587_00_1.zip"
    members = []
    if archive.is_file():
        with zipfile.ZipFile(archive) as source:
            members = [
                {
                    "path": item.filename,
                    "bytes": item.file_size,
                    "compressed_bytes": item.compress_size,
                    "directory": item.is_dir(),
                }
                for item in source.infolist()
            ]
    result = {
        "status": "VERIFIED_LOCAL",
        "generated_at": utc_now(),
        "method": "metadata only; no full-resolution raster arrays or source mutations",
        "rasterio_version": rasterio.__version__,
        "gdal_version": rasterio.__gdal_version__,
        "layers": layers,
        "workbooks": workbooks,
        "archive_members": members,
        "training_allowlist": "docs/phases/p1/phase-b3/feature_config_v1.json",
        "unreadable_layer_policy": "Record the exception; use supplied accessible counterparts.",
    }
    atomic_json(output / "inventory.json", result)
    write_csv(
        output / "layers.csv",
        [
            {
                key: json.dumps(value) if isinstance(value, (list, dict)) else value
                for key, value in row.items()
            }
            for row in layers
        ],
    )
    write_csv(output / "fields.csv", fields)
    write_csv(output / "archive_members.csv", members)
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    result = inventory(args.root.resolve(), args.output)
    print(json.dumps({"layers": len(result["layers"]), "workbooks": len(result["workbooks"])}))


if __name__ == "__main__":
    main()
