#!/usr/bin/env python3
"""Create a bounded, read-only inventory of the supplied GeoMine inputs."""

from __future__ import annotations

import argparse
import csv
import json
import re
import subprocess
import zipfile
from datetime import UTC, datetime
from pathlib import Path
from xml.etree import ElementTree as ET

from geomine_iocg_prospectivity.paths import ROOT

NS = {
    "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}


def rel(path: Path, root: Path) -> str:
    return path.relative_to(root).as_posix()


def gdal_json(dataset: str, cwd: Path) -> tuple[dict | None, str | None]:
    proc = subprocess.run(
        ["gdalinfo", "-json", dataset], cwd=cwd, capture_output=True, text=True, check=False
    )
    try:
        return json.loads(proc.stdout), proc.stderr.strip() or None
    except json.JSONDecodeError:
        return None, (proc.stderr + "\n" + proc.stdout).strip()


def xlsx_rows(path: Path) -> list[dict]:
    """Read worksheets using OOXML only, avoiding an unstated Excel dependency."""
    with zipfile.ZipFile(path) as archive:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in archive.namelist():
            shared = [
                "".join(node.itertext())
                for node in ET.fromstring(archive.read("xl/sharedStrings.xml"))
            ]
        wb = ET.fromstring(archive.read("xl/workbook.xml"))
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets = {node.attrib["Id"]: node.attrib["Target"] for node in rels}
        output: list[dict] = []
        sheets = wb.find("m:sheets", NS)
        for sheet in [] if sheets is None else sheets:
            rid = sheet.attrib[
                "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
            ]
            sheet_xml = ET.fromstring(archive.read("xl/" + targets[rid]))
            rows = sheet_xml.findall(".//m:sheetData/m:row", NS)
            matrix: list[dict[str, str]] = []
            for row in rows:
                values: dict[str, str] = {}
                for cell in row.findall("m:c", NS):
                    address = cell.attrib.get("r", "")
                    column = re.match(r"[A-Z]+", address)
                    if not column:
                        continue
                    value = cell.find("m:v", NS)
                    text = "" if value is None or value.text is None else value.text
                    if cell.attrib.get("t") == "s" and text:
                        text = shared[int(text)]
                    elif cell.attrib.get("t") == "inlineStr":
                        text = "".join(cell.itertext())
                    values[column.group(0)] = text
                matrix.append(values)
            header = matrix[0] if matrix else {}
            headers = [header[key] for key in sorted(header, key=column_index) if header[key]]
            output.append(
                {
                    "sheet": sheet.attrib["name"],
                    "rows": matrix,
                    "headers": headers,
                    "row_count": len(rows),
                }
            )
    return output


def column_index(name: str) -> int:
    answer = 0
    for char in name:
        answer = answer * 26 + ord(char) - 64
    return answer


def raster_rows(gdb: Path, root: Path, role: str, component: str, leakage: str) -> list[dict]:
    portable_gdb = rel(gdb, root)
    root_info, root_error = gdal_json(portable_gdb, root)
    subdatasets = (root_info or {}).get("metadata", {}).get("SUBDATASETS", {})
    names = [value for key, value in subdatasets.items() if key.endswith("_NAME")]
    rows: list[dict] = []
    for dataset in names:
        portable_dataset = dataset.replace(str(root) + "/", "")
        info, error = gdal_json(portable_dataset, root)
        band = (info or {}).get("bands", [{}])[0]
        corners = (info or {}).get("cornerCoordinates", {})
        crs = (info or {}).get("coordinateSystem", {}).get("wkt", "")
        epsg = "EPSG:4283" if '"EPSG",4283' in crs else "unknown"
        name = dataset.rsplit(":", 1)[-1]
        code = name.split("_", 1)[0].removeprefix("^").removeprefix("*")
        component_name = {"S": "source", "D": "energy", "P": "pathway", "T": "deposition"}.get(
            code[:1], component
        )
        rows.append(
            {
                "logical_id": f"{gdb.stem}:{name}",
                "source_path": rel(gdb, root),
                "identifier": portable_dataset,
                "dataset_type": "raster",
                "geometry_type": "",
                "feature_count": "",
                "field_names": "",
                "crs": epsg,
                "extent": json.dumps(corners, separators=(",", ":")),
                "dimensions": "x".join(map(str, (info or {}).get("size", []))),
                "resolution": json.dumps(
                    (info or {}).get("geoTransform", [])[1:6], separators=(",", ":")
                ),
                "data_type": band.get("type", "unknown"),
                "units": "undocumented",
                "nodata": band.get("noDataValue", "unknown"),
                "role": role,
                "component": component_name,
                "provenance": "VERIFIED_LOCAL assessment mappable-proxy raster; criteria workbook and DOCX record derivation",
                "eligibility": leakage,
                "accessible_status": "metadata_read" if info else "metadata_failed",
                "method": "gdalinfo -json; no full raster read",
                "sample_full": "metadata_only",
                "error": error or root_error or "",
            }
        )
    return rows


def archive_rows(path: Path, root: Path) -> list[dict]:
    rows = []
    with zipfile.ZipFile(path) as archive:
        for member in archive.infolist():
            rows.append(
                {
                    "parent_dataset": rel(path, root),
                    "path": member.filename,
                    "extension": Path(member.filename).suffix.lower(),
                    "role": "archive_member",
                    "bytes": member.file_size,
                    "compressed_bytes": member.compress_size,
                }
            )
    return rows


def write_csv(path: Path, rows: list[dict]) -> None:
    keys = sorted({key for row in rows for key in row})
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=keys, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--output", type=Path, default=ROOT / "docs" / "data" / "archive")
    args = parser.parse_args()
    root, output = args.root.resolve(), args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    raw = root / "data" / "raw"
    extracted = raw / "TISA_IOCG_Prospectivity"
    archive = raw / "zip" / "130587_00_1.zip"
    labels = raw / "149917_01_1.xlsx"
    criteria = extracted / "IOCG Assessment Criteria Table.xlsx"
    file_rows = archive_rows(archive, root)
    for path in [labels, criteria, extracted / "Metadata Statement180920.docx"]:
        file_rows.append(
            {
                "parent_dataset": "local_extra",
                "path": rel(path, root),
                "extension": path.suffix.lower(),
                "role": "supporting_document" if path != labels else "label_workbook",
                "bytes": path.stat().st_size,
                "compressed_bytes": "",
            }
        )
    layers = raster_rows(
        extracted / "IOCG_Input_Data.gdb",
        root,
        "assessment_mappable_proxy",
        "unknown_pending_criteria",
        "EXCLUDED_PENDING_PROVENANCE",
    )
    layers += raster_rows(
        extracted / "IOCG_Prospectivity.gdb",
        root,
        "expert_comparison",
        "GA_assessment",
        "COMPARISON_ONLY",
    )
    mask = (
        extracted / "IOCG_Prospectivity" / "TISA_Investigation_Area" / "TISA_Investigation_Area.shp"
    )
    layers.append(
        {
            "logical_id": "IOCG_Prospectivity:TISA_Investigation_Area",
            "source_path": rel(mask, root),
            "identifier": "TISA_Investigation_Area",
            "dataset_type": "vector",
            "geometry_type": "Polygon",
            "feature_count": "1",
            "field_names": "OBJECTID,Descriptio,Label,SHAPE_Leng,SHAPE_Le_1,SHAPE_Ar_1,Shape_Le_2,Shape_Area",
            "crs": "EPSG:4283",
            "extent": "[133.5,-21.0,141.0,-15.0]",
            "dimensions": "",
            "resolution": "",
            "data_type": "",
            "units": "degrees (native CRS)",
            "nodata": "",
            "role": "study_footprint_mask",
            "component": "unknown",
            "provenance": "VERIFIED_LOCAL extracted Shapefile counterpart; FileGDB copy remains CDF-unreadable",
            "eligibility": "PERMITTED_MASK_PENDING_SEMANTIC_CONFIRMATION",
            "accessible_status": "readable_shapefile",
            "method": "pyogrio.read_info; no geometry mutation",
            "sample_full": "1 feature",
            "error": "OpenFileGDB CDF copy is unreadable in this environment",
        }
    )
    fields: list[dict] = []
    workbook_summary = []
    for workbook, purpose in [(labels, "labels"), (criteria, "criteria")]:
        for sheet in xlsx_rows(workbook):
            workbook_summary.append(
                {
                    "path": rel(workbook, root),
                    "purpose": purpose,
                    "sheet": sheet["sheet"],
                    "physical_rows": sheet["row_count"],
                    "headers": sheet["headers"],
                }
            )
            for header in sheet["headers"]:
                fields.append(
                    {
                        "logical_id": f"{workbook.stem}:{sheet['sheet']}",
                        "source_path": rel(workbook, root),
                        "field_name": header,
                        "declared_type": "OOXML cell values; inferred type not computed",
                        "units": "see field name / source documentation",
                        "role": "label_attribute" if purpose == "labels" else "criteria_metadata",
                        "eligibility": "LABEL_ONLY" if purpose == "labels" else "METADATA_ONLY",
                        "sample_value": "not exported to avoid copying workbook data",
                    }
                )
    write_csv(output / "file_inventory.csv", file_rows)
    write_csv(output / "layer_inventory.csv", layers)
    write_csv(output / "field_inventory.csv", fields)
    (output / "inventory.json").write_text(
        json.dumps(
            {
                "generated_at": datetime.now(UTC).isoformat(),
                "root": ".",
                "gdal_version": subprocess.run(
                    ["gdalinfo", "--version"], capture_output=True, text=True
                ).stdout.strip(),
                "files": file_rows,
                "layers": layers,
                "workbooks": workbook_summary,
                "limitations": [
                    ".venv dependencies were installed after this first GDAL metadata pass; rerun to use its interpreter where applicable.",
                    "OpenFileGDB reads raster metadata but not the CDF vector layer.",
                    "No full-raster statistics were calculated.",
                ],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"wrote {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
