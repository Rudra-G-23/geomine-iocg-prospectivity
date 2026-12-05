"""Sequential, resumable build from immutable sources to a verified serving bundle."""

from __future__ import annotations

import argparse
import hashlib
import importlib.metadata
import json
import os
import re
import shutil
import subprocess
import sys
import time
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from geomine_iocg_prospectivity.paths import ROOT
from geomine_iocg_prospectivity.pipeline.provenance import (
    atomic_json,
    file_records,
    git_revision,
    sha256_file,
    utc_now,
)
from geomine_iocg_prospectivity.pipeline.raw import prepare

PACKAGE = "geomine_iocg_prospectivity"


@dataclass(frozen=True)
class Stage:
    name: str
    module: str
    required: tuple[str, ...]
    capture: tuple[str, ...] = ()


STAGES = (
    Stage(
        "inventory",
        f"{PACKAGE}.pipeline.inventory",
        (
            "data/processed/inventory/inventory.json",
            "data/processed/inventory/layers.csv",
            "data/processed/inventory/fields.csv",
            "data/processed/inventory/archive_members.csv",
        ),
    ),
    Stage(
        "features",
        f"{PACKAGE}.phase1b_dataset",
        (
            "data/processed/phase-1b/phase1b_cells.parquet",
            "data/processed/phase-1b/phase1b_deposit_audit.parquet",
            "data/processed/phase-1b/phase1b_expert_comparison.parquet",
            "data/processed/phase-1b/phase1b_schema.json",
            "data/processed/phase-1b/phase1b_expert_schema.json",
            "data/processed/phase-1b/phase1b_manifest.json",
        ),
    ),
    Stage("baseline", f"{PACKAGE}.baseline", ("data/processed/phase-1b/phase1b_baseline.parquet",)),
    Stage(
        "spatial_ml",
        f"{PACKAGE}.spatial_ml",
        (
            "data/processed/phase-1b/phase1b_predictions.parquet",
            "data/processed/phase-1b/phase1b_folds.parquet",
            "docs/phases/p1/phase-b2/results/validation_metrics.csv",
            "docs/phases/p1/phase-b2/results/validation_summary.json",
            "docs/phases/p1/phase-b2/results/success_curves.csv",
            "docs/phases/p1/phase-b2/model/logistic_model.pkl",
        ),
        ("docs/phases/p1/phase-b2/results/*.csv", "docs/phases/p1/phase-b2/figures/*.png"),
    ),
    Stage(
        "selected_model",
        f"{PACKAGE}.phase_b3",
        (
            "data/processed/phase-b3/phase_b3_cells.parquet",
            "docs/phases/p1/phase-b3/results/manifest.json",
            "docs/phases/p1/phase-b3/results/metrics.csv",
            "docs/phases/p1/phase-b3/results/greenfield_targets.csv",
            "docs/phases/p1/phase-b3/results/held_out_positive_ranks.csv",
            "docs/phases/p1/phase-b3/results/success_curves.csv",
            "docs/phases/p1/phase-b3/results/bagged_model.pkl",
        ),
        ("docs/phases/p1/phase-b3/figures/*.png",),
    ),
    Stage(
        "target_distances",
        f"{PACKAGE}.pipeline.distances",
        (
            "data/processed/phase-b3/phase_b3_deposit_distances.parquet",
            "data/processed/phase-b3/phase2_distance_manifest.json",
        ),
    ),
    Stage(
        "coverage",
        f"{PACKAGE}.pipeline.coverage",
        (
            "data/processed/phase-b3/phase4_sampled_coverage.json",
            "data/processed/phase-b3/phase4_coverage_manifest.json",
        ),
    ),
    Stage(
        "snapshot",
        f"{PACKAGE}.pipeline.snapshot",
        (
            "frontend/public/snapshot/manifest.json",
            "frontend/public/snapshot/metadata.json",
            "data/processed/phase-3/snapshot_manifest.json",
        ),
        ("frontend/public/snapshot/**/*",),
    ),
    Stage(
        "validation",
        f"{PACKAGE}.pipeline.validation",
        ("data/processed/validation/validation.json",),
        ("data/processed/validation/analyst/**/*",),
    ),
)

LEGACY_STAGES = (
    Stage(
        "legacy_phase1a",
        f"{PACKAGE}.phase1a",
        (
            "data/processed/phase-1a/phase1a_cells.parquet",
            "data/processed/phase-1a/phase1a_manifest.json",
        ),
        ("data/processed/phase-1a/*.json", "data/processed/phase-1a/*.parquet"),
    ),
    Stage(
        "legacy_quality",
        f"{PACKAGE}.pipeline.quality",
        (),
        ("docs/phases/p1/phase-a2/others/*", "docs/phases/p1/phase-a2/imgs/*"),
    ),
    Stage(
        "legacy_spatial_audit",
        f"{PACKAGE}.pipeline.spatial_verification",
        ("data/processed/phase-1a/phase1a_spatial_verification.json",),
        ("docs/phases/p1/phase-a2/imgs/*", "data/processed/phase-1a/*.parquet"),
    ),
)


