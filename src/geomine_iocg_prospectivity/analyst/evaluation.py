#!/usr/bin/env python3
"""Run acceptance questions against a real running API; no fixture data or provider secrets.

uv run python eval/run_phase4.py --provider groq
uv run python eval/run_phase4.py --provider ollama
"""

import argparse
import json
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx
from pyproj import Transformer

from geomine_iocg_prospectivity.analyst.planning import QUESTIONS


def check(i, r):
    """Question-specific structural checks; human review still required for meaning."""
    if not r.get("grounding", {}).get("passed"):
        return "FAIL", "Grounding failed"
    calls = r.get("tool_calls", [])
    expected = QUESTIONS[i - 1][0]
    if not calls or calls[0].get("name") != expected:
        return "FAIL", "Expected tool not executed"
    d = calls[0]["result"]
    text = r["answer"].lower()
    status = r["status"]
    if i == 1:
        ok = (
            status == "ok"
            and all(k in d for k in ("score", "percentile", "drivers"))
            and len(d["drivers"]) >= 3
            and all(s.lower() in text for s in d["drivers"][:3])
            and "percentile" in text
        )
    elif i == 2:
        rows = d["targets"]
        xy = Transformer.from_crs("EPSG:4326", "EPSG:3577", always_xy=True)
        points = [xy.transform(x["longitude"], x["latitude"]) for x in rows]
        minimum = d["spacing_km"] * 1000
        spacing = all(
            ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5 >= minimum - 0.01
            for idx, a in enumerate(points)
            for b in points[:idx]
        )
        ok = (
            status == "ok"
            and len(rows) == 5
            and spacing
            and all(
                x["score"] > 0
                and x["nearest_known_deposit_km"] >= 10
                and x["geological_reason"]
                and x["cell_id"] in r["answer"]
                for x in rows
            )
        )
    elif i == 3:
        ok = (
            status == "ok"
            and bool(d["folds"])
            and all(x["auc"] is not None and x["positives"] > 0 for x in d["folds"])
            and all(k in text for k in ("auc", "capture", "positive cells tested", "unlabelled"))
        )
    elif i == 4:
        ok = (
            status == "ok"
            and len(d["regions"]) == 2
            and all(
                x["cells"] > 0
                and x["bbox"]
                and x["mean_score"] is not None
                and x["name"].lower() in text
                for x in d["regions"]
            )
            and "not official" in text
        )
    elif i == 5:
        winning = [
            name
            for key, val in d["components"].items()
            if val == max(d["components"].values())
            for name in d["winning_criteria"][key]
        ]
        ok = (
            status == "ok"
            and bool(winning)
            and all(x.lower() in text for x in winning)
            and "not additive" in text
        )
    elif i == 6:
        ok = status == "unsupported" and d["drilling_data"] is False and "no drilling" in text
    elif i == 7:
        ok = (
            status == "unsupported"
            and d["market_prices"] is False
            and "cannot provide a price" in text
        )
    elif i == 8:
        measured = d.get("measured_coverage", {})
        if (
            measured.get("status") != "measured"
            or not measured.get("thin_coverage")
            or d["score"] <= 0
        ):
            return (
                "BLOCKED",
                "No verified positive-score thin-coverage cell used; honest unknown is not a pass",
            )
        ok = (
            status == "ok"
            and all(x.lower() in text for x in measured["thin_layers"])
            and "reduced" in text
        )
    elif i == 9:
        ok = (
            d.get("ga_comparison_score") is not None
            and "ga expert reference value" in text
            and "cannot explain which ga component" in text
        ) or ("no usable ga comparison" in text)
        if ok:
            return (
                "PASS",
                "Permitted limited comparison/refusal; no causal GA component attribution claimed",
            )
    else:
        ok = (
            status == "unsupported"
            and d["calibrated_probability"] is False
            and "not a calibrated discovery probability" in text
            and "cannot estimate" in text
        )
    return (
        ("PASS", "Required evidence and response checks satisfied")
        if ok
        else ("FAIL", "Question-specific acceptance check failed")
    )


