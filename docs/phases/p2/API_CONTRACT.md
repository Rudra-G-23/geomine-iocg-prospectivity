# Phase 2 API contract

> Current integration note: the Phase 4 entrypoint
> `geomine_iocg_prospectivity.analyst_app:app` reuses this same FastAPI app and mounts the
> grounded Analyst routes exactly once. See `docs/phases/p4/API_CONTRACT.md` for `/ask`.

The FastAPI application is `geomine_iocg_prospectivity.api:app`. Start locally with `uv run uvicorn geomine_iocg_prospectivity.api:app --host 127.0.0.1 --port 8000`. `/docs` and `/openapi.json` expose generated OpenAPI documentation. The service loads and validates the frozen B3 cells and the Phase 2 distance table at startup. Paths can be overridden with `GEOMINE_CELLS_PATH` and `GEOMINE_DISTANCES_PATH`.

All `lat` and `lon` parameters are WGS84 decimal degrees. Bboxes are `west,south,east,north` in WGS84 degrees. Grid lookup transforms to EPSG:3577 and uses the fixed 5 km origin at `(0,0)`. Output point coordinates are WGS84 cell centroids. Score and component point layers are bounded GeoJSON `FeatureCollection`s of centroids; they do not claim to be cell polygons or exact source-raster footprints. The compact grid endpoint is the full-region map source: each triple is `[grid_row, grid_col, value]` on the fixed 5 km EPSG:3577 grid with origin `(0,0)`. The client can construct projected cell squares and transform their corners for display.

| Route | Parameters | Result |
|---|---|---|
| `GET /health` | None | Typed status, loaded cell count, dataset status, model and API versions. |
| `GET /meta` | None | Study/grid CRS and resolution, model equation, evaluated alternatives, spatial validation and limitations. |
| `GET /cell` | `lat`, `lon` | E2 score, percentile, four components and selected model version for the containing cell. |
| `GET /explain` | `lat`, `lon` | Typed cell explanation: favorable evidence, limiting components, explicit zero-score mechanism, criteria, winners, coverage, GA comparison and limitations. |
| `GET /targets` | `n` 1..500 (default 20), `min_km_from_known` >=0 (default 10), optional `bbox`, `spacing_km` >0 (default 20) | Dynamically ranks positive-score cells after distance and bbox filters, enforces centre-to-centre spacing in EPSG:3577, and includes a cell-specific geological reason. May return fewer than `n`. |
| `GET /layers/{layer}/grid` | `layer`: `score`, `source`, `energy`, `pathway`, `deposition`; optional `bbox` | Typed compact grid values for every matching serving cell; the full-region request returns all 30,380, without a limit or silent truncation. |
| `GET /layers/{layer}` | `layer`: score/component names above, `known-deposits`, `known-positive-cells`; optional `bbox`; `limit` 1..10000 (default 5000) | Bounded typed GeoJSON points. `known-deposits` serves actual in-footprint IOCG workbook locations, while `known-positive-cells` serves centroids of labeled grid cells. An oversized result raises HTTP 422. |

`POST /ask` is reserved for the later grounded analyst phase. It is absent from the Phase 2 service and should not be called by clients yet.

Invalid coordinates, bbox syntax/bounds, target parameters and layer limits receive HTTP 422. Coordinates outside the selected study footprint and unknown layers receive HTTP 404. Missing or invalid serving artifacts fail startup with a clear error rather than returning fabricated results. Empty target sets or deposit overlays are valid empty arrays/collections.

## Request examples

```sh
curl 'http://127.0.0.1:8000/health'
curl 'http://127.0.0.1:8000/cell?lat=-21.669064842864117&lon=140.98878659067813'
curl 'http://127.0.0.1:8000/explain?lat=-21.669064842864117&lon=140.98878659067813'
curl 'http://127.0.0.1:8000/targets?n=5&min_km_from_known=10&spacing_km=20&bbox=139,-22,141,-19'
curl 'http://127.0.0.1:8000/layers/score?bbox=139,-22,140,-21&limit=10000'
curl 'http://127.0.0.1:8000/layers/score/grid'
curl 'http://127.0.0.1:8000/layers/known-deposits'
curl 'http://127.0.0.1:8000/layers/known-positive-cells'
```

The point request was checked with FastAPI TestClient against the actual project artifact. It identifies `r-473_c184` and returns:

```json
{"cell_id":"r-473_c184","latitude":-21.669064842864117,"longitude":140.98878659067813,"score":0.0,"percentile":46.15042791310072,"percentile_interpretation":"zero-score tie; no positive ranking evidence","components":{"source":1.0,"energy":0.224,"pathway":1.0,"deposition":0.0},"model_version":"phase-b3-v1"}
```

`GET /health` returned:

```json
{"status":"ok","dataset_status":"validated","cells":30380,"selected_model_version":"phase-b3-v1","api_version":"phase-2-v1"}
```

The same location's `/explain` response names both `trap_t1b1` and `trap_t1c4` as tied deposition winners; both are zero. It reports favorable evidence, the limiting zero deposition component and an explicit explanation that zero makes the geometric mean zero. It reports `percentile_is_informative: false`, all eight criteria covered, no missing criteria and `thin_coverage: null` because fractional coverage has not been established. `/targets?n=1` returned `r-332_c101` with score `84.97128837263645` and nearest workbook-deposit distance `118.70991425887999` km in the original local TestClient run. The corrected `/targets?n=500` returned 223 spaced positive-score targets, each with `geological_reason`; it did not fill the list with zero-score cells. The illustrative bbox requests above have not been recorded as successful responses. See [the Phase 2 report](PHASE2_REPORT.md) for verification.

## Full-region and deposit overlay checks

A local TestClient request to `/layers/score/grid` returned HTTP 200 with `count: 30380`, matching the full serving table. The JSON response was 475,510 bytes. Grid triples are complete cell values rather than a point-cloud downsample, so the Phase 3 client can render the full fixed-origin grid. `/layers/known-deposits` returned 28 actual in-footprint IOCG workbook records. The 25 positive serving-cell centroids remain available separately at `/layers/known-positive-cells`. The former is a workbook-record overlay with an unverified GDA94 datum assumption; the latter is a cell-label overlay.

The exact acceptance-coordinate `/explain` requests returned HTTP 200 for Cloncurry `(-20.70, 140.50)` (`r-451_c175`) and Tennant Creek `(-19.65, 134.19)` (`r-422_c45`). Both cells scored zero because deposition is zero; the explanation states the multiplicative effect and the criterion-nonresponse limitation.
