# GOAL.md - GeoMine mineral prospectivity prototype

## Stable project objective (change only with explicit owner approval)

Build a reproducible, explainable, CPU-friendly IOCG mineral prospectivity prototype for the Tennant Creek-Mount Isa region of northern Australia. An exploration geologist needs to know where to explore next, why a cell ranks high or low, how much to trust the result, and what the data can answer in plain language. A score is a relative ranking, not a probability of an orebody, a reserve estimate, or proof of discovery.

**Track:** AI/ML. **Current work:** repository organization and integrated product workflow,
including local Git hook setup during `pipeline --download` and reviewer showcase animation updates,
explicitly requested by the owner on 5 December 2026. The current source includes the
regional scientific pipeline, Inspect V3 map, typed API, grounded analyst with explicit
provider/fallback identity, one build command, Compose operation, and preserved serving
builds. Read `README.md` and `docs/engineering/ARCHITECTURE.md` for current entry points;
old phase-specific approvals below describe their historical tasks. The latest measured
checks belong in `docs/engineering/VERIFICATION.md`.

**Owner environment:** 8 GB RAM WSL/Linux laptop, CPU, no paid services. The brief's reference
is 16 GB RAM, about 25–30 focused hours over seven days, and a full pipeline under 30 minutes
on that reference machine. Do not promise that performance on 8 GB before measurement.
Product organization does not remove scientific uncertainty or prove live LLM acceptance.

## Authoritative inputs

1. `GeoMine_Take-Home_Brief.pdf` (10 pages; assessment requirements, especially pp. 2-9).
2. `GeoMine_JD_AI-ML_Engineer.pdf` (3 pages; role context, not a substitute for the brief).
3. `130587_00_1.zip`: GA IOCG mineral potential assessment, Tennant Creek-Mt Isa, 2019. Official catalogue: https://pid.geoscience.gov.au/dataset/ga/130587 ; archive: https://d28rz98at9flks.cloudfront.net/130587/130587_00_1.zip . Advertised ~98 MB compressed; owner reports ~5 GB extracted. Verify exact structure, bytes, layers and versions locally.
4. `149917_01_1.xlsx`: GA major Australian mineral deposits, 2024 update, Appendix A. Catalogue: https://pid.geoscience.gov.au/dataset/ga/149917 ; workbook: https://d28rz98at9flks.cloudfront.net/149917/149917_01_1.xlsx . Obtain/inspect Appendix C classification and relevant metadata if accessible; don't silently expand the core data.
5. `GEOMINE_DATASET_GUIDE.md` if present: earlier public metadata research and preliminary workbook analysis. Cross-check against actual data. Scientific methodology: https://doi.org/10.1016/j.oregeorev.2019.103011 . Attribution required: "Contains data from Geoscience Australia, licensed under CC BY 4.0."

Study bounds in brief: longitude 130.25 to 142.12 E, latitude -22.55 to -13.11. Main source CRS stated GDA94 / EPSG:4283. Suggested equal-area CRS EPSG:3577. Verify precise footprint, native CRS, pixel dimensions, datum, valid mask, and all relevant metadata. Start with 5 km cells as a memory-conscious experiment; assess 2 km only if warranted. Brief allows 1-5 km.

Earlier workbook review found 1094 named rows, 1069 with numeric coordinates, 178 in catalogue bounding box, 29 matching `Principal deposit group == Iron oxide copper-gold` (19 Tennant Creek-type and 10 Ernest Henry-type). These are **preliminary record counts**, not final deduplicated positive cells. Recompute and reconcile in the current repository. Verify `Principal deposit type`, Appendix C, actual mask, CRS and duplicate deposits. No imputation of missing coordinates.

## End product (future phase; brief pp. 4-7)

