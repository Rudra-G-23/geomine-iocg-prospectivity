# GeoMine — Phase 1B.5: Model Improvement, Scientific Evaluation and Finalization

## 1. Objective

Act as a senior geospatial ML engineer, geological data researcher and independent model reviewer.

Improve the existing mineral prospectivity models through a limited number of scientifically justified experiments. Understand why the current models perform poorly, improve their geological representation where possible, and prepare a finalized modelling system for the next phase.

Do not restart the project, repeat completed audits or introduce unnecessary complexity.

Work on the existing `feat/data-pipeline` branch.

## 2. Read the existing project context

Before implementation, inspect:

- AGENTS.md
- `.agents/context/`
- GOAL.md
- WORK_LOG.md
- KNOWLEDGE_SOURCE.md
- Original assignment brief
- All Phase 1A and Phase 1B reports
- Abhirup's confirmed scientific decisions
- `docs/phases/p1/phase-b2/`
- `data/processed/`
- Existing notebooks
- Existing tests and DVC configuration
- `src/geomine_iocg_prospectivity/phase1b_dataset.py`
- `src/geomine_iocg_prospectivity/baseline.py`
- `src/geomine_iocg_prospectivity/spatial_ml.py`
- `scripts/run_phase1b.py`

The previous external review inspected commit `dbae168`. Verify whether the current repository contains newer changes.

Treat actual code, data, reports and reviewer clarifications as the sources of truth.

## 3. Current reference results

The existing Phase 1B report records:

- 30,380 geographical cells.
- 5 km grid resolution.
- 27 covered deposit records.
- 17 Tennant Creek-type records.
- 10 Ernest Henry-type records.
- 25 unique positive cells.
- 30,355 unlabelled cells.
- 12 positive-containing spatial blocks.
- Four selected geological predictors: S6, D3, P3 and T1b1.
- 29,319 zero-valued geological baseline scores.
- 19 of 25 positive cells receiving zero baseline scores.

Existing spatial validation:

| Model | West AUC | East AUC |
|---|---:|---:|
| Logistic regression | 0.447 | 0.474 |
| Bagged logistic regression | 0.595 | 0.774 |
| Geological baseline | 0.499 | 0.773 |
| GA expert map | 0.968 | 0.767 |

Independently reproduce or verify these results against the current artifacts.

Preserve the original reference experiment and its dataset version.

Do not overwrite evidence of unsuccessful experiments.

## 4. Multi-agent investigation

If subagents are available, delegate three independent investigations.

### Agent A — Geological feature selection

Review the existing 31-criterion eligibility research, original criteria workbook and metadata.

Investigate whether using only four geological proxies is unnecessarily restrictive.

Consider additional permitted criteria representing:

- Metal and fluid sources.
- Geological energy sources.
- Fluid pathways.
- Mineral deposition conditions.

Investigate additional geological mechanisms represented by S1b, S2, S3, P1, P4 and hematite-related T1c criteria, where supported by existing evidence.

These are candidates, not a mandatory feature list.

For each proposed addition, document:

- Geological meaning.
- Parent dataset.
- Mineral-system component.
- Numerical encoding.
- Meaning of zero.
- Data coverage.
- Redundancy with existing criteria.
- Potential exploration or deposit-knowledge bias.
- Reason for inclusion or exclusion.

Abhirup has explicitly permitted GA geological inputs and proxy rasters.

Continue to exclude GA component/final assessment maps and directly deposit-derived features.

Retain the conservative exclusion of P2a and P2b unless new evidence supports a defensible alternative.

Do not select geological features based on their association with the complete set of known positive labels.

Propose a small, scientifically justified expanded feature configuration.

### Agent B — Geological baseline improvement

Investigate why the current geometric-mean baseline assigns zero scores to most cells.

Distinguish:

1. Genuine absence of geological evidence.
2. Thresholded criterion responses.
3. Missing measurements.
4. Incomplete representation of a geological component.

The current baseline treats one proxy as the entire component. Investigate whether combining multiple independent proxies within each component produces a more representative geological score.

Consider scientifically justified within-component aggregation, such as:

- Documented geological weights.
- Weighted averages of complementary evidence.
- Maximum or fuzzy-OR aggregation where criteria represent alternative geological mechanisms.

Explain the assumptions behind each method.

Preserve a multiplicative or weighted geometric combination across the four mineral-system components unless another method is explicitly justified.

Do not add arbitrary epsilon values merely to eliminate zeros.

Do not optimize weights using held-out deposit labels.

The final baseline must remain transparent, mathematically reproducible and explainable to a geologist.

