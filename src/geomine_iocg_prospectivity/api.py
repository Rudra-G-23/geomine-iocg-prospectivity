"""Read-only API for the selected geological baseline."""

from __future__ import annotations

import csv
import json
import math
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request
from pydantic import BaseModel
from pyproj import Transformer

from geomine_iocg_prospectivity.explanation import explain_cell
from geomine_iocg_prospectivity.phase1a import cell_id, grid_index
from geomine_iocg_prospectivity.runtime import ARTIFACT_ROOT, digest, validate_runtime

ROOT = ARTIFACT_ROOT
DEFAULT_CELLS = ROOT / "data/processed/phase-b3/phase_b3_cells.parquet"
DEFAULT_DISTANCES = ROOT / "data/processed/phase-b3/phase_b3_deposit_distances.parquet"
METRICS = ROOT / "docs/phases/p1/phase-b3/results/metrics.csv"
GRID_M = 5000
TO_GRID = Transformer.from_crs("EPSG:4326", "EPSG:3577", always_xy=True)


class CellResponse(BaseModel):
    cell_id: str
    latitude: float
    longitude: float
    score: float
    percentile: float
    percentile_interpretation: str
    components: dict[str, float]
    model_version: str


class TargetResponse(CellResponse):
    rank: int
    nearest_known_deposit_km: float
    geological_reason: str


class HealthResponse(BaseModel):
    status: str
    dataset_status: str
    cells: int
    selected_model_version: str
    api_version: str
    run_id: str | None = None
    bundle_sha256: str | None = None
    artifact_source: str = "working_artifacts"


class FeatureDefinition(BaseModel):
    column: str
    layer: str
    parent: str


class SelectedModel(BaseModel):
    name: str
    version: str
    score_formula: str
    component_rule: str
    probability: bool


class SpatialMetric(BaseModel):
    fold: str
    model: str
    cells: int
    positives: int
    auc: float
    capture_5: float
    capture_10: float
    capture_20: float
    zero_scores: int
    cells_in_ties: int
    distinct_scores: int


class MetaResponse(BaseModel):
    study_area: str
    grid_resolution_m: int
    grid_crs: str
    display_crs: str
    cell_count: int
    data_sources: list[str]
    feature_definitions: list[FeatureDefinition]
    component_definitions: dict[str, list[str]]
    selected_model: SelectedModel
    evaluated_alternatives: list[str]
    comparison_only: str
    spatial_validation: list[SpatialMetric]
    limitations: list[str]
    ask_interface: str
    analyst_capabilities: dict[str, object] = {}
    build: dict[str, str | None] = {}
    source_revision: str | None = None
    generated_at: str | None = None
    coverage_status: str = "unknown"


class ExplanationResponse(BaseModel):
    cell_id: str
    latitude: float
    longitude: float
    x_m: float
    y_m: float
    score: float
    percentile: float
    percentile_is_informative: bool
    components: dict[str, float]
    criteria: dict[str, float | None]
    winning_criteria: dict[str, list[str]]
    drivers: list[str]
    favorable_evidence: list[str]
    limiting_evidence: list[str]
    zero_score_explanation: str | None
    coverage: dict[str, bool]
    missing_criteria: list[str]
    complete_coverage: bool
    thin_coverage: bool | None
    ga_comparison_score: float | None
    model_version: str
    formula: str
    limitations: str
    measured_coverage: dict[str, object] = {}


class PointGeometry(BaseModel):
    type: str = "Point"
    coordinates: tuple[float, float]


class GeoFeature(BaseModel):
    type: str = "Feature"
    geometry: PointGeometry
    properties: dict[str, str | float | bool]


class FeatureCollection(BaseModel):
    type: str = "FeatureCollection"
    features: list[GeoFeature]
    count: int


class GridLayerResponse(BaseModel):
    layer: str
    crs: str = "EPSG:3577"
    grid_origin_m: tuple[int, int] = (0, 0)
    grid_resolution_m: int = GRID_M
    cells: list[tuple[int, int, float]]
    count: int
    model_version: str


def _bbox(value: str | None) -> tuple[float, float, float, float] | None:
    if value is None:
        return None
    try:
        west, south, east, north = (float(x) for x in value.split(","))
    except ValueError as exc:
        raise HTTPException(422, "bbox must be west,south,east,north") from exc
    if not (-180 <= west < east <= 180 and -90 <= south < north <= 90):
        raise HTTPException(422, "Invalid bbox bounds")
    return west, south, east, north


def _filter_bbox(rows: list[dict], box: tuple[float, float, float, float] | None) -> list[dict]:
    if box is None:
        return rows
    west, south, east, north = box
    return [
        row
        for row in rows
        if west <= row["longitude"] <= east and south <= row["latitude"] <= north
    ]


