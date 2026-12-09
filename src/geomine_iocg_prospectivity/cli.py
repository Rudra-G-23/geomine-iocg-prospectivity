"""Small user-facing command line; scientific work lives in pipeline modules."""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone

from .paths import ROOT


def doctor() -> int:
    """Report actionable prerequisites without printing environment secrets."""
    archive = ROOT / "data/raw/130587_00_1.zip"
    if not archive.is_file():
        archive = ROOT / "data/raw/zip/130587_00_1.zip"
    workbook = ROOT / "data/raw/149917_01_1.xlsx"
    print(f"Python: {sys.version.split()[0]}")
    print(f"Repository: {ROOT}")
    print(f"Free disk: {shutil.disk_usage(ROOT).free / 1024**3:.1f} GiB")
    print(
        f"Raw archive: {'present' if archive.is_file() else 'missing; pipeline --download can obtain it'}"
    )
    print(
        f"Deposit workbook: {'present' if workbook.is_file() else 'missing; pipeline --download can obtain it'}"
    )
    print(
        f"Frontend build: {'present' if (ROOT / 'frontend/dist/index.html').is_file() else 'not built; Docker builds it'}"
    )
    print(
        f"Active model pointer: {'present' if (ROOT / 'models/active.json').is_file() else 'none; run pipeline'}"
    )
    compose = shutil.which("docker")
    if compose:
        result = subprocess.run([compose, "compose", "version"], capture_output=True, text=True)
        print(
            result.stdout.strip() if result.returncode == 0 else "Docker Compose plugin unavailable"
        )
    else:
        print("Docker: not found; install Docker with Compose for container operation")
    print("Provider credentials are never printed by doctor.")
    return 0


def models(argv: list[str]) -> int:
    from .registry import digest, verify_bundle

    parser = argparse.ArgumentParser(prog="geomine models")
    sub = parser.add_subparsers(dest="action", required=True)
    sub.add_parser("list", help="List preserved serving builds")
    activate = sub.add_parser("activate", help="Verify a build and select it for the next restart")
    activate.add_argument("run_id")
    args = parser.parse_args(argv)
    registry = ROOT / "models/runs"
    pointer = ROOT / "models/active.json"
    if args.action == "list":
        try:
            active = json.loads(pointer.read_text()) if pointer.is_file() else {}
            if not isinstance(active, dict):
                raise ValueError("Invalid active pointer")
        except (OSError, ValueError):
            active = {}
            print("Current active pointer is unreadable; select a verified build to recover.")
        found = sorted(registry.glob("*/bundle.json")) if registry.is_dir() else []
        if not found:
            print("No published builds. Run python geomine.py pipeline.")
        for path in found:
            try:
                record = json.loads(path.read_text())
            except (OSError, ValueError):
                print(f"{path.parent.name}  unreadable bundle manifest")
                continue
            mark = "active" if record["run_id"] == active.get("run_id") else "available"
            print(f"{record['run_id']}  {record['model_version']}  {mark}")
        return 0
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,100}", args.run_id):
        parser.error("run_id must be a single safe directory name")
    bundle = registry / args.run_id
    record = verify_bundle(bundle)
    if record.get("run_id") != args.run_id:
        raise ValueError("Requested run ID disagrees with the bundle manifest")
    # Validate the selected bundle in a fresh interpreter so imported paths cannot
    # accidentally refer to the currently active build.
    env = dict(os.environ, GEOMINE_ROOT=str(ROOT), GEOMINE_ARTIFACT_ROOT=str(bundle))
    subprocess.run(
        [
            sys.executable,
            "-c",
            "from fastapi.testclient import TestClient; "
            "from geomine_iocg_prospectivity.analyst_app import app; "
            "client=TestClient(app); client.__enter__(); "
            "assert client.get('/health').status_code == 200; client.__exit__(None,None,None)",
        ],
        cwd=ROOT,
        env=env,
        check=True,
    )
    selected = {
        "schema_version": "geomine-active-model-v1",
        "run_id": record["run_id"],
        "model_version": record["model_version"],
        "artifact_root": bundle.relative_to(ROOT).as_posix(),
        "bundle_sha256": digest(bundle / "bundle.json"),
        "activated_at": datetime.now(timezone.utc).isoformat(),
    }
    temporary = pointer.with_suffix(".tmp")
    temporary.write_text(json.dumps(selected, indent=2) + "\n", encoding="utf-8")
    temporary.replace(pointer)
    print(f"Selected {args.run_id}. Restart the application to load it.")
    return 0


def serve(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(prog="geomine serve")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args(argv)
    command = [
        sys.executable,
        "-m",
        "uvicorn",
        "geomine_iocg_prospectivity.web_app:app",
        "--host",
        args.host,
        "--port",
        str(args.port),
    ]
    if (ROOT / ".env").is_file():
        command += ["--env-file", str(ROOT / ".env")]
    return subprocess.call(command, cwd=ROOT)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="geomine", description="GeoMine data, model and app lifecycle"
    )
    parser.add_argument("command", choices=["pipeline", "doctor", "serve", "evaluate", "models"])
    args, remaining = parser.parse_known_args(argv)
    os.environ.setdefault("GEOMINE_ROOT", str(ROOT))
    for key in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "POLARS_MAX_THREADS"):
        os.environ.setdefault(key, "2")
    try:
        if args.command == "pipeline":
            if "--download" in remaining:
                installer = ROOT / "scripts" / "install-git-hooks.sh"
                try:
                    hook_status = subprocess.call([str(installer)], cwd=ROOT)
                except OSError as exc:
                    hook_status = 1
                    print(f"Could not start Git hook installer: {exc}", file=sys.stderr)
                if hook_status:
                    print(
                        "Git hooks were not enabled; continuing with the pipeline.",
                        file=sys.stderr,
                    )
            return subprocess.call(
                [sys.executable, "-m", "geomine_iocg_prospectivity.pipeline", *remaining], cwd=ROOT
            )
        if args.command == "doctor":
            if remaining:
                parser.error("doctor takes no arguments")
            return doctor()
        if args.command == "serve":
            return serve(remaining)
        if args.command == "evaluate":
            from .analyst.evaluation import main as evaluate_main

            return evaluate_main(remaining)
        return models(remaining)
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as exc:
        print(f"GeoMine: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