### Agent C — ML and spatial validation review

Investigate why ordinary logistic regression fails to generalize between the western and eastern regions.

Examine:

- Geological distribution differences.
- Feature distributions between regions.
- Coefficient instability.
- Sparse positive labels.
- Spatial autocorrelation.
- Differences between IOCG deposit subtypes.
- Positive-unlabelled learning assumptions.
- Background sampling sensitivity.

Determine whether the weaknesses are caused by insufficient features, geographic distribution shift, limited labels or implementation problems.

Evaluate whether additional spatial folds could provide complementary evidence while retaining blocks of at least 50 km and meaningful geographic separation.

Preserve the original buffered east-west validation experiment.

Do not replace it merely because another split produces higher metrics.

## 5. Main agent — Integrate and freeze the experiment design

Reconcile the subagent findings.

Before running new experiments, write an experiment plan containing:

- Feature configurations.
- Geological aggregation rules.
- Model settings.
- Spatial validation strategy.
- Background sampling policy.
- Evaluation metrics.
- Model selection criteria.
- Expected limitations.

The original held-out results have already been inspected. Consequently, improvements motivated by these results constitute exploratory model development.

Do not claim that repeated evaluation on the same deposits is a completely independent final test.

Where hyperparameter tuning is necessary, perform it within training data using spatially separated inner validation if feasible. Otherwise use fixed, justified settings.

Report the limitations of adaptive experimentation with only 25 positive cells.

## 6. Run a limited experiment matrix

### Experiment E0 — Existing reference

Preserve the original four-feature dataset, baseline, logistic regression and bagged logistic results.

### Experiment E1 — Expanded geological feature set

Extract additional justified geological criteria.

Keep the existing full raster study-area scope, CRS and 5 km grid.

Do not shrink or expand the evaluation area merely to improve metrics.

Handle missing features through documented coverage policies and fold-local preprocessing where applicable.

Measure the effect of the expanded features on geological component representation and model performance.

### Experiment E2 — Improved knowledge-driven baseline

Build component scores using multiple complementary geological criteria where justified.

Compare the original and improved baselines.

Report:

- Zero-score frequency.
- Component distributions.
- Missing-data coverage.
- Spatial score distributions.
- Capture rates and AUC.
- Known positive cells receiving low scores.

### Experiment E3 — Regularized logistic regression and bagged learning

Use the expanded permitted feature configuration.

Evaluate:

- Regularized logistic regression.
- Bagged positive-versus-unlabelled logistic regression.

Keep the models interpretable.

Use training-fold-only scaling, imputation and background sampling.

### Experiment E4 — Optional nonlinear model

Only if the previous experiments are complete and resources permit, evaluate one strongly regularized gradient boosting model.

Use shallow trees and limited complexity.

Do not introduce deep learning, large hyperparameter searches or expensive infrastructure.

The experiment matrix is a maximum scope, not a requirement to implement every possible combination.

## 7. Honest model evaluation

For every valid experiment, report:

- Spatial ROC-AUC against unlabelled background.
- Capture rate at 5%, 10% and 20% of area.
- Success-rate curves.
- Number of evaluated cells.
- Number of held-out positives.
- Per-fold performance.
- Geographic distribution of held-out positives.
- Zero-score and tied-score frequencies.
- Model limitations.

Compare models and GA's expert potential map over identical valid geographical support.

If expanded features change coverage, report both shared-support comparisons and coverage differences.

Keep GA expert scores completely isolated from training.

Handle tied scores consistently using the existing fractional expected-capture convention.

Do not pool raw logits across independently fitted folds without a justified comparability method.

Use the existing buffered east-west experiment as the reference.

Optional additional spatial validation must be clearly distinguished from the original protocol.

Do not present prospectivity scores as probabilities of finding mineral deposits.

## 8. Correct existing implementation issues

Review and address these specific issues identified in the external code review:

1. The predictor allowlist is hardcoded to four features. Introduce a versioned configuration with strict eligibility enforcement.

2. The baseline assumes exactly one proxy per geological component. Support justified multiple-proxy aggregation.

3. Bagged logistic regression is currently evaluated but the full-data production ranking uses ordinary logistic regression. Ensure the selected serving model, saved artifact, explanation logic and reported validation metrics correspond to the same model family.

4. The low-score deposit failure analysis currently uses full-data model percentiles. Add held-out failure analysis using fold-relative rankings. Distinguish training-inclusive maps from validation evidence.

5. The target distance column is named `nearest_known_iocg_m`, but the calculation uses all coordinate-valid workbook deposits across commodities. Correct the naming and document the exclusion rule.

