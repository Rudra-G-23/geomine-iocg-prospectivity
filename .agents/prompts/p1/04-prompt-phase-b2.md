# GeoMine — Scientific Decisions Confirmed: Execute Phase 1B

## Context

Read AGENTS.md, all relevant files under `.agents/context/`, GOAL.md, WORK_LOG.md, KNOWLEDGE_SOURCE.md, the original assignment brief, Phase 1A reports, scientific audits and the existing Phase 1B preparation work.

Continue from the existing repository implementation. Do not repeat previous investigations unnecessarily.

## Authoritative clarification from Abhirup

The GeoMine reviewer has explicitly confirmed:

1. "Use the full study area covered by the input rasters, not just the TISA polygon, so the Ernest Henry-type deposits are included. Note your footprint choice and the deposit counts in your report."

2. "Yes. GA's input and proxy rasters are fair to use as features; only GA's component and final prospectivity maps are excluded. If you think any input layer may carry deposit knowledge, flag it and explain how you handled it."

Record these clarifications verbatim in the project context and scientific decision log.

These decisions supersede the previous blanket restriction on geological input/proxy eligibility and the investigation-polygon-only footprint.

The original assignment's leakage restrictions still apply.

## Phase 1B.0 — Freeze the final modelling dataset

Update the existing pipeline to:

- Use the full study area covered by the input rasters.
- Retain the original TISA polygon configuration for reproducibility and sensitivity comparison.
- Use EPSG:3577 and the existing deterministic 5 km grid.
- Explicitly define the valid geological coverage rule.
- Recalculate grid cell counts, label counts and spatial block distributions.
- Include eligible Tennant Creek-type and Ernest Henry-type deposit records.
- Deduplicate positive labels by cell ID.
- Maintain positive-unlabelled semantics.

Retain GDA94 as a documented provisional datum assumption unless authoritative confirmation establishes another datum.

Preserve the previously completed datum sensitivity analysis.

Review the 31 available geological input criteria using the existing audit evidence.

Select a scientifically defensible feature set representing source, energy, pathway and deposition.

Do not automatically include every input raster.

Flag P2a, P2b and other potentially deposit-informed criteria. Exclude directly deposit-derived predictors from headline validated models.

Do not include GA's component or final potential maps as predictors or labels.

Regenerate and validate:

- Feature Parquet
- Deposit audit Parquet
- Feature schema
- Feature eligibility configuration
- Dataset manifest
- GA comparison-only data
- DVC dataset tracking

Preserve valid zeros and explicit missing-data semantics.

Do not optimize the footprint or feature selection against the held-out deposits.

## Phase 1B.1 — Knowledge-driven baseline

Implement a transparent geological mineral systems baseline.

Construct component scores representing:

- Source
- Energy
- Fluid pathways
- Deposition or trap

Use the documented geological criteria, appropriate normalization and scientifically justified aggregation.

Combine component scores using a justified multiplicative method, such as a weighted geometric mean.

Investigate and document the effects of genuine zero values.

Do not insert arbitrary constants or change component weights merely to improve scores at known deposits.

Produce:

- Per-cell component scores
- Final relative prospectivity scores on a 0–100 scale
- Component maps
- Final baseline prospectivity map
- Clear explanation of the mathematical scoring method

## Phase 1B.2 — Data-driven ML models

Start with regularized logistic regression as the interpretable reference model.

Explicitly address the positive-unlabelled nature of the dataset.

If feasible, evaluate one additional justified approach, such as bagged logistic regression with sampled unlabelled background or a simple gradient boosting model.

Do not introduce unnecessary model complexity.

Use only permitted geological predictors.

Exclude coordinates, cell IDs, spatial block IDs, deposit names, labels, deposit-distance features and GA assessment outputs from the predictor matrix.

Any preprocessing, background sampling, feature selection or hyperparameter tuning that depends on labels must occur exclusively within training folds.

Do not use SMOTE or random oversampling indiscriminately on geographically correlated data.

