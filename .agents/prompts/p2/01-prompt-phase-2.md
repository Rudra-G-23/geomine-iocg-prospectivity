# GeoMine — Phase 2: Faithful Explanations and FastAPI

Phase 1B.5 is approved. Stop further model optimization and begin Phase 2.

Work on the existing feat/data-pipeline branch unless the owner explicitly requests another branch.

Read AGENTS.md, .agents/context/, the original assignment brief and docs/phases/p1/phase-b3/, especially MODEL_SELECTION.md and PHASE2_HANDOFF.md.

The externally reviewed commit is f3a4140.

## Selected model

Use E2, the expanded geological baseline, as the default serving model.

Use data/processed/phase_b3_cells.parquet and the versioned eight-feature configuration.

Preserve the data-driven models and their validation results as evaluated alternatives. Never attribute bagged logistic metrics or contributions to the selected geological baseline.

## Task 1 — Finalize the serving data contract

- Verify the actual Parquet against its recorded hash and schema.
- Resolve conflicting serving-model fields in the manifest.
- Define an explicit model version and score transformation.
- Validate unique cell IDs, coordinate systems, feature ranges, component scores and percentiles.
- Maintain GA expert comparison scores separately from predictors.
- Precompute nearest-known-deposit distances for all cells to support dynamic target queries.
- Correct stale repository instructions and documentation paths.

## Task 2 — Faithful geological explanation engine

Implement reusable explanation logic that returns:

- Cell ID and geographical coordinates.
- Selected prospectivity score and percentile.
- All four geological component scores.
- The eight underlying criterion values.
- Winning criterion for each component, including ties.
- Three cell-specific geological drivers in plain English.
- Missing-data and thin-coverage indicators.
- GA comparison score when available.
- Model version and limitations.

Reconstruct the selected score from the actual component values and test exact agreement.

Do not pretend multiplicative component scores are additive contributions.

Explain the max-within-component and geometric-mean-across-components formula.

Explain zero-valued criteria as criterion nonresponse rather than proof of mineral absence.

Approximately 92.3% of cells currently score zero. Their average-rank percentile must not be presented as evidence of moderate prospectivity.

Investigate fractional raster coverage or another evidence-backed thin-coverage measure. Never manufacture a low-confidence cell solely to satisfy an acceptance test.

## Task 3 — Implement FastAPI

Use FastAPI, Pydantic and the existing Python environment.

Implement:

GET /health
Return service health, dataset status and model versions.

GET /meta
Return study area, grid resolution, CRS, data sources, model descriptions, feature definitions, actual spatial validation metrics and limitations. Clearly distinguish the selected baseline from evaluated ML models.

GET /cell?lat=&lon=
Transform WGS84 coordinates into EPSG:3577 and locate the correct fixed-origin grid cell. Return its score and components.

GET /explain?lat=&lon=
Return the faithful cell explanation.

GET /targets?n=&min_km_from_known=&bbox=
Dynamically filter the complete scored cell population, enforce minimum distance from known deposits, apply bounding-box restrictions and maintain target spacing.

Do not simply filter the existing precomputed 20 targets.

GET /layers/...
Serve geographical score and component layers in a suitable efficient format. Include the known-deposit overlay needed by the future map.

POST /ask will be implemented in the later AI analyst phase. Define its intended interface without pretending it works.

## Task 4 — Engineering quality

- Load validated processed artifacts once during application startup.
- Use efficient cell-ID lookup.
- Keep GIS and model computation outside ordinary request handling where possible.
- Use typed request and response schemas.
- Provide clear errors for invalid coordinates, outside-footprint requests, missing artifacts and invalid target parameters.
- Generate OpenAPI documentation.
- Create a reproducible Dockerfile.
- Keep configuration and environment variables documented.
- Do not require paid services.

## Task 5 — Automated tests

Test:

- Coordinate-to-cell lookup and boundary conditions.
- Score reconstruction for every eligible serving cell.
- Criterion maxima and tied values.
- Valid zero versus missing data.
- Percentile calculation and tied scores.
- Model version consistency.
- Separation of GA and ML outputs.
- Dynamic target filtering and spacing.
- Invalid API requests.
- Missing-data and outside-footprint behaviour.
- API response schemas.

Verify requests at the assignment's example locations near Cloncurry and Tennant Creek.

Measure API latency after startup without claiming unmeasured performance.

## Task 6 — Documentation and learning

Create a focused docs/phases/p2/ directory using the existing repository conventions.

Include:

- PHASE2_REPORT.md
- API_CONTRACT.md
- EXPLANATION_ENGINE.md
- PHASE3_HANDOFF.md

Provide actual API request and response examples, architecture diagrams, explanations of important code and measured test results.

Update GOAL.md, WORK_LOG.md, KNOWLEDGE_SOURCE.md and AGENTS.md.

Maintain the existing DVC tracking and document how to regenerate artifacts from the original downloads on a clean machine.

## Completion criteria

Phase 2 is complete when the API successfully serves the actual project data, returns faithful geological explanations, provides dynamic ranked targets and passes its tests.

Do not build the full dashboard or LLM analyst yet.

Finish with endpoint examples, test results, reproduction commands, measured resource usage and the Phase 3 map-development handoff.

Preserve all existing scientific limitations. Do not invent scores, probabilities or geological evidence.
