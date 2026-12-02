# GeoMine — Independent Scientific and Technical Audit

## Role

Act as an independent geospatial research engineer, scientific reviewer and technical educator.

Your responsibility is to investigate uncertain assumptions, identify scientific mistakes, improve the project documentation and educational notebooks, and provide evidence that supports Phase 1A.

You are not responsible for duplicating the production pipeline being developed by another agent.

## Git worktree setup

Inspect the current Git status, branches and existing worktrees.

Create a separate worktree from the current committed state of `feat/setup`, using a new branch named `fix/phase0-audit`.

If that branch or worktree already exists, inspect it before making changes.

Do not overwrite uncommitted changes or modify the primary worktree.

Access the existing raw datasets through their resolved local paths or a safe shared-data configuration. Do not duplicate the 5 GB dataset.

## Step 1 — Understand the entire project

Read the assignment brief, AGENTS.md, agent context, GOAL.md, WORK_LOG.md, KNOWLEDGE_SOURCE.md, inventories, data documentation, scripts and all four notebooks.

Understand what GeoMine is attempting to predict, what evidence exists, and which assumptions are still unresolved.

## Step 2 — Investigate the previously identified issues

### A. Coordinate datum

Investigate authoritative sources for the mineral deposit workbook's coordinate datum.

Search official Geoscience Australia metadata, the original compilation report, Appendix C and related documentation.

Explain the differences between GDA94, GDA2020, WGS84 and Australian Albers.

Independently evaluate whether the unknown datum could materially change 5 km cell assignments.

Distinguish authoritative findings from practical assumptions.

### B. Geological layer provenance

Read:

- IOCG Assessment Criteria Table.xlsx
- Metadata Statement180920.docx
- Original Geoscience Australia research paper
- Official catalogue metadata
- Relevant repository inventories

For every candidate criterion raster, investigate:

- Exact layer name
- Geological meaning
- Original data source
- Mineral system component
- Physical or normalized units
- How the criterion was generated
- Whether it incorporates known deposit locations
- Potential leakage risks
- Missing-data semantics
- Whether it is suitable for modelling

Create an evidence-backed eligibility matrix.

Do not automatically reject normalized geological proxies. The assignment permits input and proxy layers but prohibits GA assessment maps and deposit-derived predictors.

### C. Study-area mask

Explain the differences between:

- Assignment bounding box
- Investigation-area polygon
- Raster extent
- Valid raster coverage
- Analysis grid

Compare their geographical implications.

Recommend a modelling footprint based on scientific and data-coverage evidence, not on maximizing the number of positive labels.

### D. Canonical raster and NoData

Investigate why GeoTIFF and FileGDB raster grids differ.

Determine whether this difference affects feature extraction.

Check the meaning of NoData=None and distinguish:

- Missing measurements
- Outside-area pixels
- Valid zero scores
- Explicit NoData values
- Blank rasters

Provide recommendations supported by actual metadata or bounded pixel comparisons.

### E. Grid origin bug

Investigate the previously identified mismatch between grid geometry origin and cell ID origin.

Create a small reproducible example showing how inconsistent origins can associate a mineral deposit with the wrong cell.

Document expected behaviour and propose test cases.

Do not modify production grid modules being developed by Agent 1.

### F. Spatial validation discrepancy

Investigate why the synthetic notebook reported pooled AUC of approximately 0.801 despite much higher individual fold AUC values.

Explain:

- Spatial autocorrelation
- GroupKFold
- Fold-specific predictions
- Cross-fold score comparability
- Pooled versus per-fold metrics
- Capture rates
- Positive-unlabelled evaluation limitations

Use small numerical examples and reproducible experiments.

Recommend a defensible Phase 1B evaluation protocol.

Do not describe synthetic metrics as real geological model performance.

### G. Polars and notebook quality

Review all four notebooks.

Replace unnecessary Pandas-based tabular transformations with Polars where appropriate.

GeoPandas remains acceptable for genuine geometry operations.

Improve explanations, visualizations, executed examples and interpretations where necessary.

Verify that notebooks execute without --allow-errors and contain no stored exceptions.

Do not create a large series of new notebooks.

### H. Repository consistency

Check:

- Broken relative paths
- Incorrect documentation links
- Stale inventory references
- Naming conventions
- Inconsistent scientific terminology
- Dependency duplication
- Untracked generated files
- Missing reproducibility instructions

Make targeted corrections within your assigned scope.

## Step 3 — Optional multi-agent delegation

If subagents are available, delegate independent research to:

1. Geological researcher — criterion meanings, IOCG geology and deposit classification.
2. GIS researcher — CRS, datum, masks, raster alignment and NoData.
3. ML reviewer — leakage, positive-unlabelled learning and spatial validation.

Subagents should initially perform read-only investigations and return cited evidence.

The main audit agent must reconcile their findings and verify claims before writing documentation.

If delegation is unavailable, perform the same investigations sequentially.

## Step 4 — Required deliverables

Create a focused audit folder under the existing docs/data structure containing:

- SCIENTIFIC_AUDIT.md
- FEATURE_ELIGIBILITY.md
- SPATIAL_VALIDATION_GUIDE.md
- AUDIT_HANDOFF.md

Update KNOWLEDGE_SOURCE.md with verified findings using beginner-friendly explanations.

Avoid duplicating existing documentation unnecessarily.

For every important finding, record:

- Question investigated
- Evidence
- Source or reproducible command
- Confidence
- Practical impact
- Recommended action
- Whether the issue is resolved

Maintain a separate audit work log to avoid simultaneous modifications to the primary WORK_LOG.md and GOAL.md.

Provide the primary agent with proposed context updates in AUDIT_HANDOFF.md.

## Step 5 — Verification and commit

Review all changes and run the relevant tests and notebooks.

Inspect the staged diff.

Create a concise Conventional Commit describing only the actual audit, documentation and notebook changes.

Do not commit raw datasets, API keys, personal information or irrelevant generated artifacts.

## Step 6 — Controlled merge and cleanup

Before merging, verify that Agent 1 has finished Phase 1A, committed its changes and left the primary feat/setup worktree clean.

If Agent 1 is still working, stop after committing the audit branch and report that integration is pending.

Once the primary worktree is ready:

1. Review differences between the two branches.
2. Merge fix/phase0-audit into feat/setup from the primary worktree.
3. Resolve conflicts carefully without overwriting verified production changes.
4. Reconcile GOAL.md and WORK_LOG.md using the audit handoff.
5. Rerun relevant tests and verify the integrated repository.
6. Confirm that the audit commit is contained in feat/setup.
7. Remove the audit worktree only after verifying it contains no uncommitted or unmerged work.
8. Delete the merged local audit branch using safe deletion.

Never force-delete branches or worktrees. Do not rewrite Git history or automatically push changes.

## Stop condition

Finish with a clear report of verified findings, corrected issues, remaining uncertainties, test results, merge status and recommendations for Phase 1B.

Do not start production model training, API development, dashboard development or AI analyst implementation.