Do not interpret model outputs as calibrated probabilities of discovering an orebody.

## Phase 1B.3 — Honest spatial validation

Use spatial blocks of at least 50 km, as required by the assignment.

Inspect the actual geographical distribution of positive cells before deciding the number of folds.

Ensure each evaluated fold contains suitable positive and unlabelled examples. Explicitly document folds that cannot support particular metrics.

Compare:

1. Knowledge-driven geological baseline.
2. Data-driven ML model or models.
3. GA expert prospectivity map.

Use consistent evaluation support and held-out positive cells wherever comparisons are made.

Report:

- ROC-AUC against unlabelled background, with its limitations.
- Capture rate at 5% of evaluated area.
- Capture rate at 10% of evaluated area.
- Capture rate at 20% of evaluated area.
- Success-rate curves.
- Per-fold metrics.
- Number of positives evaluated.
- Fold-specific geographic distribution.
- Uncertainty and limitations due to small positive sample sizes.

Address score comparability across independently trained spatial folds.

Define how capture rates handle tied scores.

Random cross-validation may appear only as an explicitly labelled contrast, never as the headline result.

Do not claim that GA's expert map is an independently trained model under our cross-validation protocol. It is a fixed external comparison baseline.

## Phase 1B.4 — Interpretation and failure analysis

Generate actual visualizations showing:

- Final modelling footprint.
- Both IOCG deposit subtypes.
- Geological feature distributions and coverage.
- Spatial validation folds.
- Knowledge-driven baseline map.
- ML prospectivity map.
- GA expert comparison map.
- Success-rate curves.
- Model comparison.
- Feature and component contributions.
- Known deposits receiving low scores.
- Differences between predicted and expert prospectivity.

Prepare an initial ranked list of greenfield exploration targets, with a minimum distance from known deposits and appropriate spacing between targets.

Deposit-distance information may be used for post-prediction target selection, but never as a validated predictor.

Explain what the models learned, what they failed to learn and why.

Honest weak results are preferable to misleading high metrics.

## Learning requirements

Create no more than two substantial additional notebooks:

- `4_real_feature_table_and_baseline.ipynb`
- `5_spatial_ml_and_validation.ipynb`

Use actual project data, Polars and appropriate GIS/numerical libraries.

Include clear explanations of mathematical concepts, actual input/output examples, visualizations and interpretations.

Execute both notebooks successfully.

Production pipeline and modelling logic must reside in reusable scripts and modules, not exclusively in notebooks.

## Multi-agent coordination

If subagents are available:

- Agent 1: Final dataset regeneration and feature verification.
- Agent 2: Geological baseline design and implementation.
- Agent 3: ML modelling and spatial validation methodology.

Agents 2 and 3 may prepare their implementation independently, but actual model fitting and evaluation must use the same frozen dataset produced by Agent 1.

The main agent owns integration, scientific consistency and verification.

Avoid concurrent memory-intensive workloads on the 8 GB laptop.

## Documentation and verification

Maintain the existing phase-based repository structure.

Create a Phase 1B report documenting:

- Abhirup's confirmed decisions.
- Final dataset statistics.
- Eligible and excluded features.
- Model mathematics.
- Validation protocol.
- Actual performance.
- Failure analysis.
- Resource usage.
- Limitations.

Update GOAL.md, WORK_LOG.md, KNOWLEDGE_SOURCE.md and relevant agent context.

Add automated tests for feature leakage prevention, score calculation, spatial split integrity, capture rates, tied scores and model reproducibility.

Run the relevant tests and record actual results.

## Stop condition

Complete Phase 1B modelling and validation.

Provide a clear handoff containing the generated dataset, model artifacts, prediction tables, validation results, prospectivity maps, top exploration targets and remaining limitations.

Do not start production API, dashboard or AI analyst development until Phase 1B has been reviewed.

Do not fabricate metrics, tune against held-out deposits or spend unnecessary time chasing marginal performance improvements.
