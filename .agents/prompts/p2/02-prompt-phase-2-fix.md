# Phase 2 closure — Targeted corrections

The external review of commit 441102f approves the core API implementation.

Before starting Phase 3, make these targeted corrections on feat/phase-2-api:

1. Fix the Dockerfile to include phase2_distance_manifest.json and every other artifact required during startup. Exclude unnecessary caches and secrets from the Docker build context.

2. Add a cell-specific geological reason to the /targets response. Do not recommend zero-scoring cells as promising targets. Return fewer targets when necessary.

3. Improve explanations so they identify both favorable evidence and limiting components. When a component causes the geometric mean to become zero, explicitly explain it.

4. Investigate measurable fractional or sampled raster coverage for thin-coverage assessment. If unavailable, retain an explicit unknown status rather than manufacturing confidence values.

5. Complete typed Pydantic response schemas for /health, /meta, /explain and geographical layer responses.

6. Prepare an efficient full-region map representation through the API, suitable for displaying all 30,380 cells. Preserve bounded requests and avoid silently truncating geographical data.

7. Provide actual known-deposit locations for the map where available, distinguishing deposit records from positive cell centroids.

8. Verify the exact acceptance-question coordinates near Cloncurry (-20.70, 140.50) and Tennant Creek (-19.65, 134.19).

9. Add regression tests for these corrections. Run all existing tests, lint checks and relevant API smoke tests.

10. Update API_CONTRACT.md, PHASE2_REPORT.md, PHASE3_HANDOFF.md, GOAL.md and WORK_LOG.md.

Do not retrain models or change the selected E2 scoring methodology.

If Docker is unavailable, record that limitation and ensure all required image files are included through static verification.

Keep this correction phase small. Finish with the test results and updated Phase 3 handoff.
