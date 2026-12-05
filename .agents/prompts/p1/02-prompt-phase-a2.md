# GeoMine — Phase 1A Finalization: Scientific Verification and Feature Readiness - A2

## Objective

Complete the remaining scientific and data-engineering requirements of Phase 1A before proceeding to Phase 1B modelling.

Do not restart the repository or rebuild working functionality unnecessarily.

Work on the existing `feat/setup` branch.

## 1. Read the existing project context

Read:

- AGENTS.md
- `.agents/context/`
- GOAL.md and WORK_LOG.md
- KNOWLEDGE_SOURCE.md
- Original GeoMine assignment brief
- `docs/phases/p0/audit/`
- `docs/phases/p1/docs/`
- `docs/phases/p1/imgs/`
- `data/processed/`
- Existing pipeline, tests, configurations and notebooks

Reconcile any differences between documentation and actual implementation.

## 2. Current verified situation

The previous external review of the processed Parquet files identified:

- 17,830 geographical cells at 5 km resolution.
- 22 columns.
- Four provisional geological predictors.
- 14 unique known positive cells.
- 17,816 unlabelled cells.
- 207 spatial blocks, of which only four contain positives.
- All 14 positive cells have zero values for source_s6.
- 11 of 14 positive cells have zero values for trap_t1b1.
- All 10 Ernest Henry-type candidate deposit records are excluded by the current footprint.
- All four predictors report complete coverage.
- All four predictors remain pending provenance approval.
- A naive geometric mean of the four normalized predictors would assign zero scores to all known positive cells.

Independently reproduce these findings before acting on them.

## 3. Delegate independent investigations

If multi-agent functionality is available, use three research subagents.

### Agent A — Geological feature research

Investigate all 31 available geological input criteria.

For every criterion, document:

- Exact raster name.
- Geological meaning in beginner-friendly English.
- Mineral system component.
- Original data source.
- Numerical range and encoding.
- Meaning of zero.
- Meaning of NoData.
- Effective spatial resolution.
- Potential relationship to known deposits.
- Leakage risk.
- Appropriate aggregation method.
- Evidence supporting modelling eligibility.

Use the original criteria workbook, metadata document, GA catalogue and scientific publications.

The assignment explicitly permits geological input and proxy layers. Do not confuse these with prohibited GA component or final prospectivity maps.

Classify each feature as eligible, excluded or unresolved, with supporting evidence.

Investigate additional eligible source, driver, pathway and trap criteria. Do not assume one proxy per component adequately represents the entire mineral system.

Select features based on geological reasoning, provenance and data quality, not their performance against all known labels.

### Agent B — Spatial and label verification

Investigate why all Ernest Henry-type deposits were excluded.

Verify:

- Original deposit coordinates.
- Coordinate order.
- Longitude and latitude ranges.
- Workbook datum assumptions.
- CRS transformations.
- Investigation-area polygon geometry.
- Raster coverage.
- Spatial containment and boundary predicates.
- Grid origin and cell identifiers.
- Deposit-to-cell assignments.

Compare label counts across:

1. Assignment bounding box.
2. Supplied investigation-area polygon.
3. Valid geological raster coverage.
4. Current modelling footprint.

Produce maps showing retained and excluded deposits, distinguishing Tennant Creek-type from Ernest Henry-type.

Determine whether the exclusion results from the actual study boundary, data coverage or an implementation error.

Do not expand or modify the footprint merely to capture more known deposits.

Reproduce datum sensitivity across GDA94, GDA2020 and WGS84. Report whether cell assignments change.

### Agent C — Feature quality and ML readiness

Investigate the actual feature distributions using Polars.

For each candidate feature, calculate:

- Minimum and maximum.
- Mean, median and standard deviation.
- Quantiles.
- Zero counts and percentages.
- Missing values.
- Unique value counts.
- Valid coverage.
- Effective spatial detail.
- Correlations with other geological features.

Investigate the large proportion of zero-valued source and trap criteria.

Determine whether zeros represent valid unfavorable geological evidence, thresholded criteria, missing information or another documented encoding.

Never replace zero with missing values without evidence.

Explain why a geometric mean becomes zero when any component is zero.

