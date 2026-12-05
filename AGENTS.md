# AGENTS.md - GeoMine repository instructions

## Read before acting
- Read `GOAL.md`, `WORK_LOG.md`, and the current task in `prompt.md`. Locate the actual assignment PDF, job description, previous dataset guide, and raw files. Respect any narrower repository instructions.
- The current phase is Phase 0: data discovery, education and planning. Implement only discovery scripts, documentation and exploratory notebooks. Stop for owner review before production pipeline, API, UI, LLM integration, or deployment.
- The brief is the authority for assessment requirements; actual local observations and official Geoscience Australia (GA) metadata are authorities for data facts. A prior AI-generated guide is a hypothesis source, not proof. Report conflicts rather than resolving them silently.

## Work safely and reproducibly
- Inspect the repository tree, Git status, existing configuration and environment first. Preserve user changes, directory conventions, and useful work. Never reset, delete, overwrite raw sources, commit, push, create branches/worktrees, or publish without explicit permission. Do not expose keys or personal hiring material.
- Discover paths instead of hardcoding an unknown machine path. Use project-relative paths or documented environment overrides. Keep the original ZIP, workbook and whole `.gdb` directory intact. Never rename internal geodatabase files. No duplicate full-size extraction unless needed and approved.
- Laptop budget: WSL/Linux, 8 GB RAM, CPU only, limited disk. Run at most one memory-heavy GIS operation at a time; cap threads and raster windows, inspect free space, avoid full raster stacks and unnecessary copies. No paid service, GPU, system-wide installation, destructive cleanup or unapproved large download. Prefer existing project environment/lockfiles; document minimal compatible dependencies. If missing, attempt a safe project-local setup; otherwise explain the exact blocker and command needed.
- Use Polars for tabular analysis, Parquet and summaries; GDAL/OpenFileGDB, Rasterio, Pyogrio, GeoPandas, Shapely and PyProj where appropriate for GIS operations. GeoPandas/pandas or NumPy are acceptable at spatial library/model interfaces; explain the conversion. No dependency additions just for decoration.
- Never invent layers, metadata, units, coordinates, counts, labels, measurements, model metrics or successful execution. Separate VERIFIED_LOCAL, VERIFIED_SOURCE, INFERRED and UNVERIFIED. Cite local paths, layer/field names, commands, source links and access dates. Unknown is a valid result.

- For every Python or notebook change, run `uv run ruff format <changed files>` and `uv run ruff check <changed files>`. Before returning, run `uv run ruff format --check .` and `uv run ruff check .`; fix failures. Ruff configuration in `pyproject.toml` covers Python files and notebooks.

## Dataset lineage and versioning
- Maintain `docs/data/DATA_LINEAGE.md` as the human-readable map of each `data/` dataset to its source and creating phase/stage. Mark lineage as VERIFIED_LOCAL, VERIFIED_SOURCE, INFERRED or UNVERIFIED; do not infer a creating stage from folder names alone.
- Use DVC for dataset versions. Keep DVC metadata (`.dvc` files, `dvc.yaml`, `.dvc/config`) in Git and data contents in DVC storage. Configure and document a remote before adding large raw data; never silently create a second full-size local copy or claim version tracking is active when `dvc status` cannot verify it.
- For each derived dataset, record the producing command/code revision, input dataset versions or source hashes, parameters, output paths, and a manifest/schema. Keep raw sources immutable. Use `dvc repro` only for declared reproducible stages; do not make generated data appear reproducible without a successful run.
- When changing data, update the lineage map and relevant stage manifest, then verify DVC status and the Git diff. Do not check large data contents into Git as a substitute for DVC.

## Scientific non-negotiables
- Target IOCG in the specified Tennant Creek-Mount Isa region, not all mineral deposits. Positives are deduplicated known IOCG cells; others are unlabelled, not proven absent. Verify classifications and coordinate datum.
- CRS: inspect originals; use EPSG:3577 or justified metric equal-area CRS for distances/grid; transform API/display coordinates explicitly. Preserve NoData/coverage flags and a common aligned grid. No treating missing data as true zero by default.
- GA component/final potential maps are comparison-only; no use as features or labels. No known-deposit-derived model feature (including distance or density). Distance to deposits can be used after scoring for greenfield target selection.
- Do not infer eligibility from names alone. Exclude unknown-provenance and label-derived proxies from training until resolved. Fit label-dependent preprocessing only within training folds. Spatial blocks >= 50 km; never use random CV for headline metrics. Report AUC against unlabelled/background, capture at 5/10/20% area, success-rate curve, and count of held-out deposits. Scores are rankings, not discovery probabilities.
- The production prototype will need four geological components (source, energy, pathway, deposition), a transparent baseline, a data-driven model, explanations/coverage, a typed API, a map, and a tool-grounded analyst. Phase 0 must not claim those are complete.

## Coordination and changes
- Delegate to separate agents if the runtime supports them. Coordinator owns `GOAL.md`, `WORK_LOG.md` and `docs/data/3_NEXT_STEP.md`; data researcher owns inventory/dictionary/introduction; educator owns notebooks and small samples. Avoid overlapping file edits. If delegation is unavailable, run the same roles sequentially and say so.
- Heavy notebooks wait for the data researcher's verified inventory and path/CRS/eligibility handoff. Coordinate resource use. Do not modify another agent's files without agreement.
- Update `GOAL.md` living-state section when facts, decisions, risks or phase completion change. Do not rewrite the original problem, assessment requirements, leakage rules or approval boundary. Log evidence and reason for each material update in `WORK_LOG.md`; append, never erase prior entries.
- For ambiguous requests, use the brief and repo context for harmless reversible defaults and record them. Ask only for material decisions or inaccessible inputs that cannot be resolved safely. Do not proceed past Phase 0 because a notebook runs.
- Before returning: check actual outputs, notebook execution status, relative paths, data size, leakage, Git diff/status, and unfinished work. A partial result with precise blockers is preferable to fake completion. End with a brief report, suggested next action, and stop.