def output_records(root: Path, stage: Stage) -> dict[str, dict]:
    missing = [name for name in stage.required if not (root / name).is_file()]
    if missing:
        raise FileNotFoundError(f"Stage {stage.name} did not create required outputs: {missing}")
    paths = [root / name for name in stage.required]
    for pattern in stage.capture:
        paths.extend(path for path in root.glob(pattern) if path.is_file())
    return file_records(root, paths)


def cache_valid(root: Path, entry: dict, fingerprint: str) -> bool:
    if entry.get("fingerprint") != fingerprint or not entry.get("outputs"):
        return False
    for name, expected in entry["outputs"].items():
        path = root / name
        if not path.is_file() or path.stat().st_size != expected["bytes"]:
            return False
        if sha256_file(path) != expected["sha256"]:
            return False
    return True


def stage_fingerprint(signature: str, stage: Stage, upstream: dict[str, str]) -> str:
    """Optional historical audits never become dependencies of the current model."""
    legacy = stage.name.startswith("legacy_")
    dependencies = {
        name: value for name, value in upstream.items() if name.startswith("legacy_") == legacy
    }
    return hashlib.sha256(
        f"{signature}:{stage.module}:{json.dumps(dependencies, sort_keys=True)}".encode()
    ).hexdigest()


def collect_build_inputs(root: Path) -> dict:
    raw = root / "data/raw/TISA_IOCG_Prospectivity"
    inputs = [root / "data/raw/149917_01_1.xlsx"]
    for pattern in (
        "IOCG_Input_Data/*_norm_int.tif",
        "IOCG_Prospectivity/IOCG_Final*.tif",
        "IOCG_Prospectivity/TISA_Investigation_Area/TISA_Investigation_Area.*",
        "IOCG Assessment Criteria Table.xlsx",
        "Metadata Statement180920.docx",
    ):
        inputs.extend(path for path in raw.glob(pattern) if path.is_file())
    code = list((root / "src/geomine_iocg_prospectivity").rglob("*.py"))
    config = [
        root / "pyproject.toml",
        root / "uv.lock",
        root / "docs/phases/p1/phase-b2/feature_eligibility.json",
        root / "docs/phases/p1/phase-b3/feature_config_v1.json",
        root / "docs/phases/p1/others/phase1a_feature_allowlist.json",
    ]
    return {
        "raw": file_records(root, inputs),
        "code": file_records(root, code),
        "configuration": file_records(root, config),
        "python": sys.version.split()[0],
        "packages": {
            name: importlib.metadata.version(name)
            for name in (
                "numpy",
                "polars",
                "rasterio",
                "pyproj",
                "geopandas",
                "pyogrio",
                "shapely",
                "pandas",
                "scikit-learn",
                "fastapi",
                "httpx",
            )
        },
    }


@contextmanager
def build_lock(root: Path):
    path = root / ".cache/pipeline/build.lock"
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError as exc:
        raise RuntimeError(
            f"Another pipeline owns {path}. If its process has exited, remove only this lock "
            "file and rerun. Never run two GIS builds against one working directory."
        ) from exc
    try:
        with os.fdopen(descriptor, "w") as stream:
            stream.write(json.dumps({"pid": os.getpid(), "started_at": utc_now()}))
        yield
    finally:
        path.unlink(missing_ok=True)


def execute_stage(root: Path, stage: Stage, log: Path, environment: dict[str, str]) -> None:
    log.parent.mkdir(parents=True, exist_ok=True)
    command = [sys.executable, "-m", stage.module]
    with log.open("w", encoding="utf-8") as stream:
        result = subprocess.run(
            command, cwd=root, env=environment, stdout=stream, stderr=subprocess.STDOUT, check=False
        )
    if result.returncode:
        tail = "\n".join(log.read_text(errors="replace").splitlines()[-25:])
        raise RuntimeError(f"Stage {stage.name} failed ({result.returncode}). Log: {log}\n{tail}")


def serving_files(root: Path, snapshot: bool) -> list[Path]:
    patterns = (
        "data/processed/phase-b3/*.parquet",
        "data/processed/phase-b3/*.json",
        "data/processed/phase-1b/*.parquet",
        "data/processed/phase-1b/*.json",
        "docs/phases/p1/phase-b3/feature_config_v1.json",
        "docs/phases/p1/phase-b3/results/*.json",
        "docs/phases/p1/phase-b3/results/*.csv",
        "docs/phases/p1/phase-b3/results/*.pkl",
        "docs/phases/p1/phase-b3/figures/*.png",
        "docs/phases/p1/phase-b2/model/*.pkl",
        "docs/phases/p1/phase-b2/results/*.json",
        "docs/phases/p1/phase-b2/results/*.csv",
        "data/processed/validation/**/*",
    )
    paths = [p for pattern in patterns for p in root.glob(pattern) if p.is_file()]
    if snapshot:
        paths.extend(p for p in (root / "frontend/public/snapshot").rglob("*") if p.is_file())
    return sorted(set(paths))


