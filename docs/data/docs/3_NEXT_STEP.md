# Current checkpoint: Phase 1B review

The owner authorized modelling through `.agents/prompts/p1/04-prompt-phase-b2.md`. See [scientific decisions](../../phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md) and the Phase 1B report for the current handoff. Review spatial performance, zero-veto failures, sparse positives and target limitations before authorizing API, UI or analyst development. Earlier planning below is historical and does not reimpose the superseded feature/footprint gate.

# GeoMine Phase 0 handoff and Phase 1 proposal

Status: Phase 0.5 data access resolution and practical learning is complete as far as local evidence permits. This is an approval-gated plan, not authorisation to begin production development.

## 1. Executive summary

The supplied sources are locally present and structurally usable, but not yet eligible for a prospectivity model. `data/raw/zip/130587_00_1.zip` is 102,321,657 bytes with 1,008 members and 5,293,311,299 uncompressed member bytes. Its extracted directory is 4.8 GB. It contains two File Geodatabases, a criteria workbook and a metadata DOCX. `data/raw/149917_01_1.xlsx` is 1,052,874 bytes.

GDAL 3.12.2 reads metadata for 32 `IOCG_Input_Data.gdb` rasters and 10 `IOCG_Prospectivity.gdb` GA assessment rasters. An absolute resolved FileGDB subdataset URI and bounded `gdal_translate -srcwin` read successfully returned real `D3_norm_int` pixels, 516 through 658, without reading a stack. The input rasters are Int32, 10,464 by 9,006 pixels, EPSG:4283, with an approximately 0.000833333 degree grid and rectangular extent 132.79468 to 141.51468 E and -21.69049 to -14.18549 N. Rasterio 1.5.2 cannot directly open that FileGDB because its driver registry lacks OpenFileGDB, but it can read a bounded GDAL-produced temporary TIFF and supplied TIFF counterparts. The criteria workbook and local metadata statement identify the inputs as assessment mappable proxies with documented buffers/cut-offs. Normalisation alone does not prove leakage, but label independence has not been demonstrated. The feature allowlist is therefore empty.

The separate GA outputs, including `IOCG_Final` and GA component maps, are comparison-only. The FileGDB `TISA_Investigation_Area` copy is CDF-unreadable, but its supplied Shapefile counterpart is readable: one EPSG:4283 polygon, 133.5..141 E and -21..-15 N, labelled `Minerals FutureX focus area`. It is a candidate mask, not yet an approved modelling-mask rule. The workbook datum is also unverified. These facts block valid real point-to-grid snapping and mask filtering.

The workbook does support a reproducible provisional label funnel: 1,094 named records, 1,069 numeric-coordinate records, 178 within the brief rectangle, and 29 exact `Iron oxide copper-gold` group records, split into 19 Tennant Creek-type and 10 Ernest Henry-type records. These are records, not positive cells.

Start with these artifacts:

- [Data dictionary](1_DATA_DICTONARY.md), [introduction](2_DATA_INTRO.md), and the machine-readable [inventory](../archive/inventory.json).
- [Inspection script](../../../scripts/inspect_data.py), which re-runs metadata collection without copying rasters.
- [Sample manifest](../../../data/samples/phase0_sample_manifest.json), which records `REAL_DATA_BLOCKED_SYNTHETIC_TEACHING_READY` and distinguishes the real-data gate from the synthetic teaching table.
- [Notebooks](../../../notebooks/0_basic.ipynb) through [model mechanics](../../../notebooks/3_mineral_prospectivity_model.ipynb). All ran cleanly without `--allow-errors`. They contain real bounded raster access and projected-mask demonstrations. Notebook 3's geometric-mean baseline, logistic model, 50 km GroupKFold, AUC, capture, success curve and logit explanation use synthetic data only.

Local resource observations: 7.0 GiB available RAM at preflight, 713 GB free disk, 6 CPUs, 4.8 GB extracted raw data, and a subsequent clean four-notebook run within the bounded teaching workload. The full feature-pipeline budget is unknown until the mask and approved features are established. No real model metrics, targets, or scores exist. The synthetic teaching output has fold-local AUCs 0.966 to 0.994. Its pooled out-of-fold AUC 0.801 and capture at 5/10/20% of 0.25/0.25/0.25 mix scores from separately fitted fold models and are cross-fold comparability diagnostics, not GA validation results.

