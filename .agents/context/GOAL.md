# GOAL.md - GeoMine mineral prospectivity prototype

## Stable project objective (change only with explicit owner approval)

Build a reproducible, explainable, CPU-friendly IOCG mineral prospectivity prototype for the Tennant Creek-Mount Isa region of northern Australia. An exploration geologist needs to know where to explore next, why a cell ranks high or low, how much to trust the result, and what the data can answer in plain language. A score is a relative ranking, not a probability of an orebody, a reserve estimate, or proof of discovery.

**Track:** AI/ML (proposed; confirm in final README). **Current phase:** Phase 0, discovery and education. **Owner environment:** 8 GB RAM WSL/Linux laptop, CPU, no paid services. The brief's reference is 16 GB RAM, about 25-30 focused hours over seven days, full pipeline under 30 minutes on that reference machine. Do not promise that performance on 8 GB before measurement. Prefer correctness and an honest smaller working prototype over stretch goals.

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

- Phase: 1A / provisional real-data table built on 2026-12-02; Phase 1B model training remains approval-gated
- Last verified run: `python scripts/inspect_data.py` regenerated the 43-row inventory; the four clean-kernel notebooks were re-executed without `--allow-errors` on 2026-12-02; see `docs/data/` and `notebooks/`
- Raw files / paths: ZIP `data/raw/zip/130587_00_1.zip`; extracted `data/raw/TISA_IOCG_Prospectivity/`; labels `data/raw/149917_01_1.xlsx`
- Local environment and versions: GDAL CLI 3.12.2; Python 3.13 project environment with Polars 2.2.0, Rasterio 1.5.2/GDAL 3.12.2, Pyogrio 0.13.0, GeoPandas 1.2.0, PyProj 3.8.0, notebook execution tools
- Inventory: VERIFIED_LOCAL inventory has 1,008 archive/support members, 32 assessment mappable-proxy rasters, 10 GA comparison rasters and one readable Shapefile mask; see `docs/data/archive/inventory.json`.
- Label count / footprint / grid: VERIFIED_LOCAL 1,094 named -> 1,069 numeric -> 178 brief-bounds -> 29 exact IOCG group (19 Tennant Creek-type, 10 Ernest Henry-type) -> 16 inside assumed focus polygon -> 14 unique positive 5 km cells. Grid has 17,830 cells in EPSG:3577. Workbook datum and focus-area modelling semantics remain unverified assumptions.
- Raster access / NoData: VERIFIED_LOCAL system GDAL 3.12.2 reads an absolute FileGDB URI and extracted a 256 by 256 `D3_norm_int` window with values 516..658. Rasterio 1.5.2 does not register OpenFileGDB, so it uses only bounded GDAL-to-temporary-GeoTIFF bridging or supplied TIFFs. Input TIFF NoData is 2147483647, `Blank_raster` NoData is 127, and zero is observed data. The TIFF and FileGDB grids differ by one row/column and a slight offset, so they cannot be mixed without explicit alignment.
- Feature allowlist / exclusions: Phase 1A provisionally extracts S6/D3/P3/T1b1 geophysical assessment inputs, one per S/D/P/T component; all 17,830 cells have valid values in these four TIFFs. Their label independence remains unverified, so they are not yet cleared for Phase 1B modelling. Other inputs remain excluded pending provenance; GA outputs are comparison-only; deposit attributes/locations are label-only. See `docs/data/imgs/phase1a/phase1a_feature_allowlist.json` and `docs/data/docs/5_PHASE_1A_REPORT.md`.
- Resource usage / runtime: Phase 1A real-data build took 17.84 seconds wall time with 868,544 KiB peak RSS and a 318,057-byte main Parquet. Extracted raw directory was 4.8 GB; four prior bounded notebooks executed in about 27 seconds.
- Notebook status: `0_basic`, `1_geospatial_data_exploration`, `2_spatial_grid_and_feature_engineering`, and `3_mineral_prospectivity_model` ran with zero output errors. They show real bounded pixels, a mask/grid spatial join and a small synthetic spatial ML table. Synthetic-only baseline, logistic, spatial-CV, AUC, capture and explanation results are not real validation results; no valid real feature table, score or target exists.
- Decisions: start with a 5 km EPSG:3577 exploratory grid after approval; Polars-first; two specialised roles plus coordinator used; project-local Phase 0 dependencies pinned; no production implementation.
- Risks: workbook datum, candidate-mask semantics, proxy provenance/leakage, sparse positives, missing-data bias, CRS correctness, and 8 GB resource budget.
- Blockers / open questions: establish the Appendix A coordinate datum and authorised IOCG class expansion; confirm whether the readable focus-area polygon is the required modelling mask; resolve source-by-source proxy label independence before training.
- Next checkpoint: owner reviews `docs/data/docs/5_PHASE_1A_REPORT.md` and approves or declines Phase 1B modelling after provenance and datum review.

When editing this section: include date, evidence paths, concise change and status (verified/inferred/blocked). Append the corresponding work-log entry. Do not change the stable objective or scientific rules to fit observed results.
