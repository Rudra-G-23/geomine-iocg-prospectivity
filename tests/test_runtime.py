"""Catch stale, corrupt and nonportable serving build selections."""

import json

import pytest

from geomine_iocg_prospectivity import runtime


def make_bundle(root, run_id="build-1"):
    folder = root / "models/runs" / run_id
    folder.mkdir(parents=True)
    payload = folder / "payload.json"
    payload.write_text('{"score": 42}')
    manifest = {
        "schema_version": "geomine-serving-bundle-v1",
        "run_id": run_id,
        "model_version": "phase-b3-v1",
        "files": {
            "payload.json": {"bytes": payload.stat().st_size, "sha256": runtime.digest(payload)}
        },
    }
    (folder / "bundle.json").write_text(json.dumps(manifest))
    return folder


def test_bundle_detects_changed_payload(tmp_path):
    bundle = make_bundle(tmp_path)
    assert runtime.verify_bundle(bundle)["run_id"] == "build-1"
    (bundle / "payload.json").write_text('{"score": 99}')
    with pytest.raises(ValueError, match="checksum"):
        runtime.verify_bundle(bundle)


def test_bundle_rejects_path_escape(tmp_path):
    bundle = make_bundle(tmp_path)
    record = json.loads((bundle / "bundle.json").read_text())
    record["files"]["../../outside.json"] = {"bytes": 1, "sha256": "x"}
    (bundle / "bundle.json").write_text(json.dumps(record))
    with pytest.raises(ValueError, match="invalid"):
        runtime.verify_bundle(bundle)


def test_active_pointer_is_relocatable_and_checksum_bound(tmp_path, monkeypatch):
    bundle = make_bundle(tmp_path)
    active = {
        "schema_version": "geomine-active-model-v1",
        "run_id": "build-1",
        "artifact_root": "models/runs/build-1",
        "bundle_sha256": runtime.digest(bundle / "bundle.json"),
    }
    pointer = tmp_path / "models/active.json"
    pointer.write_text(json.dumps(active))
    monkeypatch.setattr(runtime, "ROOT", tmp_path)
    monkeypatch.delenv("GEOMINE_ARTIFACT_ROOT", raising=False)
    assert runtime.artifact_root() == bundle
    active["bundle_sha256"] = "0" * 64
    pointer.write_text(json.dumps(active))
    with pytest.raises(ValueError, match="checksum"):
        runtime.artifact_root()


def test_active_pointer_cannot_escape_registry(tmp_path, monkeypatch):
    (tmp_path / "models").mkdir()
    (tmp_path / "models/active.json").write_text(
        json.dumps(
            {
                "schema_version": "geomine-active-model-v1",
                "run_id": "outside",
                "artifact_root": "../outside",
                "bundle_sha256": "x",
            }
        )
    )
    monkeypatch.setattr(runtime, "ROOT", tmp_path)
    monkeypatch.delenv("GEOMINE_ARTIFACT_ROOT", raising=False)
    with pytest.raises(ValueError, match="models/runs"):
        runtime.artifact_root()
