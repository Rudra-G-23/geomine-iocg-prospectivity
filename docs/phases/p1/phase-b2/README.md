# Phase 1B review package

- [Report](PHASE1B_REPORT.md): dataset, methods, validation results and limitations.
- [Scientific decisions](SCIENTIFIC_DECISIONS.md) and [feature eligibility](feature_eligibility.json): reviewer clarifications and the 31-criterion review.
- [`figures/`](figures/): footprint, component and prospectivity maps, validation and failure plots.
- [`results/`](results/): fold metrics, success curves, model summary, known-cell scores and exploratory targets.
- [`model/`](model/): serialized full-data logistic model for local analysis. Load only from this trusted repository.

The reusable writers are `src/geomine_iocg_prospectivity/phase1b_dataset.py`, `baseline.py` and `spatial_ml.py`. Run them in order with `scripts/run_phase1b.py`. The larger per-cell Parquet tables remain under `data/processed/` with DVC pointers.