## 2. Current repository audit

The repository currently has a minimal `src/` package, a `pyproject.toml`, an `uv.lock`, raw data under `data/raw/`, a preservation ZIP, the two assignment PDFs, and `scripts/unzip_raw.py`. There is no production ETL, API, UI, test suite, report, model artifact, or deployment configuration. This is appropriate for Phase 0.

The project-local environment now pins the direct Phase 0 requirements for Polars, GeoPandas/Pyogrio/Rasterio/PyProj, OpenPyXL, notebook execution, Matplotlib, PyArrow, and scikit-learn. `uv sync` is the setup command. The local GDAL CLI is 3.12.2; Rasterio uses GDAL 3.12.2 too. OpenFileGDB reads raster metadata, but the CDF vector layer remains inaccessible. This is a driver limitation, not evidence that no vector content exists.

`.gitignore` continues to exclude raw data and PDFs. It now admits only the small, reproducible Phase 0 sample manifest under `data/samples/`. For Phase 1, retain raw ZIPs, whole `.gdb` directories, caches, generated full rasters, serialized models, coverage reports, notebook checkpoints, and secrets as ignored. Keep source, tests, schemas, small manifests, inventories, documentation, lockfiles, and lightweight deterministic fixtures tracked. Do not move or rename raw data without approval.

Recommended future layout, proposed only:

```text
src/geomine_iocg_prospectivity/
  inventory.py  labels.py  grid.py  features.py  validation.py  scoring.py
  contracts.py  api.py
tests/
data/raw/  data/processed/  data/samples/
reports/  eval/
```

The notebooks should remain educational and call small, tested functions once those modules exist. They should not become the production pipeline.

## 3. Candidate architecture and resource plan

```mermaid
flowchart LR
  R[raw GA ZIP and labels] --> I[read-only inventory and provenance gate]
  I --> L[EPSG:3577 grid and deduplicated labels]
  I --> F[approved feature extraction and coverage flags]
  L --> M[baseline plus PU-aware ML and spatial CV]
  F --> M
  M --> E[faithful explanations and precomputed scores]
  E --> A[typed API]
  A --> U[map and grounded analyst]
  G[GA potential maps] -. comparison only .-> M
```

The lean defensible stack is Python, GDAL/OpenFileGDB for access, Rasterio/Pyogrio/GeoPandas/Shapely/PyProj at spatial interfaces, Polars plus Parquet for cell tables, scikit-learn for regularised logistic regression and grouped spatial validation, FastAPI plus Pydantic for the future API, and a small local map client. Keep original raw paths in a manifest and have one command invoke independently testable modules.

Use EPSG:3577 with a documented stable origin and 5 km square cells first. A 5 km grid reduces cells, raster IO, and sparse-positive instability; it also gives several cells within a 50 km validation block. A 2 km grid can approach the brief's roughly 330,000 cells, improving spatial detail but increasing window aggregation, disk writes, leakage risk, and the chance that positives occupy neighbouring cells. Reconsider 2 km only after measuring the approved 5 km pipeline and confirming enough positive cells and spatial blocks.

Initial resource guardrails: process one raster/window at a time, use 512 to 2,048 pixel windows and one worker, write compact Parquet, calculate statistics from bounded windows, and retain explicit coverage columns. Before a full 5 km run, measure a representative raster's time and peak RSS, multiply cautiously by the approved feature count, and abort before free memory approaches 1 GiB. Do not assert the brief's under-30-minute target until measured on the intended hardware.

## 4. Prioritised Phase 1 plan

