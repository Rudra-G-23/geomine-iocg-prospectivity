"""Check real serving artifacts, API routes and deterministic analyst acceptance."""

from __future__ import annotations

import argparse
import json

from fastapi.testclient import TestClient

from geomine_iocg_prospectivity.analyst.evaluation import evaluate
from geomine_iocg_prospectivity.analyst_app import app
from geomine_iocg_prospectivity.paths import ROOT
from geomine_iocg_prospectivity.pipeline.provenance import atomic_json, utc_now
from geomine_iocg_prospectivity.runtime import ARTIFACT_ROOT, verify_bundle
from geomine_iocg_prospectivity.serving_contract import (
    load_deposit_distances,
    load_known_deposits,
    load_serving_cells,
)


def validate() -> dict:
    cells = load_serving_cells()
    distances = load_deposit_distances(cells=cells)
    deposits = load_known_deposits()
    endpoints = [
        "/health",
        "/meta",
        "/cell?lat=-20.70&lon=140.50",
        "/explain?lat=-19.65&lon=134.19",
        "/targets?n=5&min_km_from_known=10",
        "/layers/score/grid",
        "/layers/source/grid",
        "/layers/energy/grid",
        "/layers/pathway/grid",
        "/layers/deposition/grid",
        "/layers/known-deposits",
        "/analyst/status",
        "/analyst/capabilities",
    ]
    results = {}
    with TestClient(app) as client:
        for route in endpoints:
            response = client.get(route)
            response.raise_for_status()
            results[route] = response.status_code
        evaluation = evaluate(
            client, provider="deterministic", output_dir=ROOT / "data/processed/validation/analyst"
        )
    if evaluation.get("fail", 0):
        raise ValueError(f"Analyst acceptance failures: {evaluation['fail']}")
    result = {
        "status": "VERIFIED_LOCAL",
        "verified_at": utc_now(),
        "cells": cells.height,
        "distance_rows": distances.height,
        "known_deposit_records": deposits.height,
        "api_checks": results,
        "analyst": evaluation,
        "provider_scope": "Deterministic API-grounded answers; live provider behavior is separate.",
    }
    atomic_json(ROOT / "data/processed/validation/validation.json", result)
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--bundle-only", action="store_true", help="Validate copied bundle without writing outputs"
    )
    args = parser.parse_args()
    if args.bundle_only:
        manifest = verify_bundle(ARTIFACT_ROOT)
        cells = load_serving_cells()
        load_deposit_distances(cells=cells)
        deposits = load_known_deposits()
        with TestClient(app) as client:
            for route in (
                "/health",
                "/meta",
                "/explain?lat=-20.70&lon=140.50",
                "/analyst/coverage/example",
            ):
                client.get(route).raise_for_status()
        result = {
            "run_id": manifest["run_id"],
            "status": "VERIFIED_LOCAL",
            "cells": cells.height,
            "known_deposits": deposits.height,
            "checks": "bundle hashes, serving table, distances, deposits and API consumers",
        }
    else:
        result = validate()
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