def verify_staged_bundle(root: Path, staging: Path) -> None:
    """Open copied artifacts through actual consumers before changing active.json."""
    environment = os.environ.copy()
    environment.update(
        GEOMINE_ROOT=str(root),
        GEOMINE_ARTIFACT_ROOT=str(staging),
        PYTHONPATH=str(root / "src"),
        GEOMINE_ANALYST_PROVIDER="deterministic",
        OPENBLAS_NUM_THREADS="1",
        OMP_NUM_THREADS="1",
        POLARS_MAX_THREADS="2",
    )
    result = subprocess.run(
        [sys.executable, "-m", f"{PACKAGE}.pipeline.validation", "--bundle-only"],
        cwd=root,
        env=environment,
        text=True,
        capture_output=True,
        check=False,
    )
    if result.returncode:
        detail = "\n".join((result.stdout + result.stderr).splitlines()[-25:])
        raise RuntimeError(f"Copied serving bundle failed consumer validation:\n{detail}")


def publish_bundle(root: Path, run_id: str, validation: dict, snapshot: bool) -> dict:
    destination = root / "models/runs" / run_id
    staging = destination.with_name(f".{run_id}.building")
    if destination.exists() or staging.exists():
        raise FileExistsError(f"Run bundle already exists: {destination}")
    paths = serving_files(root, snapshot)
    required = [
        name
        for stage in STAGES
        if stage.name
        in {"features", "selected_model", "target_distances", "coverage", "validation"}
        for name in stage.required
    ]
    missing = [name for name in required if not (root / name).is_file()]
    if missing:
        raise FileNotFoundError(f"Cannot publish incomplete bundle: {missing}")
    staging.mkdir(parents=True)
    try:
        for source in paths:
            target = staging / source.relative_to(root)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
        model = json.loads((root / "docs/phases/p1/phase-b3/results/manifest.json").read_text())
        bundle = {
            "schema_version": "geomine-serving-bundle-v1",
            "run_id": run_id,
            "model_version": model["selected_model_version"],
            "created_at": utc_now(),
            "files": file_records(staging, [staging / p.relative_to(root) for p in paths]),
            "validation": validation,
            "note": "Derived serving/model artifacts only. Original sources remain in data/raw.",
        }
        atomic_json(staging / "bundle.json", bundle)
        verify_staged_bundle(root, staging)
        # The rename is on one filesystem. No consumer sees a partly copied bundle.
        staging.rename(destination)
    except BaseException:
        # Keep a failed staging directory for diagnosis; never change active.json.
        raise
    active = {
        "schema_version": "geomine-active-model-v1",
        "run_id": run_id,
        "model_version": bundle["model_version"],
        "artifact_root": destination.relative_to(root).as_posix(),
        "bundle_sha256": sha256_file(destination / "bundle.json"),
        "activated_at": utc_now(),
    }
    atomic_json(root / "models/active.json", active)
    return active


