"""Regression checks for clean-checkout, source preservation and release safety."""

from __future__ import annotations

import json
import stat
import zipfile
from pathlib import Path

import pytest

from geomine_iocg_prospectivity.pipeline import orchestrator
from geomine_iocg_prospectivity.pipeline.orchestrator import cache_valid, publish_bundle
from geomine_iocg_prospectivity.pipeline.provenance import file_records, git_revision, sha256_file
from geomine_iocg_prospectivity.pipeline.raw import extract_preserving, prepare


def make_archive(path: Path, files: dict[str, bytes]) -> None:
    with zipfile.ZipFile(path, "w") as archive:
        for name, contents in files.items():
            archive.writestr(name, contents)


def test_extraction_preserves_archive_and_refuses_changed_raw(tmp_path):
    archive = tmp_path / "source.zip"
    make_archive(archive, {"dataset/value.tif": b"source bytes"})
    original_hash = sha256_file(archive)
    raw = tmp_path / "raw"
    first = extract_preserving(archive, raw)
    second = extract_preserving(archive, raw)
    assert first["extracted_now"] == 1
    assert second["extracted_now"] == 0
    assert sha256_file(archive) == original_hash
    target = raw / "dataset/value.tif"
    target.write_bytes(b"local edited")
    with pytest.raises(ValueError, match="differs from archive"):
        extract_preserving(archive, raw)
    assert target.read_bytes() == b"local edited"


@pytest.mark.parametrize("name", ["../outside", "/absolute", "C:/windows", "a/../../escape"])
def test_archive_cannot_escape_raw_directory(tmp_path, name):
    archive = tmp_path / "source.zip"
    make_archive(archive, {name: b"untrusted"})
    with pytest.raises(ValueError, match="Unsafe archive member"):
        extract_preserving(archive, tmp_path / "raw")


def test_archive_symlink_rejected_before_writing(tmp_path):
    archive = tmp_path / "source.zip"
    link = zipfile.ZipInfo("link")
    link.create_system = 3
    link.external_attr = (stat.S_IFLNK | 0o777) << 16
    with zipfile.ZipFile(archive, "w") as output:
        output.writestr("regular.txt", b"safe")
        output.writestr(link, "../outside")
    with pytest.raises(ValueError, match="special file"):
        extract_preserving(archive, tmp_path / "raw")
    assert not (tmp_path / "raw/regular.txt").exists()


def test_missing_inputs_show_actionable_single_command(tmp_path):
    with pytest.raises(FileNotFoundError, match="pipeline --download"):
        prepare(tmp_path)


def test_pipeline_explicitly_extracts_nested_tiff_packages(tmp_path, monkeypatch):
    raw = tmp_path / "data/raw"
    raw.mkdir(parents=True)
    dataset = raw / "TISA_IOCG_Prospectivity"
    dataset.mkdir()
    make_archive(raw / "130587_00_1.zip", {"TISA_IOCG_Prospectivity/readme.txt": b"archive"})
    (raw / "149917_01_1.xlsx").write_bytes(b"workbook fixture")
    for name, member in (("IOCG_Input_Data", "layer.tif"), ("IOCG_Prospectivity", "area.shp")):
        make_archive(dataset / f"{name}.zip", {f"{name}/{member}": b"nested source"})
    monkeypatch.setattr("geomine_iocg_prospectivity.pipeline.raw.validate_layout", lambda _: [])
    record = prepare(tmp_path)
    assert len(record["nested_archives"]) == 2
    assert (dataset / "IOCG_Input_Data/layer.tif").read_bytes() == b"nested source"
    assert (dataset / "IOCG_Prospectivity/area.shp").read_bytes() == b"nested source"
    assert (dataset / "IOCG_Input_Data.zip").is_file()


def test_cache_detects_modified_or_missing_generated_artifacts(tmp_path):
    output = tmp_path / "output.parquet"
    output.write_bytes(b"first")
    entry = {"fingerprint": "code-and-inputs", "outputs": file_records(tmp_path, [output])}
    assert cache_valid(tmp_path, entry, "code-and-inputs")
    assert not cache_valid(tmp_path, entry, "new-code")
    output.write_bytes(b"other")
    assert not cache_valid(tmp_path, entry, "code-and-inputs")
    output.unlink()
    assert not cache_valid(tmp_path, entry, "code-and-inputs")


def test_zip_checkout_does_not_require_git_metadata(tmp_path):
    assert git_revision(tmp_path) is None


def test_zip_checkout_ignores_inherited_git_metadata(tmp_path, monkeypatch):
    monkeypatch.setenv("GIT_DIR", str(Path.cwd() / ".git"))
    assert git_revision(tmp_path) is None