6. Target explanations currently contain a generic reason. Generate cell-specific reasons from actual geological evidence and model contributions.

7. Verify that ML versus GA percentile comparisons use the same valid reference population and correct rank denominators.

8. Ensure every generated dataset, feature configuration, model artifact and evaluation result is traceable through manifests and dataset versions.

Do not silently change historical reference artifacts. Create versioned replacements or separate experiment outputs.

## 9. Final model selection

Select a practical model for the application based on:

- Scientific defensibility.
- Validation stability.
- Interpretability.
- Coverage.
- Complexity.
- Resource consumption.
- Ability to explain individual predictions.

Do not automatically select the model with the highest observed AUC.

Document the selection as a development decision informed by the available evaluation data.

If no model clearly improves upon the existing reference, retain the simpler defensible model and explain the negative result.

A scientifically honest weak model is acceptable.

## 10. Prepare the Phase 2 data contract

Without building the production API yet, prepare the artifacts needed by the next phase.

For each cell, ensure the selected serving artifacts can provide:

- Cell ID and coordinates.
- Model version.
- Relative prospectivity score.
- Percentile.
- Four geological component scores.
- Individual feature values.
- Faithful feature or component contributions.
- Model intercept and score transformation, where applicable.
- Three cell-specific geological drivers.
- Missing-data and coverage flags.
- GA comparison score where available.
- Exploratory uncertainty information, if justified.

For a linear model, verify that the intercept and feature contributions reconstruct the logit exactly. Document any transformation from logit to a displayed score or percentile.

For a bagged linear model, ensure explanations reconstruct the actual ensemble score.

Prepare ranked exploration targets with documented minimum distances from known deposits and between targets.

Never use those distances as model predictors.

## 11. Educational notebooks

Improve the existing notebooks:

- `4_real_feature_table_and_baseline.ipynb`
- `5_spatial_ml_and_validation.ipynb`

Do not create another long notebook series.

Explain in beginner-friendly English:

- Why the original model performed poorly.
- Why a geological proxy can be zero.
- How additional geological evidence changes a component score.
- Why positive-unlabelled learning differs from ordinary binary classification.
- What the logistic model actually learns.
- How bagging works.
- What each spatial validation graph means.
- Why geographic distribution shift matters.
- How the selected model will be explained through the API.

Use Polars for tabular operations and appropriate GIS/ML libraries where needed.

Execute and verify the notebooks without allowing errors.

## 12. Required deliverables

Use the existing phase-based repository convention.

Create a focused `docs/phases/p1/phase-b3/` directory containing:

- EXPERIMENT_PLAN.md
- MODEL_IMPROVEMENT_REPORT.md
- MODEL_SELECTION.md
- PHASE2_HANDOFF.md
- `results/`
- `figures/`

Include the experiment comparison table, success-rate curves, baseline distributions, prospectivity maps, feature contributions and held-out failure analysis.

For every figure, explain what it shows and what conclusions can and cannot be drawn.

Update KNOWLEDGE_SOURCE.md with newly learned concepts.

Maintain GOAL.md, WORK_LOG.md and relevant agent context.

Track generated datasets using the existing DVC convention. Do not require a paid DVC remote.

## 13. Testing and resource constraints

Add or improve automated tests for:

- Feature eligibility and leakage prevention.
- Multiple-proxy component aggregation.
- Valid zero and missing-data handling.
- Geometric scoring.
- Spatial split integrity.
- Fold-local preprocessing.
- Capture-rate calculation and ties.
- Model reproducibility.
- Exact explanation reconstruction.
- Target distance and spacing rules.
- Serving artifact consistency.

Run the relevant existing tests and new tests.

Measure runtime and peak memory where possible.

Respect the 8 GB RAM laptop constraint.

Do not run multiple memory-intensive raster extraction processes simultaneously.

## 14. Stop condition

Time-box the improvement work to approximately 2–3 focused hours.

Do not repeatedly change models, features or validation splits to chase higher metrics.

Finish with:

1. Original versus improved feature configurations.
2. Actual experiment results.
3. What improved and what did not.
4. Final selected serving model and justification.
5. Scientific and validation limitations.
6. Passing tests and resource measurements.
7. Final prediction and explanation artifacts.
8. Clear Phase 2 implementation handoff.

Do not start production FastAPI, dashboard or AI analyst development.

Stop for owner review and approval before Phase 2.

If improvement is unsuccessful, retain the best defensible existing implementation and proceed with an honest limitations report rather than starting another indefinite modelling phase.
