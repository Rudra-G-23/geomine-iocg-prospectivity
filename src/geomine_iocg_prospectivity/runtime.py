"""Immutable serving build selection, independent of the source checkout.

A running process pins one bundle. Activating a different bundle takes effect
after restarting the service, so one request cannot mix two model builds.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

from .paths import ROOT
from .registry import digest, verify_bundle


def artifact_root() -> Path:
    explicit = os.environ.get("GEOMINE_ARTIFACT_ROOT")
    if explicit:
        root = Path(explicit).expanduser().resolve()
        if not root.is_dir():
            raise ValueError(f"GEOMINE_ARTIFACT_ROOT is not a directory: {root}")
        return root
    pointer = ROOT / "models/active.json"
    if not pointer.is_file():
        return ROOT
    active = json.loads(pointer.read_text(encoding="utf-8"))
    if active.get("schema_version") != "geomine-active-model-v1":
        raise ValueError("Unsupported active model pointer schema")
    relative = Path(active["artifact_root"])
    target = (ROOT / relative).resolve()
    allowed = (ROOT / "models/runs").resolve()
    if relative.is_absolute() or not target.is_relative_to(allowed):
        raise ValueError("Active model must reference a bundle below models/runs")
    if target.name != active.get("run_id"):
        raise ValueError("Active model run ID disagrees with its bundle directory")
    manifest_path = target / "bundle.json"
    if not manifest_path.is_file():
        raise FileNotFoundError("Active serving bundle is missing; run python geomine.py pipeline")
    if digest(manifest_path) != active.get("bundle_sha256"):
        raise ValueError("Active serving bundle manifest checksum mismatch")
    return target


ARTIFACT_ROOT = artifact_root()


def runtime_identity() -> dict:
    """Return public build provenance without host paths or provider credentials."""
    bundle = ARTIFACT_ROOT / "bundle.json"
    if bundle.is_file():
        record = json.loads(bundle.read_text(encoding="utf-8"))
        return {
            "run_id": record["run_id"],
            "bundle_sha256": digest(bundle),
            "artifact_source": "versioned_bundle",
            "generated_at": record.get("created_at"),
        }
    return {
        "run_id": None,
        "bundle_sha256": None,
        "artifact_source": "working_artifacts",
        "generated_at": None,
    }


def validate_runtime() -> dict:
    """Check the entire immutable bundle before the API becomes ready."""
    if (ARTIFACT_ROOT / "bundle.json").is_file():
        verify_bundle(ARTIFACT_ROOT)
    return runtime_identity()
