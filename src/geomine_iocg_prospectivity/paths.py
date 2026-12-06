"""Resolve a checkout independently of the package's installation directory."""

from __future__ import annotations

import os
from pathlib import Path


def project_root() -> Path:
    """Use an explicit root, a checkout parent, or the caller's checkout.

    Wheels live in site-packages, so ``__file__.parents[2]`` is not a repository
    location. Docker and the bootstrap pass GEOMINE_ROOT explicitly.
    """
    configured = os.environ.get("GEOMINE_ROOT")
    if configured:
        root = Path(configured).expanduser().resolve()
        if not root.is_dir():
            raise ValueError(f"GEOMINE_ROOT is not a directory: {root}")
        return root
    for candidate in (*Path(__file__).resolve().parents, Path.cwd(), *Path.cwd().parents):
        if (candidate / "pyproject.toml").is_file() and (candidate / "data").is_dir():
            return candidate
    raise RuntimeError("Run from a GeoMine checkout or set GEOMINE_ROOT to its absolute path.")


ROOT = project_root()