Assess alternative scientifically defensible component aggregation approaches without tuning them against the full known-deposit dataset.

Investigate the feasibility of spatial validation given the limited number of positive-containing blocks.

Do not train or optimize a production ML model.

## 4. Main agent — Integrate verified findings

Review the independent research results.

Resolve contradictions using authoritative evidence.

Update the feature allowlist and pipeline configuration.

Preserve the four-feature dataset as a reproducible reference configuration.

Where justified, expand the feature table with additional eligible geological criteria.

Do not require all 31 criteria to be included.

Maintain clear separation between:

- Predictor features.
- Coordinates and identifiers.
- Positive-unlabelled labels.
- Validation groups.
- Coverage indicators.
- GA expert comparison scores.

Use Polars for tabular processing and appropriate GIS libraries for spatial operations.

Prepare GA's final potential maps as separate comparison-only data aligned to the same analysis grid. They must never become training features or labels.

## 5. Improve the processed outputs

Generate or update:

- `phase1a_cells.parquet`
- `phase1a_deposit_audit.parquet`
- `phase1a_schema.json`
- `phase1a_manifest.json`
- Machine-readable feature eligibility configuration
- Separate GA expert baseline comparison data
- Feature-quality summary
- Footprint and datum sensitivity results

Preserve raw data.

Document any changes in row counts, positive counts, feature counts and modelling eligibility.

Where practical, calculate fractional raster coverage rather than relying only on a boolean indicating that a warped value exists.

## 6. Create educational documentation

Under `docs/phases/p1/docs/`, create:

- PHASE1A_FINAL_REPORT.md
- FEATURE_SELECTION.md
- LABEL_AND_FOOTPRINT_ANALYSIS.md
- FEATURE_QUALITY_ANALYSIS.md
- PHASE1B_HANDOFF.md

Place relevant generated visualizations under `docs/phases/p1/imgs/`.

Include:

- Maps of eligible geological criteria.
- Feature distributions.
- Zero-value distributions.
- Retained and excluded deposit locations.
- Study-area boundary comparisons.
- Spatial block distribution.
- Actual examples of final feature-table rows.

For every image, explain what it shows, why it matters and what conclusions can and cannot be drawn.

Use simple English suitable for a first-time GIS learner.

Update KNOWLEDGE_SOURCE.md with newly verified concepts.

## 7. Verification

Run the pipeline against the actual local dataset.

Add or improve tests for:

- CRS and coordinate transformations.
- Grid alignment.
- Raster aggregation.
- NoData and valid-zero handling.
- Feature eligibility.
- Deposit assignment.
- Label deduplication.
- Spatial grouping.
- Expert baseline isolation.
- Data leakage prevention.

Measure runtime, peak memory and processed dataset size.

Respect the 8 GB RAM constraint. Do not run multiple memory-intensive raster pipelines simultaneously.

## 8. Completion criteria

Phase 1A can be considered finalized when:

- The geological feature set has a documented, defensible eligibility decision.
- Zero-value semantics are understood or explicitly documented as unresolved.
- Ernest Henry-type exclusion has been investigated.
- The modelling footprint is justified independently of model performance.
- The processed feature table is reproducible.
- GA expert comparison data is isolated from predictors.
- Spatial validation feasibility is documented.
- Tests pass.
- Remaining scientific limitations are clearly stated.

Do not invent authoritative confirmation where none exists.

If a critical uncertainty remains, isolate it, explain its practical impact and formulate a specific clarification question for the GeoMine team rather than blocking indefinitely over minor uncertainties.

Time-box this investigation to approximately three focused hours. Prioritize assignment-critical work.

## 9. Project maintenance

Update GOAL.md, WORK_LOG.md and the existing agent context.

Record actual decisions, commands, tests, evidence and unresolved issues.

Keep the repository structure clean.

Do not commit raw datasets, secrets or unnecessary large generated artifacts.

## 10. Stop condition

Do not begin production model training, API development, dashboard development or AI analyst development.

Finish by presenting:

- Previous versus updated dataset statistics.
- Final eligible feature list.
- Excluded features and reasons.
- Actual positive-label distribution.
- Remaining limitations.
- Test results.
- A clear verdict: READY or NOT READY for Phase 1B, with justification.

Stop for my approval.