def _cell_response(row: dict) -> dict:
    score = float(row["improved_baseline_score"])
    return {
        "cell_id": row["cell_id"],
        "latitude": row["latitude"],
        "longitude": row["longitude"],
        "score": score,
        "percentile": row["selected_percentile"],
        "percentile_interpretation": "zero-score tie; no positive ranking evidence"
        if score == 0
        else "average rank among all study cells",
        "components": {
            name: row[f"component_{name}"] for name in ("source", "energy", "pathway", "deposition")
        },
        "model_version": row["model_version"],
    }


def _lookup(request: Request, lat: float, lon: float) -> dict:
    if not (math.isfinite(lat) and math.isfinite(lon) and -90 <= lat <= 90 and -180 <= lon <= 180):
        raise HTTPException(422, "Invalid WGS84 coordinates")
    x, y = TO_GRID.transform(lon, lat)
    if not (math.isfinite(x) and math.isfinite(y)):
        raise HTTPException(422, "Coordinates cannot be transformed")
    row, col = grid_index(x, y, GRID_M)
    result = request.app.state.by_id.get(cell_id(row, col))
    if result is None:
        raise HTTPException(404, "Coordinate is outside the study footprint")
    return result


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.build = validate_runtime()
    # An app reused by TestClient or reloaded must not retain old coverage.
    if hasattr(app.state, "phase4_coverage"):
        del app.state.phase4_coverage
    path = Path(os.environ.get("GEOMINE_CELLS_PATH", DEFAULT_CELLS))
    if not path.is_file():
        raise RuntimeError(
            f"Missing serving cells: {path}. Build the validated artifacts first with "
            "python geomine.py pipeline, then start with docker compose up --build -d."
        )
    from geomine_iocg_prospectivity.serving_contract import (
        load_deposit_distances,
        load_known_deposits,
        load_serving_cells,
    )

    frame = load_serving_cells(path)
    app.state.rows = frame.to_dicts()
    app.state.by_id = {row["cell_id"]: row for row in app.state.rows}
    distance_path = Path(os.environ.get("GEOMINE_DISTANCES_PATH", DEFAULT_DISTANCES))
    if not distance_path.is_file():
        raise RuntimeError(
            f"Missing deposit distances: {distance_path}. Build the validated artifacts "
            "first with python geomine.py pipeline, then start with docker compose up --build -d."
        )
    distances = load_deposit_distances(distance_path, frame)
    app.state.distances = dict(
        zip(distances["cell_id"], distances["nearest_coordinate_valid_workbook_deposit_m"])
    )
    if len(app.state.distances) != len(app.state.rows):
        raise RuntimeError("Distance table does not match serving cells")
    app.state.known_deposits = load_known_deposits().to_dicts()
    from geomine_iocg_prospectivity.analyst.coverage import load_optional_coverage

    artifact = load_optional_coverage()
    app.state.phase4_coverage = (
        artifact
        if artifact is not None and set(artifact[0]["rows"]) == set(app.state.by_id)
        else None
    )
    yield


app = FastAPI(title="GeoMine IOCG prospectivity", version="phase-2-v1", lifespan=lifespan)


@app.get("/health", response_model=HealthResponse)
def health(request: Request):
    return {
        "status": "ok",
        "dataset_status": "validated",
        "cells": len(request.app.state.rows),
        "selected_model_version": "phase-b3-v1",
        "api_version": "phase-2-v1",
        **request.app.state.build,
    }


@app.get("/meta", response_model=MetaResponse)
def meta(request: Request):
    with METRICS.open(newline="") as stream:
        metrics = list(csv.DictReader(stream))
    config = json.loads((ROOT / "docs/phases/p1/phase-b3/feature_config_v1.json").read_text())
    return {
        "study_area": "Tennant Creek-Mount Isa IOCG study footprint",
        "grid_resolution_m": GRID_M,
        "grid_crs": "EPSG:3577",
        "display_crs": "EPSG:4326",
        "cell_count": len(request.app.state.rows),
        "data_sources": [
            "Geoscience Australia TISA IOCG normalized criterion rasters",
            "Australian mineral deposits workbook 149917_01_1.xlsx for post-score target distance",
        ],
        "feature_definitions": config["features"],
        "component_definitions": config["components"],
        "selected_model": {
            "name": "E2 expanded geological baseline",
            "version": "phase-b3-v1",
            "score_formula": "100 * (source * energy * pathway * deposition) ** 0.25",
            "component_rule": "maximum of two normalized criteria",
            "probability": False,
        },
        "evaluated_alternatives": ["E0 geological baseline", "E3 logistic", "E3 bagged logistic"],
        "comparison_only": "GA expert final potential; never a predictor",
        "spatial_validation": metrics,
        "limitations": [
            "Scores are rankings, not deposit probabilities",
            "Workbook coordinate datum is an unverified GDA94 assumption",
            "Parent-map provenance and label independence remain unresolved",
            "Model selection used inspected validation deposits",
        ],
        "ask_interface": "POST /ask is available through geomine_iocg_prospectivity.analyst_app:app; evidence is retrieved from this API before optional Groq/Ollama selection",
        "analyst_capabilities": {
            "providers": ["auto", "groq", "ollama", "deterministic"],
            "default_provider": os.environ.get("GEOMINE_ANALYST_PROVIDER", "deterministic"),
            "model_calls_server_side": True,
            "tool_evidence_required": True,
            "coverage": "optional sampled artifact; unknown until measured",
        },
        "build": request.app.state.build,
        "source_revision": request.app.state.build.get("bundle_sha256")
        or digest(ROOT / "docs/phases/p1/phase-b3/results/manifest.json"),
        "generated_at": request.app.state.build.get("generated_at"),
        "coverage_status": "measured"
        if request.app.state.phase4_coverage is not None
        else "unknown",
    }


