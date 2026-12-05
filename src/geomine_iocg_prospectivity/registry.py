"""Serving bundle integrity helpers independent of current active selection.

Recovery commands must work even when models/active.json is damaged. This
module therefore performs no filesystem selection or data loading at import.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path


def digest(path: Path) -> str:
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def verify_bundle(root: Path, expected_manifest_hash: str | None = None) -> dict:
    root = root.resolve()
    path = root / "bundle.json"
    if expected_manifest_hash is not None and digest(path) != expected_manifest_hash:
        raise ValueError("Active serving bundle manifest checksum does not match the registry")
    manifest = json.loads(path.read_text(encoding="utf-8"))
    if manifest.get("schema_version") != "geomine-serving-bundle-v1":
        raise ValueError("Unsupported serving bundle schema")
    files = manifest.get("files")
    if not isinstance(files, dict) or not files:
        raise ValueError("Serving bundle has no artifact inventory")
    for name, record in files.items():
        candidate = (root / name).resolve()
        if not candidate.is_relative_to(root) or not candidate.is_file():
            raise ValueError(f"Missing or invalid serving artifact: {name}")
        if candidate.stat().st_size != record["bytes"] or digest(candidate) != record["sha256"]:
            raise ValueError(f"Serving artifact checksum mismatch: {name}")
    return manifest