| Stage | MUST task and output | Acceptance test | Estimate and risks | Fallback |
| --- | --- | --- | --- | --- |
| 1. Evidence gate | Establish workbook datum and authorised class expansion; decide whether the readable `TISA_Investigation_Area.shp` focus polygon is the modelling mask; decide whether each assessment-derived proxy is label-independent enough to allow. Write an allowlist decision record. | Every feature has source, units, component, raw-versus-derived status, NoData semantics, and explicit eligibility. Datum and mask have direct evidence. | 2-4 h. Main risk is inconclusive provenance or no explicit mask decision. | Keep the allowlist empty and ask the owner/GA rather than infer from names or `Blank_raster`. |
| 2. Labels and grid | Implement tested EPSG:3577 grid, projection, mask intersection, point snap, and `cell_id`. Generate a label-filter report. | Counts progress named -> numeric -> study bounds -> verified IOCG -> valid mask -> unique cells; no coordinate imputation; all IDs unique and positive cells are deduplicated. | 2-3 h. Risk: too few valid positives or datum ambiguity. | Retain the provisional counts and block modelling. |
| 3. Features | Implement a one-command bounded feature build for only allowlisted layers. Use appropriate continuous/categorical resampling and fault distances, never deposit distances. Emit coverage flags and a Parquet manifest. | CRS, grid alignment, finite values, units, NoData, coverage, and no duplicate cell IDs verified; a fixture tests one feature per component. | 4-6 h. Risk: raster CDF access, NoData, memory. | Limit to a documented representative region while preserving the full-region contract. |
| 4. Baseline and ML | Build a four-component 0-1 baseline and a regularised PU-aware logistic model only when every component has a real approved proxy. | Baseline decomposition is mathematically exact; no GA output/deposit-derived predictor; imputation/scaling fit in training folds only. | 3-4 h. Risk: incomplete components or sparse positives. | Demonstrate mechanics separately and label the full baseline blocked. |
| 5. Spatial validation | Create >=50 km group blocks before fitting. Report per-fold positives and AUC against unlabelled/background, capture at 5/10/20% valid equal-area cells, held-out deposit count, success-rate curve, and GA comparison on identical valid cells. | Tests forbid random headline CV, test-fold preprocessing, overlapping groups, and undefined metrics for one-class folds. | 3-4 h. Risk: too few positive blocks. | Report spatial validation as blocked, never substitute random CV. |
| 6. Explanations and scores | Produce coverage-aware score grid, percentile, components, and exact model/baseline contributions. Apply distance to known deposits only after scoring for greenfield filtering. | Contribution-sum test and score-reproduction test pass; scores are called rankings, not probabilities. | 2-3 h. Risk: incomplete coverage. | Expose low-confidence coverage and defer targets. |
| 7. Product boundary | Add typed FastAPI endpoints, map, grounded analyst, tests, report, README, demo, and AI-usage record after the science gates pass. | `/health`, `/meta`, `/cell`, `/explain`, `/targets`, `/layers/...`, and `/ask` follow the brief; analyst evaluation passes all ten questions and every number comes from a tool result. | 6-9 h. Risk: scope against 25-30 hours. | Prioritise a local API, simple map, and reproducible evaluation over deployment or polish. |

MUST gates before any headline result: non-empty approved feature allowlist, verified label datum and mask, four supported components, no GA assessment output as feature, no known-deposit-derived feature, fold-local preprocessing, and >=50 km spatial groups. Stretch only after these: 2 km grid, caching, uncertainty, calibration, ablations, latency tuning, CI, mobile UX, and hosted deployment.

## 5. Owner decisions and learning checklist

Decide whether to approve Phase 1 evidence resolution. The recommended next action is: review `1_DATA_DICTONARY.md`, then approve a targeted provenance, datum and mask-semantics investigation. Do not commence Phase 1 implementation until this approval.

Before approval, review: EPSG:4283 versus EPSG:3577, affine raster transforms and NoData, positive-unlabelled labels, spatial block validation, equal-area capture, and the distinction between GA comparison maps and independent proxy evidence.

Open questions for the owner or GA:

1. Which document establishes the Appendix A coordinate datum and the permitted IOCG class expansion?
2. Are the named `_norm_int` criterion rasters independent input evidence or already expert-assessment transformations that may encode label knowledge?
3. Does the readable `TISA_Investigation_Area.shp` polygon labelled `Minerals FutureX focus area` define the required modelling footprint?
4. Which source-level provenance establishes that each assessment mappable proxy can be used independently of historical deposit knowledge?

No Phase 1 pipeline, API, UI, LLM integration, deployment, model, score, target, or headline metric has been built in this phase.