@app.get("/cell", response_model=CellResponse)
def cell(request: Request, lat: float, lon: float):
    return _cell_response(_lookup(request, lat, lon))


@app.get("/explain", response_model=ExplanationResponse)
def explain(request: Request, lat: float, lon: float):
    from geomine_iocg_prospectivity.analyst.coverage import describe_coverage

    explanation = explain_cell(_lookup(request, lat, lon))
    measured = describe_coverage(request.app.state.phase4_coverage, explanation["cell_id"])
    explanation["thin_coverage"] = measured["thin_coverage"]
    explanation["measured_coverage"] = measured
    return explanation


@app.get("/targets", response_model=list[TargetResponse])
def targets(
    request: Request,
    n: int = Query(20, ge=1, le=500),
    min_km_from_known: float = Query(10, ge=0),
    bbox: str | None = None,
    spacing_km: float = Query(20, gt=0),
):
    box = _bbox(bbox)
    candidates = [
        row
        for row in _filter_bbox(request.app.state.rows, box)
        if row["improved_baseline_score"] > 0
    ]
    candidates.sort(key=lambda row: (-row["improved_baseline_score"], row["cell_id"]))
    chosen = []
    spacing_sq = (spacing_km * 1000) ** 2
    for row in candidates:
        distance = request.app.state.distances[row["cell_id"]]
        if distance < min_km_from_known * 1000:
            continue
        if any(
            (row["x_m"] - prior["x_m"]) ** 2 + (row["y_m"] - prior["y_m"]) ** 2 < spacing_sq
            for prior in chosen
        ):
            continue
        chosen.append(row)
        if len(chosen) == n:
            break
    return [
        TargetResponse(
            **_cell_response(row),
            rank=i,
            nearest_known_deposit_km=request.app.state.distances[row["cell_id"]] / 1000,
            geological_reason=" ".join(explain_cell(row)["favorable_evidence"]),
        )
        for i, row in enumerate(chosen, 1)
    ]


LAYER_COLUMNS = {
    "score": "improved_baseline_score",
    "source": "component_source",
    "energy": "component_energy",
    "pathway": "component_pathway",
    "deposition": "component_deposition",
}


@app.get("/layers/{layer}/grid", response_model=GridLayerResponse)
def grid_layer(request: Request, layer: str, bbox: str | None = None):
    if layer not in LAYER_COLUMNS:
        raise HTTPException(404, "Unknown grid layer")
    rows = _filter_bbox(request.app.state.rows, _bbox(bbox))
    return GridLayerResponse(
        layer=layer,
        cells=[(row["grid_row"], row["grid_col"], row[LAYER_COLUMNS[layer]]) for row in rows],
        count=len(rows),
        model_version="phase-b3-v1",
    )


@app.get("/layers/{layer}", response_model=FeatureCollection)
def layer(
    request: Request, layer: str, bbox: str | None = None, limit: int = Query(5000, ge=1, le=10000)
):
    box = _bbox(bbox)
    if layer == "known-deposits":
        rows = _filter_bbox(request.app.state.known_deposits, box)
        if len(rows) > limit:
            raise HTTPException(
                422, "Deposit layer exceeds limit; supply a smaller bbox or higher limit"
            )
        features = [
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [r["longitude"], r["latitude"]]},
                "properties": {
                    "cell_id": r["cell_id"],
                    "deposit_name": r["deposit_name"],
                    "record_type": "known_iocg_deposit",
                },
            }
            for r in rows
        ]
    elif layer == "known-positive-cells":
        rows = _filter_bbox([r for r in request.app.state.rows if r["known_iocg"]], box)
        if len(rows) > limit:
            raise HTTPException(422, "Positive cell layer exceeds limit")
        features = [
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [r["longitude"], r["latitude"]]},
                "properties": {"cell_id": r["cell_id"], "record_type": "known_iocg_cell_centroid"},
            }
            for r in rows
        ]
    elif layer in LAYER_COLUMNS:
        rows = _filter_bbox(request.app.state.rows, box)
        if len(rows) > limit:
            raise HTTPException(422, "Layer exceeds limit; supply a smaller bbox or higher limit")
        features = [
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [r["longitude"], r["latitude"]]},
                "properties": {
                    "cell_id": r["cell_id"],
                    "value": r[LAYER_COLUMNS[layer]],
                    "model_version": r["model_version"],
                },
            }
            for r in rows
        ]
    else:
        raise HTTPException(404, "Unknown layer")
    return FeatureCollection(features=features, count=len(features))