| Component | Required result |
|---|---|
| A. Pipeline | One command builds aligned per-cell features and labels from the two raw downloads; all four mineral-system components represented. |
| B. Models | Transparent 0-1 component scores and 0-100 aggregate (e.g. weighted geometric mean); at least one data-driven model; positive-unlabelled treatment; spatial CV >=50 km, AUC, capture at 5/10/20% area, success curves for both models and GA comparison map(s). |
| C. Explanations | Cell score, percentile, component breakdown, top three geological drivers, layer coverage; exact or documented score relation; faithful attributions and tests. |
| D. API | Typed schemas, validation, OpenAPI, Dockerfile, automated scoring/explanation tests. GET /health, /meta, /cell, /explain, /targets, /layers/...; POST /ask. |
| E. Map | Score layer, known deposit overlay, click for explanation, target list pans map, toggles for source/energy/pathway/deposition. Simple Streamlit or Leaflet-style UI sufficient. |
| F. Grounded analyst | Tool calls through API only; verify every answer number against conversation tool output (rounding allowed); refuse unsupported claims, graceful timeout/retry/fallback; ten-question evaluation and failure analysis. |

Architecture: raw GA sources -> aligned cell features/labels -> baseline + ML + spatial validation -> explanations and precomputed scores -> one API -> map and tool-calling analyst. GA expert maps feed comparison only. Known deposit distances are a post-score target filter, never predictive features. Greenfield targets should be spaced and outside a configurable known-deposit distance (e.g. 10 km).

Final deliverables (not due from Phase 0): repository and README with track, setup <=5 commands, architecture, tests and limitations; one-command build (`make all` or equivalent), `docker compose up` starts app; REPORT.md <=4 pages; evaluation transcripts/check output; AI_USAGE.md with tools and hours; unlisted demo <=5 minutes. Public repo or private reviewer access. No hosted demo required.

Validation and evaluation prioritize spatial honesty and reproducibility. Do not use GA component/final maps as model inputs or labels, do not create deposit-distance features, do not leak test labels, and do not claim calibrated probability. AI/ML grading: modelling/validation 30%, working prototype 20%, engineering 15%, explanations/analyst 15%, UX 10%, communication 10%.

## Phase 0 acceptance criteria

- Actual file inventory and logical layer/field dictionary; evidence/provenance/eligibility/coverage documented, unresolved items flagged.
- Accessible beginner-friendly data introduction; exact source paths and file naming rules understood.
- Four coherent executed educational notebooks where possible, using bounded real samples; example merge and model, no fabricated outputs, limitations and spatial evaluation described.
- Reproducible inspection script and machine-readable inventories; logs of commands, sizes, environment, findings and blockers.
- Existing repo reviewed; a concrete next implementation plan (with gates, tests, resource estimates and decision points) written in `docs/data/3_NEXT_STEP.md`.
- Coordinator reports what actually worked, updates living state, and stops for owner approval.

## Living state (coordinator may update from verified evidence)

- 2026-12-06 product refinement: branch `enh/ai-analyst-chat-interface` was created from
  `enh/ghcr` and the donor product-refinement ZIP was merged file by file. The workspace now
  has the settings/info chrome, evidence-first Analyst conversation, session-only provider
  setup, request-scoped credential forwarding, candidate-spacing explanation, safer Docker
  layers and local quality scripts. Verified: 119 Python tests plus 7 subtests, 178 frontend
  tests plus integration, TypeScript, production build, Ruff, Compose rendering, and the app
  image importing without a source copy as non-root. A read-only mount of the existing
  validated bundle served 30,380 cells, `phase-b3-v1`, zero/positive evidence and 20
  candidates; desktop, mobile and snapshot browser checks passed without console errors or
  API calls in snapshot mode. Live providers, a fresh pipeline rebuild, CI and GHCR
  publication remain unverified. See
  `docs/product-refinement/qa/local-integration/README.md`.

