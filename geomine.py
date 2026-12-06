#!/usr/bin/env python3
"""Portable entry point: provision a project environment, then run GeoMine.

The launcher uses only the standard library and works with Python 3.10+.
uv installs the locked Python 3.13 project environment when necessary. No
system-wide packages or Docker installations are performed by this script.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
UV_VERSION = "0.13.9"


def uv_command() -> list[str]:
    found = shutil.which("uv")
    if found:
        return [found]
    tool_env = ROOT / ".tools" / "uv"
    executable = tool_env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if not executable.is_file():
        print("Preparing the local uv installer in .tools/uv …", flush=True)
        subprocess.run([sys.executable, "-m", "venv", str(tool_env)], check=True)
    check = subprocess.run(
        [str(executable), "-m", "uv", "--version"], capture_output=True, check=False
    )
    if check.returncode:
        subprocess.run([str(executable), "-m", "pip", "install", f"uv=={UV_VERSION}"], check=True)
    return [str(executable), "-m", "uv"]


def main() -> int:
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print(
            "GeoMine — one repository, one pipeline, one application\n\n"
            "  python geomine.py pipeline [--download]   Build all data and model artifacts\n"
            "  python geomine.py doctor                  Check installation and inputs\n"
            "  python geomine.py serve                   Serve the built UI and API locally\n"
            "  python geomine.py evaluate [options]      Run analyst acceptance checks\n"
            "  python geomine.py models list             List preserved serving builds\n"
            "  python geomine.py models activate RUN_ID  Select a verified serving build\n\n"
            "Start containers: docker compose up --build -d\n"
            "Stop containers:  docker compose down\n"
            "Setup guide: .agents/prompts/setup/00-complete-setup.md"
        )
        return 0
    env = os.environ.copy()
    env["GEOMINE_ROOT"] = str(ROOT)
    env.setdefault("UV_LINK_MODE", "copy")
    for variable in (
        "OMP_NUM_THREADS",
        "OPENBLAS_NUM_THREADS",
        "MKL_NUM_THREADS",
        "POLARS_MAX_THREADS",
    ):
        env.setdefault(variable, "2")
    try:
        command = uv_command()
        # Never change the lockfile during a user run. Missing dependencies are
        # installed into the checkout; scientific jobs run in this exact environment.
        subprocess.run(command + ["sync", "--frozen"], cwd=ROOT, env=env, check=True)
        return subprocess.call(
            command + ["run", "--no-sync", "python", "-m", "geomine_iocg_prospectivity.cli", *args],
            cwd=ROOT,
            env=env,
        )
    except (OSError, subprocess.CalledProcessError) as exc:
        print(f"GeoMine setup failed: {exc}", file=sys.stderr)
        print(
            "Check network access and Python/venv support, then rerun the same command.",
            file=sys.stderr,
        )
        return 1
    except KeyboardInterrupt:
        print(
            "Interrupted. Raw sources and previous successful builds are preserved.",
            file=sys.stderr,
        )
        return 130


if __name__ == "__main__":
    raise SystemExit(main())
