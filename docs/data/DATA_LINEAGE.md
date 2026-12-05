# Dataset lineage and versioning

This map describes the data currently present in `data/`. “Creating stage” means the stage that first supplied or generated the dataset, not the stage that later inspected it. Evidence is local unless noted. See `.agents/context/WORK_LOG.md` and the linked manifests/reports for detailed run history.

## Dataset map

| Path | Contents / role | Creating stage | Lineage evidence and status |
|---|---|---|---|
| `data/raw/zip/130587_00_1.zip` | Preserved Geoscience Australia IOCG assessment archive | Supplied source data, before repository analysis | VERIFIED_LOCAL: archive inventory and source catalogue are documented in `docs/data/archive/inventory.json` and `docs/data/archive/GEOMINE_DATASET_GUIDE.md`. Official source: https://pid.geoscience.gov.au/dataset/ga/130587 |
| `data/raw/TISA_IOCG_Prospectivity/` | Extracted assessment rasters, FileGDB, mask, criteria workbook and metadata | Raw-data acquisition/extraction stage (Phase 0 setup) | VERIFIED_LOCAL: files correspond to the supplied archive; extraction procedure/revision is not fully recorded, so exact creation run is UNVERIFIED. Preserve the entire directory and internal `.gdb` names. |
| `data/raw/149917_01_1.xlsx` | GA major Australian deposits workbook used as a candidate label source | Supplied source data, before repository analysis | VERIFIED_LOCAL: recorded in Phase 0 inventory and Phase 1A manifest. Official source: https://pid.geoscience.gov.au/dataset/ga/149917 |
| `data/samples/synthetic_spatial_ml.parquet` | Small synthetic table for teaching spatial ML mechanics; not GA evidence | Phase 0 education/notebook stage | VERIFIED_LOCAL: `data/samples/phase0_sample_manifest.json` explicitly labels it synthetic and discloses its teaching purpose. It is generated, but the manifest does not identify a deterministic generator command/code revision: exact reproduction lineage is UNVERIFIED. |
| `data/processed/phase-1a/phase1a_cells.parquet` | Provisional 5 km EPSG:3577 real-data feature and label table | Phase 1A provisional extraction stage | VERIFIED_LOCAL: `data/processed/phase-1a/phase1a_manifest.json`, `data/processed/phase-1a/phase1a_schema.json`, `docs/phases/p1/phase-a2/docs/PHASE1A_FINAL_REPORT.md`; build module `src/geomine_iocg_prospectivity/phase1a.py`. The table is provisional, not approved training data. |
| `data/processed/phase-1a/phase1a_deposit_audit.parquet`, `phase1a_footprint_audit.parquet`, `phase1a_spatial_verification.json` | Phase 1A label, footprint and spatial audit outputs | Phase 1A extraction and separate verification stages | VERIFIED_LOCAL: the builder manifest records the deposit audit; `scripts/verify_phase1a_spatial.py` produces the footprint audit and spatial verification JSON. |
| `data/processed/phase-1a/phase1a_expert_comparison.parquet`, `phase1a_expert_schema.json` | Five GA expert potential maps isolated for comparison | Phase 1A comparison extraction stage | VERIFIED_LOCAL: manifest and schema identify comparison outputs; these maps are not model features or labels. |

`data/processed/phase-1a/phase1a_manifest.json` lists the five outputs produced by the Phase 1A builder, with sizes and SHA-256 hashes, plus input file hashes and build configuration. The spatial verification files are produced separately by `scripts/verify_phase1a_spatial.py`. `data/processed/phase-1a/phase1a_schema.json` describes the provisional cell table. The sample manifest predates Phase 1A and its `real_table_path: null` status is historical; it must not be treated as current Phase 1A status.

## Current DVC status

DVC 3.67.1 is a project dependency. Thirteen Parquet datasets currently have DVC pointers: four Phase 1A outputs, six Phase 1B outputs, the Phase B3 cell table, the Phase 2 distance table and the synthetic teaching sample. Their `.dvc` pointer files are intended for Git; the contents are in the local `.dvc/cache`. `data/raw/` remains excluded and untouched. The JSON manifests and schemas remain Git-tracked.

No shared DVC remote is configured. The local cache provides version storage on this machine, but does not back up or share dataset contents and a clean checkout on another machine cannot retrieve them until a remote is configured and the data is pushed. Set up a remote with adequate capacity before tracking large raw data; do not add the approximately 4.9 GB raw tree to a local cache without considering the extra storage. Verify changes with `uv run dvc status`; use `uv run dvc add <path>` for new datasets and commit the resulting pointer files alongside their manifests.

### Clean-checkout recovery without paid storage