- 2026-12-05 local synchronization: the reorganized `geomine-organized-product.zip` was
  merged into a new branch `feat/sync-organized-product` (starting HEAD `b66fa9d`) without
  overwriting raw data, `.env` (absent), `.git`, DVC state, environments, or local-only
  files. The delivery manifest verified 1,482/1,482 files; 108 paths were added, 70
  baseline-matching paths updated, 875 delivered generated outputs left for local rebuild,
  and one historical prompt deletion was resolved by restoring the source file. A backup of
  498 files is at `/home/rudra/learn/geomine-sync-backup-20261205T091428Z`. `python3
  geomine.py pipeline` passed 9/9 stages in 169.163 s and activated run
  `20261205T091553703264Z` / `phase-b3-v1` with 30,380 cells, 25 positive cells, 28,040
  zero-score cells, and zero thin cells (Q8 blocked). Verified: 117 pytest tests plus 7
  subtests, 175 frontend tests, TypeScript, build, Ruff, DVC status, 13 HTTP checks, and
  Chromium map/candidates/explanation/analyst interaction with no console errors. The app is
  running locally at `http://127.0.0.1:8000/` with deterministic analyst mode; Docker
  Compose is blocked because Docker Desktop WSL integration is disabled, and no live LLM
  acceptance is claimed. See `docs/engineering/local-sync/20261205T091428Z/SYNC_REPORT.md`.

- 2026-12-05 repository organization: current setup and safe sync prompts live under
  `.agents/prompt/`; all 99 supplied Markdown files are indexed with original hashes in
  `docs/engineering/DOCUMENT_REVIEW_INVENTORY.csv`. The current launcher, ordered pipeline,
  same-origin web application, Compose configuration, and build registry connect the
  previously separate stages. The first complete real-data build succeeded in the delivery
  environment; final command/test outcomes and limitations are recorded separately in
  `docs/engineering/VERIFICATION.md`. E2 scientific version remains `phase-b3-v1`. No remote
  Git update, container publication, Pages publication, or new video is implied. Earlier
  statuses below remain historical evidence.

- 2026-12-05 Phase 3 Inspect V3 local integration: imported the V3 React/TypeScript frontend, offline snapshot, basemap, exporter, snapshot tests, Phase 3/UI documentation and donor prompts into the canonical repository. The local scientific package, `api.py`, DVC pointers/cache, three serving Parquets, notebooks and historical reports remain authoritative and unchanged. The snapshot's 344 declared outputs and seven input/4 code hashes match local canonical artifacts; all 345 snapshot files match `frontend/dist/snapshot`. The frontend works in default offline snapshot mode from `frontend/public/snapshot` and in explicit API mode through the Vite `/api` proxy. Checks passed: 43 unittest tests, 20 snapshot tests, Ruff on 35 files, 167 frontend tests, TypeScript, locked install, production build, DVC status, all API acceptance endpoints and two Chromium browser checks (API mode `r-451_c175`, snapshot mode `r-422_c45`, no console errors). The merge audit, file decisions, data linkage and integration report are under `docs/phases/p3/merge/integration-v3/`. No retraining, snapshot re-export, live LLM, `/ask`, Docker run, commit or push was performed. See `docs/phases/p3/merge/integration-v3/INTEGRATION_REPORT.md` for measured checks.

- 2026-12-05 Phase 4 grounded analyst integration: owner-authorized additive Groq/Ollama package applied without conflicts and adapted into the real Inspect V3 Analyst panel. `analyst_app:app` mounts `/ask` once on the canonical FastAPI lifespan; `/meta` now describes the live interface and provider capabilities. Ten examples and free text use the grounded route in API mode; snapshot mode remains separate. Verified local evidence: 92 pytest tests plus 7 subtests, 29 Phase 4 tests, 167 frontend tests, TypeScript, build, Ruff, real API startup, deterministic and Ollama evaluations. Ollama 0.32.6 and `qwen3:1.7b` are installed/reachable; strict model fact selection was rejected and verified deterministic fallback was delivered. Groq is blocked without a key. Sampled coverage over all eight TIFFs found 0 thin cells and 0 positive-score thin cells, so Q8 remains blocked/unknown. New browser screenshots for live Analyst are blocked by missing Chromium/Playwright. See `docs/phases/p4/PHASE4_TEST_REPORT.md` and `eval/phase4_results/`.

