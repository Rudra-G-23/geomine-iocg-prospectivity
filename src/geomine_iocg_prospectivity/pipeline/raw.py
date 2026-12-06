"""Prepare official raw inputs without moving or overwriting source files."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import stat
import urllib.error
import urllib.request
import zipfile
import zlib
from pathlib import Path, PurePosixPath

from geomine_iocg_prospectivity.paths import ROOT
from geomine_iocg_prospectivity.pipeline.provenance import atomic_json, sha256_file, utc_now

SOURCES = {
    "130587_00_1.zip": "https://d28rz98at9flks.cloudfront.net/130587/130587_00_1.zip",
    "149917_01_1.xlsx": "https://d28rz98at9flks.cloudfront.net/149917/149917_01_1.xlsx",
}
DATASET_DIRECTORY = "TISA_IOCG_Prospectivity"
REQUIRED_LAYERS = (
    "S6_norm_int",
    "S2_norm_int",
    "D3_norm_int",
    "D1a_norm_int",
    "P3_norm_int",
    "P4_norm_int",
    "T1b1_norm_int",
    "T1c4_norm_int",
)


def download_missing(destination: Path, url: str) -> None:
    """Download atomically; an existing source is never replaced."""
    if destination.is_file():
        return
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_name(f".{destination.name}.{os.getpid()}.part")
    request = urllib.request.Request(url, headers={"User-Agent": "GeoMine-reproducible-pipeline/1"})
    try:
        with (
            urllib.request.urlopen(request, timeout=60) as response,
            temporary.open("xb") as output,
        ):
            shutil.copyfileobj(response, output, length=1024 * 1024)
        if not zipfile.is_zipfile(temporary):
            raise ValueError(f"Downloaded {destination.name} is not a valid ZIP-based file")
        # A second process may have completed while this download was running.
        if destination.exists():
            raise FileExistsError(f"Source appeared during download: {destination}")
        os.link(temporary, destination)
        temporary.unlink()
    except (OSError, urllib.error.URLError, ValueError) as exc:
        raise RuntimeError(
            f"Could not download {destination.name}. Download {url} manually to {destination}. "
            f"Reason: {exc}"
        ) from exc
    finally:
        temporary.unlink(missing_ok=True)


def checked_destination(directory: Path, member: zipfile.ZipInfo) -> Path:
    name = member.filename.replace("\\", "/")
    parts = PurePosixPath(name).parts
    if not parts or name.startswith("/") or ".." in parts or ":" in parts[0]:
        raise ValueError(f"Unsafe archive member: {member.filename}")
    kind = stat.S_IFMT(member.external_attr >> 16)
    if kind not in (0, stat.S_IFREG, stat.S_IFDIR):
        raise ValueError(f"Archive special file is not supported: {member.filename}")
    target = (directory / name).resolve()
    if not target.is_relative_to(directory.resolve()):
        raise ValueError(f"Archive member escapes destination: {member.filename}")
    return target


def crc32_file(path: Path) -> int:
    value = 0
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            value = zlib.crc32(chunk, value)
    return value & 0xFFFFFFFF


def extract_preserving(archive: Path, directory: Path) -> dict:
    """Extract missing members; verify existing bytes and refuse conflicts.

    A receipt avoids repeated CRC reads of unchanged files. A raw file changed
    after extraction is verified again and never silently repaired/overwritten.
    """
    directory.mkdir(parents=True, exist_ok=True)
    receipt_path = directory / f".geomine-extraction-{archive.stem}.json"
    digest = sha256_file(archive)
    try:
        prior = json.loads(receipt_path.read_text())
    except (FileNotFoundError, json.JSONDecodeError):
        prior = {}
    known = prior.get("files", {}) if prior.get("archive_sha256") == digest else {}
    with zipfile.ZipFile(archive) as source:
        members = [(item, checked_destination(directory, item)) for item in source.infolist()]
        missing_bytes = sum(i.file_size for i, p in members if not i.is_dir() and not p.exists())
        print(
            f"Preparing {archive.name}: {len(members)} archive members; "
            f"{missing_bytes / 1e9:.2f} GB of missing files to extract. "
            "Original archive stays in place.",
            flush=True,
        )
        free = shutil.disk_usage(directory).free
        if free < missing_bytes + 512 * 1024 * 1024:
            raise OSError(
                f"Insufficient disk: extraction needs {missing_bytes / 1e9:.2f} GB plus "
                f"0.5 GB headroom; {free / 1e9:.2f} GB available."
            )
        records = {}
        extracted = 0
        for index, (item, target) in enumerate(members, 1):
            if item.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            relative = target.relative_to(directory).as_posix()
            old = known.get(relative, {})
            if target.exists():
                observed = target.stat()
                identical_receipt = (
                    old.get("bytes") == observed.st_size == item.file_size
                    and old.get("mtime_ns") == observed.st_mtime_ns
                    and old.get("crc32") == item.CRC
                )
                if not identical_receipt and (
                    observed.st_size != item.file_size or crc32_file(target) != item.CRC
                ):
                    raise ValueError(
                        f"Existing raw file differs from archive: {target}. Preserve it and "
                        "resolve the source conflict before rerunning; no file was overwritten."
                    )
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                temporary = target.with_name(f".{target.name}.{os.getpid()}.part")
                try:
                    with source.open(item) as data, temporary.open("xb") as output:
                        shutil.copyfileobj(data, output, length=1024 * 1024)
                    os.link(temporary, target)
                    temporary.unlink()
                finally:
                    temporary.unlink(missing_ok=True)
                extracted += 1
            if index % 100 == 0:
                print(f"  {archive.name}: checked {index}/{len(members)} members", flush=True)
            observed = target.stat()
            records[relative] = {
                "bytes": observed.st_size,
                "mtime_ns": observed.st_mtime_ns,
                "crc32": item.CRC,
            }
    result = {
        "archive_sha256": digest,
        "archive_name": archive.name,
        "member_files": len(records),
        "extracted_now": extracted,
        "files": records,
    }
    atomic_json(receipt_path, result)
    print(
        f"Prepared {archive.name}: {len(records)} files verified, {extracted} newly extracted.",
        flush=True,
    )
    return result


def validate_layout(raw: Path) -> list[Path]:
    dataset = raw / DATASET_DIRECTORY
    required = [
        raw / "149917_01_1.xlsx",
        dataset / "IOCG Assessment Criteria Table.xlsx",
        dataset / "Metadata Statement180920.docx",
        *(dataset / "IOCG_Input_Data" / f"{name}.tif" for name in REQUIRED_LAYERS),
        *(
            dataset / "IOCG_Prospectivity/TISA_Investigation_Area" / f"TISA_Investigation_Area.{s}"
            for s in ("shp", "shx", "dbf", "prj")
        ),
        dataset / "IOCG_Prospectivity/IOCG_Final.tif",
    ]
    missing = [path for path in required if not path.is_file()]
    if missing:
        names = "\n".join(f"  - {path.relative_to(raw)}" for path in missing)
        raise FileNotFoundError(f"Raw dataset is incomplete under {raw}:\n{names}")
    return required


def prepare(root: Path = ROOT, download: bool = False) -> dict:
    raw = root / "data/raw"
    raw.mkdir(parents=True, exist_ok=True)
    archive = raw / "130587_00_1.zip"
    historical = raw / "zip/130587_00_1.zip"
    if not archive.exists() and historical.exists():
        archive = historical
    workbook = raw / "149917_01_1.xlsx"
    if download:
        for path in (archive, workbook):
            if not path.is_file():
                print(f"Downloading {path.name} from Geoscience Australia", flush=True)
                download_missing(path, SOURCES[path.name])
    if not workbook.is_file() or (not archive.is_file() and not (raw / DATASET_DIRECTORY).is_dir()):
        raise FileNotFoundError(
            "Place 130587_00_1.zip and 149917_01_1.xlsx in data/raw/ (the old data/raw/zip/ "
            "location is also supported), or rerun `python geomine.py pipeline --download`."
        )
    extracted = extract_preserving(archive, raw) if archive.is_file() else None
    nested_records = []
    # The official outer ZIP contains GDBs and two ZIPs with the accessible
    # TIFF/Shapefile counterparts. Their contents are required, not optional.
    for filename in ("IOCG_Input_Data.zip", "IOCG_Prospectivity.zip"):
        nested = raw / DATASET_DIRECTORY / filename
        if nested.is_file():
            receipt = extract_preserving(nested, nested.parent)
            nested_records.append(
                {
                    "path": nested.relative_to(root).as_posix(),
                    "sha256": receipt["archive_sha256"],
                    "member_files": receipt["member_files"],
                }
            )
    validate_layout(raw)
    result = {
        "prepared_at": utc_now(),
        "status": "VERIFIED_LOCAL",
        "archive": None
        if not archive.is_file()
        else {
            "path": archive.relative_to(root).as_posix(),
            "sha256": sha256_file(archive),
            "bytes": archive.stat().st_size,
            "url": SOURCES[archive.name],
        },
        "workbook": {
            "path": workbook.relative_to(root).as_posix(),
            "sha256": sha256_file(workbook),
            "bytes": workbook.stat().st_size,
            "url": SOURCES[workbook.name],
        },
        "archive_source_available": archive.is_file(),
        "nested_archives": nested_records,
        "extracted_files": None if extracted is None else extracted["member_files"],
        "raw_sources_preserved": True,
    }
    atomic_json(root / "data/processed/input_manifest.json", result)
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true")
    args = parser.parse_args()
    print(json.dumps(prepare(download=args.download), indent=2))


if __name__ == "__main__":
    main()