The five tracked Parquet files cannot be pulled from a fresh checkout until a DVC remote contains their objects. To regenerate the Phase 1A files, obtain the two GA source downloads named in `.agents/context/GOAL.md` and extract the assessment archive to the paths documented in `data/raw/README.md`, preserving its internal names. Use the repository lockfile, then run from the repository root:

```sh
uv sync --frozen
OMP_NUM_THREADS=1 POLARS_MAX_THREADS=2 uv run python -m geomine_iocg_prospectivity.phase1a
OPENBLAS_NUM_THREADS=1 POLARS_MAX_THREADS=2 uv run python scripts/verify_phase1a_spatial.py
OPENBLAS_NUM_THREADS=1 POLARS_MAX_THREADS=2 uv run python scripts/phase1a_quality.py
uv run dvc status
```

The build writes the five files listed in `phase1a_manifest.json`; the spatial script writes the footprint audit and verification JSON. Compare the manifest's input hashes with the acquired sources and output hashes with the regenerated files. The code hash identifies the exact builder source. A changed source, dependency version or code revision can change Parquet bytes; inspect the discrepancy before running `uv run dvc add` to update a pointer. The separate synthetic teaching sample has no deterministic regeneration command and still requires its cached DVC object or a future reproducible generator. No remote or cross-machine DVC retrieval is claimed.

## Required record for future datasets

For every new or changed dataset, record:

- path, purpose, format, size, and whether it is source, derived, synthetic, or comparison-only;
- creating phase/stage and producing command or script entry point;
- Git revision, input paths and DVC versions (or SHA-256 hashes until DVC is active), parameters, and relevant CRS/units/NoData semantics;
- manifest/schema and verification result, including DVC status once configured.

Unknown provenance stays marked UNVERIFIED. Do not silently upgrade a provisional table to an approved modelling dataset.

## Phase 1B frozen modelling dataset (2026-12-03)

VERIFIED_LOCAL: `python -m geomine_iocg_prospectivity.phase1b_dataset` creates `data/processed/phase-1b/phase1b_cells.parquet`, `phase1b_deposit_audit.parquet`, and `phase1b_expert_comparison.parquet`; accompanying `phase1b_manifest.json`, `phase1b_schema.json` and `phase1b_expert_schema.json` identify source hashes, configuration, builder and coverage-helper hashes, extent geometry metadata and output hashes. The full union of all 31 input raster extents is the candidate footprint, without a brief-rectangle or TISA clip. Retained cells have valid area means and all 25 nearest-neighbour 1 km subcell samples in the four predeclared core criteria. This sampled coverage rule is not exact full-area support. Original Phase 1A TISA products and datum sensitivity outputs remain intact.

The frozen result contains 30,380 equal-area 5 km cells, 25 positive cells from 27 covered records (17 Tennant Creek-type and ten Ernest Henry-type), across 12 positive-bearing 50 km blocks. Other cells are unlabelled. GDA94 remains a provisional workbook datum. The audit retains all numeric-coordinate IOCG workbook records, including outside-footprint records; `in_modelling_coverage` identifies the selected population. Feature selection and all 31 criterion decisions are in `docs/phases/p1/phase-b2/feature_eligibility.json`. GA assessment outputs are comparison-only. Three new Parquet pointers use the existing local DVC cache; no shared remote or cross-machine retrieval is claimed. Raw sources remain unchanged.

## Phase 1B scoring and validation artifacts (2026-12-03)

VERIFIED_LOCAL: `python -m geomine_iocg_prospectivity.baseline` reads the frozen `phase1b_cells.parquet`, divides S6/D3/P3/T1b1 by 1000 and writes `phase1b_baseline.parquet` with four component scores and the equal-weight geometric score. `python -m geomine_iocg_prospectivity.spatial_ml` reads the frozen cells, baseline and comparison Parquets, then writes `phase1b_predictions.parquet` and `phase1b_folds.parquet`. These three files have DVC pointers in the local cache. The [Phase 1B report](../phases/p1/phase-b2/PHASE1B_REPORT.md) and `results/validation_summary.json` record the actual model settings, source hashes, seed, folds and results. The model pickle, metrics CSVs, figures and target CSV are phase report artifacts in Git. They are derived from Phase 1B data, not raw inputs. No shared DVC remote is configured, so `dvc status` verifies only local state.

## Phase 1B.5 exploratory artifact (2026-12-04)