- 2026-12-04 Phase 2 closure corrections: external review approved commit `441102f` with targeted fixes in `.agents/prompts/p2/02-prompt-phase-2-fix.md`. The corrected API excludes zero-score targets, explains favorable and limiting evidence, exposes typed responses and a complete 30,380-cell compact grid, and distinguishes 28 actual IOCG deposit records from 25 positive serving-cell centroids. Exact acceptance-coordinate requests near Cloncurry and Tennant Creek return HTTP 200 with explicit zero-score deposition explanations. A bounded raster check found variable sampled `S6_norm_int` support, but `thin_coverage` remains unknown pending a validated eight-feature measure. Forty-three tests, Ruff, DVC and Git diff checks pass. Static Docker COPY paths exist; image build remains unverified because Docker is unavailable in WSL. See `docs/phases/p2/PHASE2_REPORT.md` and `PHASE3_HANDOFF.md`.

- 2026-12-04 Phase 2 authorization: owner requested a new branch from `feat/data-pipeline` and directed implementation of `.agents/prompts/p2/01-prompt-phase-2.md`; branch `feat/phase-2-api` was created from that branch. E2 remains the selected development serving ranking, with `phase-b3-v1` config and 30,380 B3 cells. Phase 2 API and explanation implementation is complete: 36 tests pass, Ruff format/check pass, and local DVC status is up to date. Dockerfile exists but image build is untested. The map and AI analyst remain future work. See `docs/phases/p2/` for the current contract and handoff.

- 2026-12-04 processed-data layout: derived files now live under `data/processed/phase-1a/`, `phase-1b/` and `phase-b3/` according to their creating phase. DVC pointer paths moved with their unchanged Parquet contents. Active code, notebooks and current lineage point to the new layout; original manifests retain historical flat output keys. See `data/processed/README.md` and the latest WORK_LOG entry.

- 2026-12-04 Phase B3 exploratory checkpoint: eight-feature geological configuration S6/S2, D3/D1a, P3/P4, T1b1/T1c4 retains 30,380 cells and 25 positives with complete feature coverage. Expanded baseline zero scores fall from 29,319 to 28,040; west AUC rises 0.499 to 0.581 and east AUC falls 0.773 to 0.761. Expanded logistic and bagged models remain unstable. Expanded geological baseline is selected as a development serving ranking, pending owner review; Phase 2 API/UI/analyst remain unstarted. Evidence: `docs/phases/p1/phase-b3/` and `data/processed/phase-b3/phase_b3_cells.parquet.dvc`.

- 2026-12-03 Phase 1B review checkpoint: full input-raster footprint yields 30,380 cells, 27 covered IOCG records and 25 positive cells across 12 positive-bearing blocks. Four selected geological proxies form a frozen table. Multiplicative baseline zeroes 29,319 cells including 19 positives. Regional logistic AUC is 0.447 west / 0.474 east; bagged logistic 0.595 / 0.774. See `docs/phases/p1/phase-b2/PHASE1B_REPORT.md` and `results/validation_summary.json` for full shared-support metrics. Two notebooks executed. Dataset, baseline, predictions and folds have DVC pointers in local cache, no remote. This entry supersedes historical Phase 1B gates below; API/UI/analyst still await review.

- 2026-12-03 Phase B2 authorized and in progress. Reviewer decisions supplied verbatim by the owner:

1. "Use the full study area covered by the input rasters, not just the TISA polygon, so the Ernest Henry-type deposits are included. Note your footprint choice and the deposit counts in your report."

2. "Yes. GA's input and proxy rasters are fair to use as features; only GA's component and final prospectivity maps are excluded. If you think any input layer may carry deposit knowledge, flag it and explain how you handled it."

  This supersedes historical training gates below. See `docs/phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md`. Production API/UI/analyst work remains outside scope.

- 2026-12-03 workbook EDA: `notebooks/Australian_Mineral_Deposits_EDA.ipynb` now reads `data/raw/149917_01_1.xlsx` directly and links to the guide's download section. Its 41 code cells executed in the project Python 3.13 environment with Polars 2.2.0 and zero stored errors; source SHA-256 is `615c5d1c6d3e45761efd427f0123b191c483c32e7f63b167f16acb2e07265aca`. The embedded workbook was removed. This is exploratory analysis only; Phase 1B training remains gated.

