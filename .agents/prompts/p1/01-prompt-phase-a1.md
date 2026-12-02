# GeoMine — Phase 1A: Real Geospatial Data Pipeline

## Role

Act as a senior geospatial data engineer and ML engineer who is also responsible for teaching me the implementation.

## Repository context

Work directly on the existing `feat/setup` branch.

Before making changes, read:

- `AGENTS.md`
- Everything relevant inside `.agents/context/`
- `GOAL.md` and `WORK_LOG.md`
- Existing documentation under `docs/data/`
- `KNOWLEDGE_SOURCE.md`, if available
- All four existing notebooks
- The original GeoMine assignment brief
- Existing scripts, source modules, dependency configuration and data inventories

Inspect the repository and actual local datasets. Do not assume earlier documentation remains completely accurate.

Phase 0 and Phase 0.5 have established that raster extraction works, but no validated real-data ML feature table exists.

## Primary objective

Convert the actual geological raster layers and known IOCG deposit records into a reproducible per-cell Parquet dataset suitable for Phase 1B modelling.

Do not build the production model, API, dashboard or AI analyst during this phase.

## Stage 1 — Scientific assumptions and sensitivity analysis

Investigate and document:

1. The unknown coordinate datum of the mineral deposit workbook.
2. Cell assignment sensitivity when interpreting coordinates as GDA94, GDA2020 and WGS84.
3. Differences between the assignment bounding box, investigation-area polygon and actual raster coverage.
4. The most defensible modelling footprint, selected without optimizing it against known deposit locations.
5. The provenance and modelling eligibility of each geological input criterion.

Do not indefinitely block the entire pipeline over metadata uncertainties that can be quantified or managed through documented assumptions.

However, never describe an assumption as a verified fact.

## Stage 2 — Canonical raster selection

Compare the supplied GeoTIFF rasters and FileGDB raster subdatasets.

Verify:

- CRS
- Dimensions
- Pixel resolution
- Spatial extent
- Affine transformation
- Alignment
- Data type
- Scale and offset
- NoData values
- Raster masks
- Sample pixel values at corresponding locations
- Numerical equivalence, where appropriate

Choose one consistent canonical source.

Do not assume that zero represents missing data or that similarly named layers contain identical values.

Document the selection and its limitations.

## Stage 3 — Build the geographical grid

Implement a reproducible square grid using:

- EPSG:3577, Australian Albers
- Initial cell size of 5 km
- A deterministic fixed grid origin
- Consistent cell IDs, centroids and polygon boundaries
- Explicit boundary assignment rules
- The justified study-area footprint

Explain what each operation means in beginner-friendly documentation.

Ensure the geometries and cell IDs use exactly the same grid origin.

Make the resolution configurable for future experiments.

## Stage 4 — Extract geological features

Use the verified input and proxy layers to construct features representing:

- Source (S)
- Energy or drivers (D)
- Fluid pathways (P)
- Trap or deposition (T)

Maintain a machine-readable feature allowlist.

Exclude:

- GA final prospectivity maps
- GA component assessment maps
- Deposit-derived predictors
- Features with unresolved unacceptable leakage risks

Process layers individually or through bounded raster windows.

Use scientifically appropriate aggregation methods for continuous, categorical and normalized criteria. Do not apply the same aggregation blindly to every raster.

Preserve missingness and coverage information.

## Stage 5 — Construct labels

Use the supplied mineral deposits workbook.

Reproduce and verify the preliminary filtering funnel:

1. Named deposit records
2. Valid coordinates
3. Records within the study area
4. Iron oxide copper-gold deposit group
5. Tennant Creek-type copper-gold
6. Ernest Henry-type copper-gold
7. Deposits inside the final modelling footprint
8. Unique positive grid cells

Join deposits spatially to grid cells.

Deduplicate multiple deposits falling into the same cell.

Represent all remaining cells as unlabelled, not confirmed geological negatives.

Keep deposit names, coordinates and label provenance available for auditing, but prevent them from entering the predictor feature set.

## Stage 6 — Build the final feature table

Use Polars for tabular transformations, joins and Parquet storage.

Use GDAL, Rasterio, GeoPandas, Shapely, PyProj and NumPy where their respective GIS or numerical functionality is required.

Create a reproducible table containing, as appropriate:

- cell_id
- Grid row and column
- Projected coordinates
- Latitude and longitude
- Eligible geological features
- Coverage indicators
- Missing-data indicators
- Label status
- Spatial block ID

Maintain a separate schema describing every column, data type, units, meaning, provenance and modelling eligibility.

Prepare deterministic spatial block IDs suitable for future spatial cross-validation using blocks of at least 50 km.

Save the processed dataset as Parquet. Do not commit large generated datasets to Git.

## Stage 7 — Verification

Implement automated tests covering:

- Coordinate transformations
- Grid alignment
- Deterministic cell IDs
- Grid boundary conditions
- Raster extraction
- NoData handling
- Feature eligibility
- Spatial joins
- Label deduplication
- Schema consistency
- Data leakage prevention
- Reproducibility

Run the actual pipeline on local data and verify its outputs.

Measure execution time, peak memory and generated dataset size.

Respect the 8 GB RAM laptop constraint. Avoid loading all raster layers simultaneously.

Use the existing dependency management system. Do not unnecessarily introduce new frameworks.

## Stage 8 — Documentation and learning

Update the appropriate existing documentation and add a concise Phase 1A report covering:

- What was done and why
- Dataset transformation diagrams
- Actual feature-table examples
- Before-and-after dataset structures
- Label counts
- Feature coverage maps
- Assumptions and sensitivity results
- Tests and resource measurements
- Remaining limitations

Keep explanations accessible to someone who understands ordinary tabular ML but is learning GIS and geology for the first time.

Update GOAL.md and WORK_LOG.md through their existing repository locations.

## Parallel agent coordination

A separate worktree agent is investigating scientific and technical audit issues.

You own the production pipeline implementation. Do not modify the other agent's worktree or merge its branch while it is still working.

Record findings that the audit agent should investigate.

## Completion conditions

Phase 1A is complete when:

- Real eligible raster values have been extracted.
- A deterministic geographical grid exists.
- Actual IOCG labels are mapped to the grid.
- A reproducible real feature table exists.
- Coverage and missingness are documented.
- Leakage restrictions are enforced.
- Tests pass.
- The pipeline's limitations and assumptions are explicit.

Inspect the staged diff and create a concise Conventional Commit summarizing the actual changes. Never commit raw data, secrets or unnecessary generated artifacts.

Do not push automatically.

Stop after Phase 1A. Provide a handoff showing what works, actual dataset statistics, remaining blockers and what Phase 1B should implement.

Do not proceed to model training without my approval.