VERIFIED_LOCAL: `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 POLARS_MAX_THREADS=2 uv run python -m geomine_iocg_prospectivity.phase_b3` creates `data/processed/phase-b3/phase_b3_cells.parquet` using the frozen Phase 1B cell, baseline and GA comparison Parquets plus four additional GA input TIFFs. The versioned configuration, producing code, input/output hashes, coverage, parameters and results are in `docs/phases/p1/phase-b3/feature_config_v1.json` and `results/manifest.json`. The Parquet has a DVC pointer in the existing local cache; no shared remote exists. The selected serving ranking is the expanded geological baseline. The bagged model pickle is an exploratory comparison artifact, not the selected ranking. Original Phase 1B artifacts and raw sources remain intact.

The 2026-12-04 organization moved Phase 1A, Phase 1B and B3 outputs into phase folders without changing Parquet content or DVC object hashes. Original Phase 1A and Phase 1B manifests retain flat `data/processed/<name>` output keys as historical records; use the folder map in `data/processed/README.md` for current paths. The regenerated B3 manifest uses current paths.

## Phase 2 post-score distance artifact (2026-12-04)

VERIFIED_LOCAL: `data/processed/phase-b3/phase_b3_deposit_distances.parquet` was created for Phase 2 by `uv run python scripts/build_phase2_distances.py` at recorded producer revision `8a7ea92c2178a5d6ee83afd91c79599636dcc7cc`. The [distance manifest](../../data/processed/phase-b3/phase2_distance_manifest.json) records script and serving-contract hashes, the frozen B3 Parquet SHA-256 `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a`, the workbook SHA-256 `615c5d1c6d3e45761efd427f0123b191c483c32e7f63b167f16acb2e07265aca`, output hash, row count, two-column schema, algorithm and coordinate assumptions. Its DVC pointer is `data/processed/phase-b3/phase_b3_deposit_distances.parquet.dvc`; the local cache is the only configured storage.

The output gives a nearest Euclidean distance in EPSG:3577 metres from each of 30,380 serving-cell centroids to any of 1,069 coordinate-valid workbook deposit records across commodities. It is a post-score greenfield exclusion filter and must not enter any predictor or geological explanation. Workbook coordinates are provisionally interpreted as GDA94 / EPSG:4283; that datum is UNVERIFIED. On a clean machine, obtain the original workbook and B3 artifact as described above, regenerate the distance file with the producer command, and compare its hash with the manifest before changing its DVC pointer. No shared DVC remote or cross-machine pull is claimed.

## Phase 3 Inspect V3 snapshot and frontend assets (2026-12-05)

VERIFIED_LOCAL: the Inspect V3 frontend reads an exported offline snapshot, not the Parquets. The snapshot at `frontend/public/snapshot/` contains 345 files: `metadata.json`, `grid.json`, `deposits.geojson`, `positive-cells.geojson`, `targets.json`, `geometry-fixtures.json`, `manifest.json` and 338 bounded explanation chunks. Its `manifest.json` records 344 output hashes and the hashes of seven canonical inputs and four code files. All recorded hashes match the local canonical files; `tests/test_snapshot.py` verifies them and compares every exported explanation with `explain_cell`.

The snapshot inputs are the unchanged Phase B3 serving table `data/processed/phase-b3/phase_b3_cells.parquet` (SHA-256 `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a`), the Phase 1B IOCG audit `data/processed/phase-1b/phase1b_deposit_audit.parquet` (`49ec65c8a09392eaf5f089b3196cd24215ff50dc49fec589544f57d0b625ff52`), the versioned B3 feature configuration and results manifest/metrics/targets, and `data/processed/phase-1b/phase1b_manifest.json`. The separate Phase 2 distance artifact `data/processed/phase-b3/phase_b3_deposit_distances.parquet` (`96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509`) is used by the API and validated against its manifest; it is not a snapshot input and does not enable dynamic snapshot filtering.

The snapshot was generated at `2026-12-04T10:40:30Z` for model `phase-b3-v1` and source marker `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58`. The audit copy is `data/processed/phase-3/snapshot_manifest.json`; original generation facts and the later distance-restoration addendum are preserved. The optional local basemap at `frontend/public/basemap/` contains six pinned Natural Earth subset files with their own manifest and licence. `frontend/dist/` is a generated production preview containing a byte-identical copy of the snapshot and basemap.

The snapshot, `frontend/dist`, `frontend/node_modules` and dependency caches are ignored by Git. They are present locally for offline use and are recoverable from the donor package or by deliberate regeneration. The exporter rewrites `data/processed/phase-3/snapshot_manifest.json` and removes obsolete files in an existing output directory, so regeneration must use an isolated staging copy and a genuinely matching source revision. No snapshot regeneration, model change or raw-data processing was performed for this integration. See `docs/phases/p3/merge/integration-v3/DATA_LINKAGE.md` and `docs/phases/p3/merge/integration-v3/MERGE_AUDIT.md`.