- 2026-12-03 Phase B1 planning: engineering closure rebuilt the Phase 1A reference with unchanged main Parquet hash; ten tests pass and `uv run dvc status` reports up to date for locally cached derived data. The single extraction configuration still grants no training permission. Regional brief-box coverage analysis proposes 30,380 5 km cells (759,500 km2), with 27 IOCG records in 25 unique cells across 12 positive-bearing 50 km blocks; the supplied polygon has 17,830 cells, 16 records and 14 unique positive cells across four blocks. The regional rule requires valid S6/D3/P3/T1b1 area means and 25 sampled valid locations per cell; it is sampled support, not exact full-area coverage. See `docs/phases/p1/phase-b1/PHASE1B_PLAN.md` and `FOOTPRINT_COMPARISON.md`. The proposed core S6/D3/P3/T1b1 eligibility is risk-based and still requires owner approval. No real-data model fitted, no remote DVC store, and Phase 1B modelling remains gated.

- 2026-12-02 final verification: NOT READY for Phase 1B. See `docs/phases/p1/phase-a2/docs/PHASE1A_FINAL_REPORT.md`. Reference table unchanged (17,830 cells, four provisional features, 14 positives); five expert maps now isolated in comparison Parquet. Nine tests pass; build 33.76 s / 887,640 KiB peak RSS. All ten Ernest Henry records have valid input pixels but are excluded by the stepped polygon. Criterion review: 29 unresolved, two excluded; no approved training features. Four adjacent positive blocks contain 1/4/1/8 positives. Fractional coverage and all-candidate grid statistics remain unfinished. This entry supersedes older path/status references below.

- Phase: 1A / provisional real-data table built on 2026-12-02; Phase 1B model training remains approval-gated
- Last verified run: `python scripts/inspect_data.py` regenerated the 43-row inventory; Phase 1A built a provisional real table; on 2026-12-02 the integrated repository passed seven Phase 1A unit tests and re-executed all four teaching notebooks without `--allow-errors` or stored exceptions. See the latest WORK_LOG entry.
- Raw files / paths: ZIP `data/raw/zip/130587_00_1.zip`; extracted `data/raw/TISA_IOCG_Prospectivity/`; labels `data/raw/149917_01_1.xlsx`
- Local environment and versions: GDAL CLI 3.12.2; Python 3.13 project environment with Polars 2.2.0, Rasterio 1.5.2/GDAL 3.12.2, Pyogrio 0.13.0, GeoPandas 1.2.0, PyProj 3.8.0, notebook execution tools
- Inventory: VERIFIED_LOCAL inventory has 1,008 archive/support members, 31 documented input criteria plus `Blank_raster` with unknown semantics, 10 GA comparison rasters and one readable Shapefile mask; see `docs/data/archive/inventory.json` and `docs/phases/p0/audit/FEATURE_ELIGIBILITY.md`.
- Label count / footprint / grid: VERIFIED_LOCAL 1,094 named -> 1,069 numeric -> 178 brief-bounds -> 29 exact IOCG group (19 Tennant Creek-type, 10 Ernest Henry-type) -> 16 inside assumed focus polygon -> 14 unique positive 5 km cells. Grid has 17,830 cells in EPSG:3577. Workbook datum and focus-area modelling semantics remain unverified assumptions.
- Raster access / NoData: VERIFIED_LOCAL system GDAL 3.12.2 reads an absolute FileGDB URI and extracted a 256 by 256 `D3_norm_int` window with values 516..658. Rasterio 1.5.2 does not register OpenFileGDB, so it uses only bounded GDAL-to-temporary-GeoTIFF bridging or supplied TIFFs. Input TIFF NoData is 2147483647, `Blank_raster` NoData is 127, and zero is observed data. The TIFF and FileGDB grids differ by one row/column and a slight offset, so they cannot be mixed without explicit alignment.
- Feature allowlist / exclusions: Phase 1A provisionally extracts S6/D3/P3/T1b1 geophysical assessment inputs, one per S/D/P/T component; all 17,830 selected cells have valid values in these four TIFFs. The Phase 0 audit found local criterion descriptions for 31 layers and a 2019 paper statement that known deposits were omitted from map calculation, while `P2a/P2b` criterion design cites known IOCG positions. Normalization alone is not leakage proof; source-level independence remains unverified. No feature is yet cleared for Phase 1B training. GA outputs are comparison-only; deposit attributes/locations are label-only. See `docs/phases/p0/audit/FEATURE_ELIGIBILITY.md` and `docs/phases/p1/phase-a1/docs/PHASE_1A_REPORT.md`.
- Resource usage / runtime: Phase 1A real-data build took 17.84 seconds wall time with 868,544 KiB peak RSS and a 318,057-byte main Parquet. Extracted raw directory was 4.8 GB; four prior bounded notebooks executed in about 27 seconds.
- Notebook status: all four teaching notebooks ran with zero stored exceptions. The bounded mask demo now has 342 origin-aligned intersecting cells; notebook 3 now explains a held-out synthetic cell and uses fold-local AUC/capture/success curves. Its pooled OOF AUC 0.801 is a cross-fold score-scale diagnostic. Phase 1A has a provisional real feature table, but no approved training table, real score, target or model metric exists.
- Decisions: Phase 1A uses a 5 km EPSG:3577 grid with `(0,0)` origin and a provisional focus-polygon footprint. The teaching notebook uses a congruent 5 km lattice with `(-2500000,-2500000)` origin but different ID strings; real joins must use Phase 1A IDs. Polars-first and project-local dependencies remain in use. No Phase 1B model training is authorized.
- Risks: workbook datum, focus-polygon semantics, parent-source provenance and criterion-design leakage, sparse positives, missing-data bias, raster alignment, cross-fold score comparability, CRS correctness and 8 GB resource budget.
- Blockers / open questions: establish the Appendix A coordinate datum and authorised IOCG class expansion; confirm whether the readable focus-area polygon is the required modelling mask; resolve source-by-source proxy label independence before training.
- Next checkpoint: owner reviews `docs/phases/p1/phase-b1/PHASE1B_PLAN.md` and approves or declines the proposed footprint and eligibility decisions before Phase 1B modelling.

