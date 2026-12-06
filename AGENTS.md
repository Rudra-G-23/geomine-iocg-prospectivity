# AGENTS.md — GeoMine working agreement

## Start here

Read `README.md`, `docs/engineering/ARCHITECTURE.md`, the current request, and the relevant
setup or synchronization prompt under `.agents/prompt/`. Use
`.agents/context/GOAL.md` for scientific history and `.agents/context/WORK_LOG.md` for
recorded evidence. `docs/README.md` separates current guides from historical phase reports.

The owner authorized repository organization, end-to-end pipeline integration, container
setup, and local synchronization on 5 December 2026. Older phase-specific stopping rules
are historical and do not cancel that authorization. A later user instruction takes
precedence. The scientific exclusions below remain in force. Read narrower instructions
when working in a subdirectory.

## One implementation, explicit data flow

- Put reusable Python logic in `src/geomine_iocg_prospectivity/`; keep `scripts/` as thin
  entry points. Use `python geomine.py pipeline` as the supported complete build.
- Resolve paths through the package path configuration. Never embed a developer's home
  directory or require a particular current working directory inside reusable functions.
- Preserve the raw ZIP, workbook, complete `.gdb` directories, and raster sidecars.
  Inputs are immutable; write processed outputs separately and record input/output hashes.
- Publish a serving bundle only after validation. Keep `run_id` (build provenance) separate
  from `model_version` (scientific configuration). Do not relabel unchanged E2 science as
  a newly validated model. Read `docs/engineering/MODEL_VERSIONS.md` before extending it.
- API-mode frontend and analyst obtain scientific results through the same API. A failed
  API request must remain visible; it must not silently fall back to an older snapshot.
- Update the current guide when a command or artifact path changes. Preserve dated reports,
  historical transcripts, and relevant unique work. Record redirects or moves explicitly.

## Preserve work and credentials

Inspect Git status and diffs before editing an existing checkout. Preserve uncommitted
changes and files unique to the local machine. Never reset, clean, delete raw inputs,
overwrite `.env`, publish an image, push, or change remote settings without applicable user
authorization. The synchronization prompt specifies a reviewable comparison and backup.
Do not print secrets, save them in reports, or expose them through `VITE_` variables.

The owner has an 8 GB CPU laptop. Run memory-heavy GIS stages serially, limit threads,
reuse existing downloads/extractions, and avoid full raster stacks. Use Polars for tabular
work; NumPy and pandas/GeoPandas are acceptable at model and GIS interfaces.

## Scientific rules

- Target IOCG within the approved regional input-raster footprint. Keep the narrower
  Phase 1A polygon run as historical evidence, not the production footprint.
- Positives are deduplicated known deposit cells; other cells are unlabelled, not confirmed
  negatives. Preserve the label audit and explain every change to its filters.
- Use metric equal-area EPSG:3577 for grid, area, and distance; use WGS84 at the API/display
  boundary. Retain the workbook datum assumption until authoritative evidence resolves it.
- GA component and final potential maps are comparison-only. Known-deposit distance/density
  must never enter predictors. Distances may filter targets after scoring. Preserve the
  exclusions and provenance reasons for P2a/P2b and other inadmissible features.
- Fit label-dependent preprocessing within training folds. Headline evaluation uses spatial
  separation of at least 50 km and reports positive-versus-unlabelled AUC, capture at 5/10/20%
  area, tie treatment, and numbers of held-out positives.
- Scores are relative rankings. Genuine zero, NoData, outside support, and unknown thin
  coverage are distinct. A component's zero response is not proof of mineral absence.
- The selected E2 baseline has component maxima and a multiplicative equation; do not
  describe ML comparison contributions as explanations of E2 or invent additive shares.
- Every analyst number must be supported by the API evidence for that request. Preserve
  explicit provider/fallback identity. A deterministic fallback is not a successful LLM test.

## Verification and communication

For Python/notebook changes run `uv run ruff format <changed files>` and
`uv run ruff check <changed files>`; before handoff run the repository-wide checks.
Run meaningful tests for changed contracts. Frontend changes require `npm run typecheck`,
`npm test`, and `npm run build` using the locked dependencies; never edit compiled assets.
Do not erase a test failure by swapping in fake data or silently skipping required inputs.

Report commands actually executed and separate fresh evidence from historical claims,
assumptions, and blocked checks. Never promise zero errors, unmeasured runtime, production
scientific validity, or a successful provider/container/publication without observation.
Append material changes and verification to `WORK_LOG.md`; retain prior entries. Update
current living state in `GOAL.md` without rewriting the historical scientific record.
