"""A damaged active pointer must not prevent selection of a verified old build."""

import json

from geomine_iocg_prospectivity import cli
from geomine_iocg_prospectivity.registry import digest


def make_model(root):
    bundle = root / "models/runs/recovery"
    bundle.mkdir(parents=True)
    payload = bundle / "data.json"
    payload.write_text('{"value": 1}')
    (bundle / "bundle.json").write_text(
        json.dumps(
            {
                "schema_version": "geomine-serving-bundle-v1",
                "run_id": "recovery",
                "model_version": "phase-b3-v1",
                "files": {
                    "data.json": {"bytes": payload.stat().st_size, "sha256": digest(payload)}
                },
            }
        )
    )
    (root / "models/active.json").write_text("broken pointer")
    return bundle


def test_list_still_works_with_invalid_active_json(tmp_path, monkeypatch, capsys):
    make_model(tmp_path)
    monkeypatch.setattr(cli, "ROOT", tmp_path)
    assert cli.main(["models", "list"]) == 0
    text = capsys.readouterr().out
    assert "recovery" in text and "unreadable" in text


def test_activate_validates_chosen_build_before_repair(tmp_path, monkeypatch):
    bundle = make_model(tmp_path)
    monkeypatch.setattr(cli, "ROOT", tmp_path)
    calls = []

    def validate(command, **kwargs):
        calls.append(kwargs)

    monkeypatch.setattr(cli.subprocess, "run", validate)
    assert cli.main(["models", "activate", "recovery"]) == 0
    assert calls[0]["env"]["GEOMINE_ARTIFACT_ROOT"] == str(bundle)
    pointer = json.loads((tmp_path / "models/active.json").read_text())
    assert pointer["run_id"] == "recovery"
    assert pointer["bundle_sha256"] == digest(bundle / "bundle.json")


def test_bad_recovery_bundle_cannot_replace_pointer(tmp_path, monkeypatch):
    bundle = make_model(tmp_path)
    (bundle / "data.json").write_text('{"value": 9}')
    monkeypatch.setattr(cli, "ROOT", tmp_path)
    assert cli.main(["models", "activate", "recovery"]) == 1
    assert (tmp_path / "models/active.json").read_text() == "broken pointer"
