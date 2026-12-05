# Phase 4 verification status

Date: 2026-12-05 UTC

## Integration checks

- Applied the supplied additive pack with `apply_phase4.py`; dry-run found no conflicts and added 24 files.
- `uv run pytest -q`: 92 passed, 7 subtests passed.
- `uv run pytest -q tests/test_phase4_analyst.py`: 29 passed.
- `uv run ruff format --check .` and `uv run ruff check .`: passed.
- `npm run typecheck`: passed.
- `npm test -- --run`: 167 tests passed across 10 files.
- `npm run build`: passed with the existing OpenLayers frontend and live analyst additions.
- `uv run python scripts/build_phase4_coverage.py`: passed against all eight real input TIFFs.

## Real local service checks

The service was started with:

```bash
uv run uvicorn geomine_iocg_prospectivity.analyst_app:app --host 127.0.0.1 --port 8000
```

Observed responses: `/health`, `/meta`, `/analyst/status` and `/analyst/capabilities` returned HTTP 200. The service loaded 30,380 cells and model `phase-b3-v1`. Ollama 0.32.6 was reachable and `qwen3:1.7b` was already installed, so no download was required.

Deterministic `/ask` for the Cloncurry acceptance context returned a grounded response with the verified `r-451_c175` cell, deposition zero and nine checked numeric values. Explicit Groq mode without `GROQ_API_KEY` returned the verified deterministic fallback immediately. Automatic mode selected Ollama because no Groq key was configured.

## Ten-question evaluations

Transcripts and per-question JSON are under `eval/phase4_results/`.

| Requested provider | Pass | Fail | Blocked | Model answers used | Result |
|---|---:|---:|---:|---:|---|
| deterministic | 9 | 0 | 1 | 0 | Q8 blocked because no positive-score thin cell exists |
| ollama | 9 | 0 | 1 | 0 | Qwen3 was reachable, but strict fact selection rejected its outputs; verified deterministic fallback was delivered |

All ten responses in both runs passed grounding. Q8 is not claimed as passed: the sampled coverage artifact reports zero thin cells and zero nonzero-score thin cells. The optional unseen native-tool checks did not pass with the local model. No Groq key was configured, so a hosted Groq inference result is blocked rather than claimed.

## Coverage result

The sampled coverage run used 500 m subcell samples, a documented 80% engineering heuristic, one raster at a time and valid-zero/NoData separation. It found:

- 30,380 serving cells
- 0 thin cells
- 0 nonzero-score thin cells

The generated JSON and manifest are intentionally ignored under `data/processed/phase-b3/`; the command and source hashes are recorded in the local manifest and this report. Coverage is not a confidence score and does not modify any E2 value.

## Browser and provider limitations

The Vite API-mode server started and served the real frontend bundle, and its `/api` proxy was configured to the verified backend. This environment has no Chromium/Chrome binary and no Playwright package, so new click-by-click browser screenshots for the live Analyst could not be produced. Existing Phase 3 Chromium evidence remains historical and does not claim the new live controls were browser-tested. Frontend typecheck, unit tests and production build passed.

Groq remains blocked by the absent key. Ollama installation and reachability were verified, but the observed provider result was deterministic fallback, not a model-quality success. The grounding boundary intentionally refused unverified model output. Docker was not run.