def run_pipeline(
    root: Path = ROOT,
    *,
    download: bool = False,
    force: bool = False,
    skip_snapshot: bool = False,
    include_legacy: bool = False,
    run_id: str | None = None,
) -> dict:
    run_id = run_id or datetime.now(UTC).strftime("%Y%m%dT%H%M%S%fZ")
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,79}", run_id) or ".." in run_id:
        raise ValueError(
            "Run ID must be 1-80 letters, digits, dots, underscores or hyphens; no '..'."
        )
    directory = root / "data/runs" / run_id
    if directory.exists():
        raise FileExistsError(f"Run ID already exists: {run_id}. Choose a new --run-id.")
    with build_lock(root):
        directory.mkdir(parents=True)
        manifest_path = directory / "manifest.json"
        manifest = {
            "schema_version": "geomine-pipeline-run-v1",
            "run_id": run_id,
            "started_at": utc_now(),
            "status": "running",
            "stages": [],
            "git_revision": git_revision(root),
            "options": {
                "download": download,
                "force": force,
                "snapshot": not skip_snapshot,
                "include_legacy": include_legacy,
            },
        }
        atomic_json(manifest_path, manifest)
        started = time.monotonic()
        try:
            print("Preparing immutable raw inputs...", flush=True)
            manifest["sources"] = prepare(root, download)
            print("Hashing input, code and configuration lineage...", flush=True)
            inputs = collect_build_inputs(root)
            manifest["inputs"] = inputs
            signature = hashlib.sha256(json.dumps(inputs, sort_keys=True).encode()).hexdigest()
            cache_path = root / ".cache/pipeline/stages.json"
            try:
                cache = json.loads(cache_path.read_text())
            except (FileNotFoundError, json.JSONDecodeError):
                cache = {}
            environment = os.environ.copy()
            environment.update(
                GEOMINE_ROOT=str(root),
                GEOMINE_ARTIFACT_ROOT=str(root),
                PYTHONPATH=str(root / "src"),
                MPLBACKEND="Agg",
                OPENBLAS_NUM_THREADS="1",
                OMP_NUM_THREADS="1",
                POLARS_MAX_THREADS="2",
                GDAL_NUM_THREADS="1",
                GEOMINE_ANALYST_PROVIDER="deterministic",
            )
            stages = [
                *(LEGACY_STAGES if include_legacy else ()),
                *(s for s in STAGES if not (s.name == "snapshot" and skip_snapshot)),
            ]
            upstream = {}
            for index, stage in enumerate(stages, 1):
                step_start = time.monotonic()
                fingerprint = stage_fingerprint(signature, stage, upstream)
                cached = cache.get(stage.name, {})
                # Validation is cheap and checks live API/evaluation behavior every time.
                reuse = (
                    not force
                    and stage.name != "validation"
                    and cache_valid(root, cached, fingerprint)
                )
                print(
                    f"[{index}/{len(stages)}] {stage.name}: {'verified cache' if reuse else 'building'}",
                    flush=True,
                )
                log = directory / "logs" / f"{index:02d}-{stage.name}.log"
                if not reuse:
                    execute_stage(root, stage, log, environment)
                    cached = {"fingerprint": fingerprint, "outputs": output_records(root, stage)}
                    cache[stage.name] = cached
                    atomic_json(cache_path, cache)
                upstream[stage.name] = hashlib.sha256(
                    json.dumps(cached["outputs"], sort_keys=True).encode()
                ).hexdigest()
                manifest["stages"].append(
                    {
                        "name": stage.name,
                        "status": "cached" if reuse else "passed",
                        "seconds": round(time.monotonic() - step_start, 3),
                        "log": None if reuse else log.relative_to(root).as_posix(),
                        **cached,
                    }
                )
                atomic_json(manifest_path, manifest)
            validation = json.loads(
                (root / "data/processed/validation/validation.json").read_text()
            )
            if collect_build_inputs(root) != inputs:
                raise RuntimeError(
                    "Input, code, configuration or Python dependencies changed during the build. "
                    "No new serving bundle was activated. Finish edits and rerun the pipeline."
                )
            active = publish_bundle(root, run_id, validation, not skip_snapshot)
            manifest.update(
                status="passed",
                completed_at=utc_now(),
                elapsed_seconds=round(time.monotonic() - started, 3),
                active=active,
            )
            atomic_json(manifest_path, manifest)
            atomic_json(
                root / "data/runs/latest.json",
                {
                    "run_id": run_id,
                    "manifest": manifest_path.relative_to(root).as_posix(),
                    "completed_at": manifest["completed_at"],
                },
            )
            print(
                f"Pipeline complete: {run_id}\nStart the application: docker compose up --build -d\n"
                "Open http://localhost:8000",
                flush=True,
            )
            return manifest
        except BaseException as exc:
            manifest.update(
                status="failed",
                completed_at=utc_now(),
                elapsed_seconds=round(time.monotonic() - started, 3),
                failure={"type": type(exc).__name__, "message": str(exc)},
            )
            atomic_json(manifest_path, manifest)
            raise


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--download", action="store_true", help="Download missing official source files"
    )
    parser.add_argument(
        "--force", action="store_true", help="Rebuild even when input/output hashes match"
    )
    parser.add_argument(
        "--skip-snapshot", action="store_true", help="Build API artifacts without static snapshot"
    )
    parser.add_argument(
        "--include-legacy", action="store_true", help="Also rebuild historical Phase 1A audit"
    )
    parser.add_argument(
        "--run-id", help="Unique build lineage ID; does not change the scientific model version"
    )
    parser.add_argument(
        "--plan", action="store_true", help="Print stage order without downloading or writing"
    )
    args = parser.parse_args()
    if args.plan:
        names = [
            *(s.name for s in LEGACY_STAGES if args.include_legacy),
            *(s.name for s in STAGES if not (s.name == "snapshot" and args.skip_snapshot)),
        ]
        print("prepare -> " + " -> ".join(names) + " -> publish_verified_bundle")
        return 0
    try:
        run_pipeline(
            download=args.download,
            force=args.force,
            skip_snapshot=args.skip_snapshot,
            include_legacy=args.include_legacy,
            run_id=args.run_id,
        )
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"GeoMine pipeline stopped: {exc}", file=sys.stderr)
        return 1
    return 0
