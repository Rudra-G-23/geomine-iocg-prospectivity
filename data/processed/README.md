# Processed data guide


## Current build and serving workflow

Run `python geomine.py pipeline` from the root to build current regional artifacts in
sequence, validate them, and publish a preserved serving bundle under `models/runs/`.
Working files in this directory support existing notebooks and historical paths. The API
normally loads the active validated bundle, not whichever partial file was written most
recently here. `data/runs/` holds the build logs and provenance. The default build does not
regenerate the narrower Phase1A reference; use `--include-legacy` when that audit is needed.

The catalogue below retains historical artifact meanings/counts. A current run's manifest
is the authority for its actual files and counts. [Architecture](../../docs/engineering/ARCHITECTURE.md)
explains inventory, distance, coverage, snapshot, validation, and bundle linkage.


These are derived working files made from the original GA data in `data/raw/`. A **cell** is one 5 km by 5 km map square. `cell_id` joins tables from the same phase. `known_iocg=true` means a recorded IOCG deposit falls in that cell; other cells are **unlabelled**, not proven empty. Scores rank cells relative to one another and are not discovery probabilities.

## Phase 1A - supplied polygon (`phase-1a/`)

This is the earlier, narrower 17,830-cell reference. It is not the selected regional modelling footprint.

- `phase1a_cells.parquet` - one row per cell: ID, coordinates, 50 km validation block, four geological criterion values, coverage flags and known-deposit label. Criterion values are source/energy/pathway/deposition evidence, not measured ore quantities.
- `phase1a_deposit_audit.parquet` - 29 candidate IOCG deposit records, their projected locations, assigned cells and whether they fall inside the polygon.
- `phase1a_footprint_audit.parquet` - checks the same records against the selected cells, polygon and validity of the 31 input rasters at their locations.
- `phase1a_expert_comparison.parquet` - GA expert potential maps sampled at each cell. For comparison only; never use as predictors or labels.
- `phase1a_schema.json` - column meanings, roles and units for the cell table.
- `phase1a_expert_schema.json` - source and role of each GA comparison map.
- `phase1a_spatial_verification.json` - spatial and label verification results.
- `phase1a_manifest.json` - source files, parameters, hashes and outputs from the original Phase 1A run.

## Phase 1B - regional reference (`phase-1b/`)

This is the original 30,380-cell, four-feature regional experiment with 25 known positive cells.

- `phase1b_cells.parquet` - the regional cell table: locations, blocks, four geological criteria, coverage and labels.
- `phase1b_deposit_audit.parquet` - candidate IOCG records and whether each record reaches the modelling coverage; 27 records are covered and map to 25 positive cells.
- `phase1b_expert_comparison.parquet` - GA expert map values for the same cells, held apart from model inputs.
- `phase1b_baseline.parquet` - four normalized component scores and their original geometric-mean `baseline_score`.
- `phase1b_folds.parquet` - each cell's west/east spatial validation assignment.
- `phase1b_predictions.parquet` - original baseline, GA score, held-out regional logits, full-data logistic rank and per-feature logistic contributions. Full-data ranks are training-inclusive; they are not held-out validation results.
- `phase1b_schema.json` - cell-table column meanings, roles and units.
- `phase1b_expert_schema.json` - GA comparison map descriptions.
- `phase1b_manifest.json` - source files, parameters, hashes and outputs from the original Phase 1B run.

## Phase B3 - expanded experiment (`phase-b3/`)

- `phase_b3_cells.parquet` - the same 30,380 cells with eight geological criteria, coverage flags, four updated component scores, the **selected** expanded-baseline score (`improved_baseline_score`) and percentile (`selected_percentile`). It also carries GA comparison values and exploratory bagged-logistic scores and contributions. The bagged model was evaluated but was not selected for serving.
- `phase_b3_deposit_distances.parquet` - one nearest-distance value in metres for each of the 30,380 cells, measured from its centroid to the closest of 1,069 coordinate-valid records in the deposit workbook. It is used only after scoring to filter target candidates, never as a predictor. The workbook datum remains an unverified GDA94 assumption.
- `phase2_distance_manifest.json` - Phase 2 distance producer command/revision, input and output hashes, schema, coordinate assumption and algorithm.

The B3 feature definition is in `docs/phases/p1/phase-b3/feature_config_v1.json`. Its run manifest, metrics and target list are in `docs/phases/p1/phase-b3/results/`.

## File and version notes

- Every `.parquet.dvc` file is a small DVC version pointer for the matching `.parquet` file. The Parquet contents are excluded from Git and stored in the local DVC cache. There is no shared DVC remote, so GitHub contains the pointers but cannot supply these Parquet bytes by itself.
- A `coverage_*` flag says a raster value was available; `missing_*` says it was not. A valid criterion value of zero means that criterion did not respond at the cell. It is not the same as missing data or proof that geology is absent.
- The Phase 1A and Phase 1B manifests preserve their original flat `data/processed/<filename>` output paths as historical run records. The files now live in the phase folders above; their contents and DVC object hashes did not change in the move. New runs write to the folders. The older detailed README is archived at `docs/data/archive/PROCESSED_README_2026-12-03.md`.
- See `docs/data/DATA_LINEAGE.md` for source lineage. Run `uv run dvc status` to check local dataset versions.
