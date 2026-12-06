"""Same FastAPI application. Domain aggregation occurs in the API, never in the LLM."""

import asyncio
import statistics
from dataclasses import replace

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from .coverage import describe_coverage, load_optional_coverage
from .orchestrator import answer_question
from .providers import Settings
from .schemas import AskRequest, AskResponse

router = APIRouter(tags=["Analyst"])
# Constrain simultaneous inference on an 8 GB CPU laptop. HTTP read routes remain available.
_inference_lock = asyncio.Lock()


class StatusResponse(BaseModel):
    groq_configured: bool
    groq_model: str
    ollama_reachable: bool
    ollama_model_installed: bool
    ollama_model: str
    configured_provider: str
    setup_commands: list[str]
    live_backend: bool = True
    ollama_models: list[str] = Field(default_factory=list)


@router.get("/analyst/status", response_model=StatusResponse)
async def analyst_status():
    s = Settings.from_env()
    reachable = installed = False
    models = []
    try:
        async with httpx.AsyncClient(timeout=2, trust_env=False) as client:
            r = await client.get(s.ollama_url + "/api/tags")
            r.raise_for_status()
            reachable = True
            models = sorted(
                {
                    name
                    for m in r.json()["models"]
                    if isinstance(m, dict)
                    and isinstance(name := m.get("name", m.get("model")), str)
                    and 0 < len(name) <= 200
                }
            )
            installed = s.ollama_model in models
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        pass
    return StatusResponse(
        groq_configured=bool(s.groq_key),
        groq_model=s.groq_model,
        ollama_reachable=reachable,
        ollama_model_installed=installed,
        ollama_model=s.ollama_model,
        configured_provider=s.provider,
        ollama_models=models,
        setup_commands=["ollama serve", "ollama pull qwen3:1.7b"],
    )


@router.get("/analyst/capabilities")
def capabilities():
    return {
        "drilling_data": False,
        "assay_data": False,
        "land_tenure_data": False,
        "market_prices": False,
        "calibrated_probability": False,
        "tonnage_prediction": False,
        "score_meaning": "Relative geological evidence ranking",
        "ga_scale": "GA native reference units, separate scale",
        "supported_questions": [
            "cell explanation",
            "greenfield targets",
            "spatial validation",
            "regional summaries",
            "strongest criteria",
            "coverage",
            "GA reference comparison",
        ],
    }


# Explicit analyst-defined comparison boxes, not official regional boundaries.
# The east-of-Tennant box starts at the accepted Tennant Creek longitude; Mount Isa
# uses an approximate town-centred analysis box. These are fixed before seeing scores.
REGIONS = [
    ("East of Tennant Creek", (134.19, -20.15, 135.19, -19.15)),
    ("Around Mount Isa", (138.99, -21.23, 139.99, -20.23)),
]


@router.get("/analyst/regions")
def regions(request: Request):
    result = []
    for name, (west, south, east, north) in REGIONS:
        rows = [
            r
            for r in request.app.state.rows
            if west <= r["longitude"] <= east and south <= r["latitude"] <= north
        ]
        scores = [r["improved_baseline_score"] for r in rows]
        result.append(
            {
                "name": name,
                "bbox": [west, south, east, north],
                "cells": len(rows),
                "mean_score": statistics.fmean(scores) if scores else None,
                "median_score": statistics.median(scores) if scores else None,
                "nonzero_percent": sum(v > 0 for v in scores) * 100 / len(scores)
                if scores
                else None,
                "mean_components": {
                    k: statistics.fmean(r["component_" + k] for r in rows)
                    for k in ("source", "energy", "pathway", "deposition")
                }
                if scores
                else {},
                "model_version": rows[0]["model_version"] if rows else None,
            }
        )
    return {
        "regions": result,
        "definition": "Analyst-defined fixed bounding boxes, WGS84 west,south,east,north; inclusive cell-centre membership. Not official geological boundaries.",
    }


def coverage_artifact(request):
    if not hasattr(request.app.state, "phase4_coverage"):
        request.app.state.phase4_coverage = load_optional_coverage()
    data = request.app.state.phase4_coverage
    if data is not None and set(data[0]["rows"]) != set(request.app.state.by_id):
        request.app.state.phase4_coverage = None
        return None
    return data


@router.get("/analyst/coverage")
async def coverage(request: Request, lat: float, lon: float):
    # Reuse canonical lookup through HTTP, including its validation and cell identity.
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=request.app), base_url="http://geomine.internal"
    ) as client:
        res = await client.get("/cell", params={"lat": lat, "lon": lon})
    if res.status_code != 200:
        raise HTTPException(res.status_code, "Cell lookup failed")
    data = await asyncio.to_thread(coverage_artifact, request)
    return describe_coverage(data, res.json()["cell_id"])


@router.get("/analyst/coverage/example")
async def thin_coverage_example(request: Request):
    artifact = await asyncio.to_thread(coverage_artifact, request)
    if artifact is None:
        return {
            "status": "unknown",
            "context": None,
            "reason": "No verified sampled coverage artifact",
        }
    data, meta = artifact
    threshold = meta["thin_threshold_fraction"]
    candidates = [
        r
        for r in request.app.state.rows
        if min(data["rows"][r["cell_id"]]) < threshold and r["improved_baseline_score"] > 0
    ]
    if not candidates:
        return {
            "status": "no_positive_thin_cell",
            "context": None,
            "reason": "No nonzero-score cell meets the documented thin rule",
        }
    best = max(candidates, key=lambda r: r["improved_baseline_score"])
    return {
        "status": "available",
        "context": {
            "lat": best["latitude"],
            "lon": best["longitude"],
            "cell_id": best["cell_id"],
            "model_version": best["model_version"],
        },
        "score": best["improved_baseline_score"],
        "coverage": describe_coverage(artifact, best["cell_id"]),
    }


def request_settings(request: Request, body: AskRequest) -> Settings:
    """Only per-request overrides; never change environment, disk or shared settings."""
    settings = Settings.from_env()
    provider = body.provider or settings.provider
    key = request.headers.get("x-geomine-groq-key", "").strip()
    model = request.headers.get("x-geomine-ollama-model", "").strip()
    if provider in ("auto", "groq") and key:
        if len(key) > 256 or not key.isascii() or any(c.isspace() for c in key):
            raise HTTPException(400, "Invalid session key format")
        settings = replace(settings, groq_key=key)
    if provider in ("auto", "ollama") and model:
        if len(model) > 200 or not model.isascii() or any(c.isspace() for c in model):
            raise HTTPException(400, "Invalid local model name")
        settings = replace(settings, ollama_model=model)
    return settings


@router.post("/ask", response_model=AskResponse)
async def ask(request: Request, body: AskRequest):
    # Native local calls use the already-started app, not a self-referential network URL.
    # A concurrent request is rejected promptly rather than exhausting memory.
    if _inference_lock.locked():
        raise HTTPException(429, "Analyst is busy. Try again shortly; the map remains usable.")
    settings = request_settings(request, body)
    async with _inference_lock:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=request.app, raise_app_exceptions=False),
            base_url="http://geomine.internal",
        ) as client:
            return await answer_question(body, client, settings=settings)
