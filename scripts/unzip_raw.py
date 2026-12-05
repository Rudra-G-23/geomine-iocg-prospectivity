#!/usr/bin/env python3
"""Recursively extract zip archives in a raw-data directory and separate the zips.

What it does: find every ``*.zip`` under the raw directory, extract it in
place, re-scan so nested zips are extracted too, then move all archives into
a ``zip`` subfolder; invalid zips are left in place with a warning; nothing
is deleted.

Input: 
    RAW_DIR (optional) — directory to scan for zips; defaults to
    ``data/raw`` in this repository. Zips may be at the top level or in any
    subfolder (including inside extracted archives); anything already in
    ``<raw>/zip/`` is ignored.

Output: 
    extracted contents next to each zip; all archives relocated
    (moved, not copied) to ``<raw>/zip/`` (``data/raw/zip/`` by default).

Usage:
    python scripts/unzip_raw.py [RAW_DIR]

See docs/README.md for details.
"""

from __future__ import annotations

import argparse
import os
import shutil
import sys
import zipfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_RAW_DIR = REPO_ROOT / "data" / "raw"
ZIP_STORE_NAME = "zip"
ZIP_SUFFIX = ".zip"


def find_zip_files(root: Path, exclude: Path) -> list[Path]:
    """Return all zip files under ``root`` (recursively), skipping ``exclude``."""
    exclude = exclude.resolve()
    found = []
    for dirpath, _dirnames, filenames in os.walk(root):
        current = Path(dirpath).resolve()
        if current.is_relative_to(exclude):
            continue
        for name in filenames:
            if not name.lower().endswith(ZIP_SUFFIX):
                continue
            resolved = (current / name).resolve()
            if resolved.is_relative_to(exclude):
                continue
            found.append(resolved)
    return sorted(set(found))


def extract_zip(zip_path: Path, dest_dir: Path) -> None:
    """Safely extract ``zip_path`` into ``dest_dir`` (no path traversal)."""
    dest_root = dest_dir.resolve()
    with zipfile.ZipFile(zip_path) as zf:
        for member in zf.infolist():
            target = (dest_root / member.filename).resolve()
            if not target.is_relative_to(dest_root):
                raise zipfile.BadZipFile(
                    f"unsafe member path in {zip_path}: {member.filename!r}"
                )
        zf.extractall(dest_root)


def extract_all(raw_dir: Path, zip_store: Path) -> tuple[list[Path], list[Path]]:
    """Extract every zip under ``raw_dir``, including nested zips, in place.

    Returns ``(extracted, failed)`` lists of zip paths.
    """
    processed: set[Path] = set()
    extracted: list[Path] = []
    failed: list[Path] = []
    while True:
        pending = [p for p in find_zip_files(raw_dir, zip_store) if p not in processed]
        if not pending:
            return extracted, failed
        for zip_path in pending:
            processed.add(zip_path)
            try:
                extract_zip(zip_path, zip_path.parent)
            except zipfile.BadZipFile as exc:
                print(f"warning: skipping invalid zip {zip_path}: {exc}", file=sys.stderr)
                failed.append(zip_path)
                continue
            print(f"extracted: {zip_path}")
            extracted.append(zip_path)


def unique_target(zip_store: Path, name: str) -> Path:
    """Pick a non-colliding destination name inside ``zip_store``."""
    target = zip_store / name
    stem, suffix = target.stem, target.suffix
    counter = 1
    while target.exists():
        target = zip_store / f"{stem}_{counter}{suffix}"
        counter += 1
    return target


def relocate_zips(raw_dir: Path, zip_store: Path, exclude: set[Path]) -> list[Path]:
    """Move every zip under ``raw_dir`` into ``zip_store``, skipping ``exclude``."""
    zip_store.mkdir(parents=True, exist_ok=True)
    relocated: list[Path] = []
    for zip_path in find_zip_files(raw_dir, zip_store):
        if zip_path in exclude:
            continue
        target = unique_target(zip_store, zip_path.name)
        shutil.move(str(zip_path), str(target))
        print(f"relocated: {zip_path} -> {target}")
        relocated.append(target)
    return relocated


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Recursively extract zips under a raw-data directory and "
        f"relocate archives to <raw>/{ZIP_STORE_NAME}/."
    )
    parser.add_argument(
        "raw_dir",
        nargs="?",
        type=Path,
        default=DEFAULT_RAW_DIR,
        help=f"raw-data directory to scan (default: {DEFAULT_RAW_DIR})",
    )
    args = parser.parse_args()

    raw_dir: Path = args.raw_dir.resolve()
    if not raw_dir.is_dir():
        print(f"error: {raw_dir} is not a directory", file=sys.stderr)
        return 1

    zip_store = raw_dir / ZIP_STORE_NAME

    extracted, failed = extract_all(raw_dir, zip_store)
    relocated = relocate_zips(raw_dir, zip_store, exclude=set(failed))

    print(
        f"done: {len(extracted)} archive(s) extracted, "
        f"{len(relocated)} archive(s) relocated to {zip_store}, "
        f"{len(failed)} invalid zip(s) left in place"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