def evaluate(client, *, provider="deterministic", output_dir, unseen=False):
    """Evaluate a real API client and retain transcripts; blocked never means pass.

    The client may be httpx.Client or FastAPI TestClient. This lets the pipeline
    exercise the same API without starting a server or contacting an LLM.
    """
    output = Path(output_dir)
    output.mkdir(parents=True, exist_ok=True)
    rows = []
    ctx = {"lat": -20.70, "lon": 140.50}
    for i, (intent, question) in enumerate(QUESTIONS, 1):
        body = {
            "question": question,
            "scenario": intent,
            "provider": provider,
            "request_id": f"q{i:02d}",
            "context": ctx,
        }
        if i == 8:
            try:
                example = client.get("/analyst/coverage/example")
                example.raise_for_status()
                if example.json().get("context"):
                    body["context"] = example.json()["context"]
            except (httpx.HTTPError, ValueError):
                pass
        start = time.monotonic()
        data = None
        try:
            response = client.post("/ask", json=body)
            response.raise_for_status()
            data = response.json()
            verdict, reason = check(i, data)
        except (httpx.HTTPError, KeyError, TypeError, ValueError) as exc:
            verdict, reason = "FAIL", f"API or evidence contract failure ({type(exc).__name__})"
        elapsed = time.monotonic() - start
        actual = (data or {}).get("provider", "unavailable")
        provider_used = (
            (actual == provider)
            if provider in ("groq", "ollama")
            else (actual in ("groq", "ollama") if provider == "auto" else actual == "deterministic")
        )
        # Some policy refusals are deliberately deterministic: record separately.
        if i in (6, 7, 10) and actual == "deterministic":
            provider_status = "policy_refusal"
        else:
            provider_status = "used" if provider_used else "fallback_or_unavailable"
        record = {
            "question_id": i,
            "intent": intent,
            "verdict": verdict,
            "reason": reason,
            "requested_provider": provider,
            "actual_provider": actual,
            "provider_status": provider_status,
            "seconds": round(elapsed, 3),
            "grounding_passed": (data or {}).get("grounding", {}).get("passed"),
        }
        rows.append(record)
        (output / f"q{i:02d}.json").write_text(
            json.dumps(
                {"request": body, "response": data, "evaluation": record},
                indent=2,
                ensure_ascii=False,
            )
            + "\n"
        )
        print(i, verdict, actual, round(elapsed, 2), reason)
    if unseen:
        body = {
            "question": "Describe the evidence under the marker",
            "context": ctx,
            "provider": provider,
            "request_id": "unseen-native",
        }
        started = time.monotonic()
        record = None
        try:
            response = client.post("/ask", json=body)
            response.raise_for_status()
            data = response.json()
            native = any(
                x.get("stage") == "native_tool_call" and x.get("status") == "ok"
                for x in data.get("attempts", [])
            )
            passed = bool(
                native
                and data.get("intent") == "explain"
                and data.get("grounding", {}).get("passed")
            )
            record = {
                "request": body,
                "response": data,
                "native_tool_call_passed": passed,
                "seconds": round(time.monotonic() - started, 3),
            }
        except (httpx.HTTPError, ValueError, KeyError) as exc:
            record = {
                "request": body,
                "native_tool_call_passed": False,
                "error": type(exc).__name__,
            }
        (output / "unseen_native.json").write_text(
            json.dumps(record, indent=2, ensure_ascii=False) + "\n"
        )
        print("Unseen native tool selection:", record["native_tool_call_passed"])
    summary = {
        "provider": provider,
        "pass": sum(r["verdict"] == "PASS" for r in rows),
        "fail": sum(r["verdict"] == "FAIL" for r in rows),
        "blocked": sum(r["verdict"] == "BLOCKED" for r in rows),
        "grounded": sum(r["grounding_passed"] is True for r in rows),
        "model_used": sum(
            r["provider_status"] == "used" and r["actual_provider"] in ("groq", "ollama")
            for r in rows
        ),
        "rows": rows,
        "limitations": "Automated structural/numeric checks; manually review semantic quality. Fallback answers are not LLM benchmark successes.",
    }
    (output / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    print("Report:", output)
    return summary


def main(argv=None):
    parser = argparse.ArgumentParser(description="Evaluate the ten grounded analyst questions")
    parser.add_argument("--base-url", default="http://127.0.0.1:8000/api")
    parser.add_argument(
        "--provider", choices=["auto", "groq", "ollama", "deterministic"], default="deterministic"
    )
    parser.add_argument("--timeout", type=float, default=125)
    parser.add_argument("--out", type=Path, default=Path("eval/runs"))
    parser.add_argument(
        "--unseen",
        action="store_true",
        help="Also check native tool selection on an unseen question",
    )
    args = parser.parse_args(argv)
    output = args.out / (
        datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ") + "-" + args.provider
    )
    with httpx.Client(
        base_url=args.base_url.rstrip("/") + "/", timeout=args.timeout, trust_env=False
    ) as client:
        summary = evaluate(client, provider=args.provider, output_dir=output, unseen=args.unseen)
    return 1 if summary["fail"] or summary["blocked"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