When editing this section: include date, evidence paths, concise change and status (verified/inferred/blocked). Append the corresponding work-log entry. Do not change the stable objective or scientific rules to fit observed results.


- 2026-12-05 organization verification: the complete raw-data pipeline and copied runtime
  bundle passed fresh API validation; final active build `organized-final-20261205` retains
  scientific version `phase-b3-v1`. 117 Python tests plus 7 subtests and 175 frontend tests
  passed; all source formatting/lint and production builds passed. Cached rerun reused
  eight stages and rechecked API/analyst. 9/0/1 analyst acceptance with 0 LLM answers remains
  explicit. Docker runtime, browser rendering and live-provider acceptance remain pending
  local verification. Current authority: `docs/engineering/VERIFICATION.md`; setup and sync
  prompts are under `.agents/prompt/`. Original source bytes remain recoverable.

- 2026-12-05: P1/P2 — Map intelligence extends the existing E2 product without changing the
  scientific contract. Implementation and fixture checks complete; production/locked-build
  verification blocked pending local checks. See `docs/product-next/p12/RELEASE.md`.

- 2026-12-05: P3/P4 — Explain and candidate review extends the existing E2 product without
  changing the scientific contract. Implementation and fixture checks complete;
  production/locked-build verification blocked pending local checks. See
  `docs/product-next/p34/RELEASE.md`.

- 2026-12-06 P12/P34 local verification: preserved the unchanged `phase-b3-v1` /
  `20261205T091553703264Z` serving bundle; Python, Ruff, locked frontend, snapshot integration,
  real OpenLayers P12/P34, guide/pin/retry interactions, and production build checks passed.
  Real guide invalidation now restores prior filter; zoom has accessible names. DVC CLI and
  containerized Docker acceptance remain explicitly blocked, not passed; no production scientific
  or live-provider validation is claimed. Evidence:
  `docs/product-next/local-verification/20261206-p34/README.md`.

- 2026-12-09 main merge: integrated remote `main` into the P12/P34 feature branch.
  The merged product retains the P12/P34 map and candidate workflows alongside the
  newer Analyst interface, server-configured Groq provider, quality hooks and showcase.
  Local Python, Ruff, frontend, snapshot integration and build checks passed. The
  existing E2 snapshot and scientific model remain unchanged; no new scientific
  validation or live-provider acceptance is claimed.
