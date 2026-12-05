"""Optional sampled raster-mask coverage; never infer confidence from a score."""

import hashlib
import json
from pathlib import Path

from geomine_iocg_prospectivity.runtime import ARTIFACT_ROOT as ROOT

COVERAGE_DIR = ROOT / "data/processed/phase-b3"
COVERAGE_PATH = COVERAGE_DIR / "phase4_sampled_coverage.json"
COVERAGE_MANIFEST = COVERAGE_DIR / "phase4_coverage_manifest.json"
B3_MANIFEST = ROOT / "docs/phases/p1/phase-b3/results/manifest.json"
B3_CONFIG = ROOT / "docs/phases/p1/phase-b3/feature_config_v1.json"


def sha256(path):
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def load_optional_coverage():
    """Reject stale or malformed coverage, returning explicit unavailability."""
    if not (COVERAGE_PATH.is_file() and COVERAGE_MANIFEST.is_file()):
        return None
    try:
        manifest = json.loads(COVERAGE_MANIFEST.read_text())
        b3 = json.loads(B3_MANIFEST.read_text())
        expected_cells = b3["outputs"]["data/processed/phase-b3/phase_b3_cells.parquet"]["sha256"]
        if manifest["serving_sha256"] != expected_cells or manifest["coverage_sha256"] != sha256(
            COVERAGE_PATH
        ):
            return None
        sources = manifest["input_raster_sha256"]
        if sha256(B3_CONFIG) != b3["config_sha256"]:
            return None
        config = json.loads(B3_CONFIG.read_text())
        expected_sources = {
            f"data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data/{f['layer']}.tif"
            for f in config["features"]
        }
        if set(sources) != expected_sources or any(
            b3["input_hashes"].get(k) != v for k, v in sources.items()
        ):
            return None
        data = json.loads(COVERAGE_PATH.read_text())
        criteria = data["criteria"]
        rows = data["rows"]
        if (
            criteria != [f["column"] for f in config["features"]]
            or len(criteria) != 8
            or len(set(criteria)) != 8
            or len(rows) != b3["cells"]
        ):
            return None
        if any(
            len(r) != len(criteria)
            or any(
                not isinstance(v, (int, float)) or isinstance(v, bool) or not 0 <= v <= 1 for v in r
            )
            for r in rows.values()
        ):
            return None
        threshold = manifest["thin_threshold_fraction"]
        if threshold != 0.8 or manifest["samples_per_axis"] != 10:
            return None
        return data, manifest
    except (OSError, ValueError, KeyError, TypeError):
        return None


def describe_coverage(artifact, cell_id):
    if artifact is None or cell_id not in artifact[0]["rows"]:
        return {
            "status": "unknown",
            "thin_coverage": None,
            "reason": "Sampled raster validity coverage has not been generated or verified.",
        }
    data, meta = artifact
    threshold = meta["thin_threshold_fraction"]
    vals = data["rows"][cell_id]
    records = [
        {"criterion": name, "valid_percent": value * 100, "thin": value < threshold}
        for name, value in zip(data["criteria"], vals)
    ]
    thin = [r["criterion"] for r in records if r["thin"]]
    return {
        "status": "measured",
        "thin_coverage": bool(thin),
        "thin_layers": thin,
        "fractions": records,
        "thin_threshold_percent": threshold * 100,
        "samples_per_axis": meta["samples_per_axis"],
        "method": "Estimated fraction of valid raster pixels at regular subcell sample centres; not a geological confidence probability.",
    }
