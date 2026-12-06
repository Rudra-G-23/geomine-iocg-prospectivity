#!/usr/bin/env python3
"""Check the real same-origin HTTP application; no browser or provider key needed."""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin
from urllib.request import Request, urlopen


def check_app(base_url: str) -> dict:
    base = base_url.rstrip("/") + "/"
    results = []

    def read(path: str):
        with urlopen(urljoin(base, path.lstrip("/")), timeout=30) as response:
            body = response.read()
            results.append({"path": path, "status": response.status, "bytes": len(body)})
            return body

    html = read("/")
    if b'id="root"' not in html:
        raise ValueError("Root did not serve the built GeoMine frontend")
    asset = re.search(rb'src="([^\"]+\.js)"', html)
    if asset is None:
        raise ValueError("No compiled frontend entry script in the served HTML")
    read(asset.group(1).decode())
    health = json.loads(read("api/health"))
    metadata = json.loads(read("api/meta"))
    if health.get("status") != "ok" or health.get("dataset_status") != "validated":
        raise ValueError("API has not validated its serving data")
    if health["selected_model_version"] != metadata["selected_model"]["version"]:
        raise ValueError("Health and metadata refer to different scientific versions")
    if health.get("bundle_sha256") != metadata.get("build", {}).get("bundle_sha256"):
        raise ValueError("Health and metadata refer to different artifact builds")
    for path in (
        "healthz",
        "api/cell?lat=-20.70&lon=140.50",
        "api/explain?lat=-19.65&lon=134.19",
        "api/targets?n=5&min_km_from_known=10",
        "api/layers/score/grid",
        "api/layers/known-deposits",
        "api/analyst/coverage?lat=-20.70&lon=140.50",
        "api/docs",
    ):
        read(path)
    request = Request(
        urljoin(base, "api/ask"),
        data=json.dumps(
            {
                "question": "What is the IOCG score near Cloncurry (-20.70, 140.50), and why?",
                "scenario": "explain",
                "context": {"lat": -20.70, "lon": 140.50},
                "provider": "deterministic",
            }
        ).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urlopen(request, timeout=30) as response:
        answer = json.load(response)
        if not answer["grounding"]["passed"] or not answer["tool_calls"]:
            raise ValueError("Analyst did not return grounded API evidence")
        if answer["provider"] != "deterministic":
            raise ValueError("Explicit deterministic request unexpectedly invoked a provider")
        results.append({"path": "api/ask", "status": response.status, "grounded": True})
    return {
        "status": "passed",
        "checked_at": datetime.now(timezone.utc).isoformat(),
        "mode": "actual same-origin HTTP; does not establish browser or container execution",
        "health": health,
        "checks": results,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    report = check_app(args.base_url)
    output = json.dumps(report, indent=2) + "\n"
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(output, encoding="utf-8")
    print(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