def test_incomplete_release_does_not_replace_active_model(tmp_path):
    models = tmp_path / "models"
    models.mkdir()
    active = models / "active.json"
    active.write_text('{"run_id":"previous"}')
    with pytest.raises(FileNotFoundError, match="incomplete bundle"):
        publish_bundle(tmp_path, "new-run", {"status": "VERIFIED_LOCAL"}, False)
    assert json.loads(active.read_text()) == {"run_id": "previous"}


def test_published_bundle_is_portable_and_independent_of_working_outputs(tmp_path, monkeypatch):
    model_manifest = tmp_path / "docs/phases/p1/phase-b3/results/manifest.json"
    model_manifest.parent.mkdir(parents=True)
    model_manifest.write_text('{"selected_model_version":"phase-b3-v1"}')
    cells = tmp_path / "cells.parquet"
    cells.write_bytes(b"frozen serving fixture")
    monkeypatch.setattr(orchestrator, "STAGES", ())
    monkeypatch.setattr(orchestrator, "verify_staged_bundle", lambda *_: None)
    monkeypatch.setattr(
        orchestrator, "serving_files", lambda root, snapshot: [model_manifest, cells]
    )
    active = publish_bundle(tmp_path, "run-a", {"status": "VERIFIED_LOCAL"}, False)
    assert active["artifact_root"] == "models/runs/run-a"
    bundle = tmp_path / active["artifact_root"]
    assert sha256_file(bundle / "bundle.json") == active["bundle_sha256"]
    cells.write_bytes(b"new training output")
    assert (bundle / "cells.parquet").read_bytes() == b"frozen serving fixture"
    with pytest.raises(FileExistsError):
        publish_bundle(tmp_path, "run-a", {"status": "VERIFIED_LOCAL"}, False)


def test_two_concurrent_builds_cannot_mutate_same_outputs(tmp_path):
    with orchestrator.build_lock(tmp_path):
        with pytest.raises(RuntimeError, match="Another pipeline"):
            with orchestrator.build_lock(tmp_path):
                pytest.fail("A second build should not acquire the lock")
    assert not (tmp_path / ".cache/pipeline/build.lock").exists()


def test_staged_consumer_failure_keeps_previous_active_bundle(tmp_path, monkeypatch):
    manifest = tmp_path / "docs/phases/p1/phase-b3/results/manifest.json"
    manifest.parent.mkdir(parents=True)
    manifest.write_text('{"selected_model_version":"phase-b3-v1"}')
    active = tmp_path / "models/active.json"
    active.parent.mkdir()
    active.write_text('{"run_id":"previous-good-run"}')
    monkeypatch.setattr(orchestrator, "STAGES", ())
    monkeypatch.setattr(orchestrator, "serving_files", lambda *_: [manifest])

    def reject(*_):
        raise RuntimeError("consumer could not resolve its artifact")

    monkeypatch.setattr(orchestrator, "verify_staged_bundle", reject)
    with pytest.raises(RuntimeError, match="consumer"):
        publish_bundle(tmp_path, "new-broken-run", {}, False)
    assert json.loads(active.read_text())["run_id"] == "previous-good-run"
    assert not (tmp_path / "models/runs/new-broken-run").exists()


def test_snapshot_identity_tracks_bytes_without_requiring_git():
    from geomine_iocg_prospectivity.pipeline.snapshot import source_identity

    inputs = [
        {"path": "cells.parquet", "sha256": "first", "bytes": 10},
        {"path": "config.json", "sha256": "configuration", "bytes": 20},
    ]
    code = [{"path": "scorer.py", "sha256": "source", "bytes": 30}]
    first = source_identity(inputs, code)
    assert first.startswith("sha256:") and len(first) == 71
    assert source_identity(list(reversed(inputs)), code) == first
    changed = [dict(inputs[0], sha256="second"), inputs[1]]
    assert source_identity(changed, code) != first
    assert source_identity(inputs, [dict(code[0], sha256="changed-code")]) != first


def test_optional_historical_audits_do_not_invalidate_current_model_cache():
    stage = next(stage for stage in orchestrator.STAGES if stage.name == "baseline")
    main_inputs = {"inventory": "inventory-hash", "features": "current-features-hash"}
    with_history = dict(main_inputs, legacy_phase1a="historical-features-hash")
    signature = orchestrator.stage_fingerprint("source-hash", stage, main_inputs)
    assert orchestrator.stage_fingerprint("source-hash", stage, with_history) == signature
    changed = dict(with_history, features="changed-current-features-hash")
    assert orchestrator.stage_fingerprint("source-hash", stage, changed) != signature
