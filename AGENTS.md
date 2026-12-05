# AGENTS.md - GeoMine repository instructions

## Read before acting
- Read `.agents/context/GOAL.md`, `.agents/context/WORK_LOG.md`, and the active prompt under `.agents/prompts/`. Locate the assignment PDFs under `.venv/problem-statement/`, the previous guide under `docs/data/archive/`, and the raw files. Respect any narrower repository instructions.
- The owner authorized the Phase 3 local integration through `.agents/prompts/p3/03-prompt-phase-3-merge.md` on 2026-12-05. Its scope is importing the Inspect V3 frontend, reusing the local serving contract and linking the offline snapshot to the canonical processed data. It does not authorize retraining, new scientific features, a live LLM analyst or deployment.
- The brief is the authority for assessment requirements; actual local observations and official Geoscience Australia (GA) metadata are authorities for data facts. A prior AI-generated guide is a hypothesis source, not proof. Report conflicts rather than resolving them silently.

## Work safely and reproducibly
- Inspect the repository tree, Git status, existing configuration and environment first. Preserve user changes, directory conventions, and useful work. Never reset, delete, overwrite raw sources, commit, push, create branches/worktrees, or publish without explicit permission. Do not expose keys or personal hiring material.
- Discover paths instead of hardcoding an unknown machine path. Use project-relative paths or documented environment overrides. Keep the original ZIP, workbook and whole `.gdb` directory intact. Never rename internal geodatabase files. No duplicate full-size extraction unless needed and approved.
- Laptop budget: WSL/Linux, 8 GB RAM, CPU only, limited disk. Run at most one memory-heavy GIS operation at a time; cap threads and raster windows, inspect free space, avoid full raster stacks and unnecessary copies. No paid service, GPU, system-wide installation, destructive cleanup or unapproved large download. Prefer existing project environment/lockfiles; document minimal compatible dependencies. If missing, attempt a safe project-local setup; otherwise explain the exact blocker and command needed.
- Use Polars for tabular analysis, Parquet and summaries; GDAL/OpenFileGDB, Rasterio, Pyogrio, GeoPandas, Shapely and PyProj where appropriate for GIS operations. GeoPandas/pandas or NumPy are acceptable at spatial library/model interfaces; explain the conversion. No dependency additions just for decoration.
- Never invent layers, metadata, units, coordinates, counts, labels, measurements, model metrics or successful execution. Separate VERIFIED_LOCAL, VERIFIED_SOURCE, INFERRED and UNVERIFIED. Cite local paths, layer/field names, commands, source links and access dates. Unknown is a valid result.

- For every Python or notebook change, run `uv run ruff format <changed files>` and `uv run ruff check <changed files>`. Before returning, run `uv run ruff format --check .` and `uv run ruff check .`; fix failures. Ruff configuration in `pyproject.toml` covers Python files and notebooks.
- For frontend changes, work from `frontend/` with Node 24.x and the locked dependencies. Run `npm run typecheck`, `npm test` and `npm run build`; never hand-edit compiled JavaScript or CSS in `frontend/dist`. The Python snapshot tests are the authority for snapshot/input/code parity.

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
- The full prototype needs four geological components (source, energy, pathway, deposition), a transparent baseline, a data-driven model, explanations/coverage, a typed API, a map, and a tool-grounded analyst. Report only completed phases as delivered.

## Coordination and changes
- Delegate separate, nonoverlapping workstreams when the runtime supports them and the task warrants it. Agree on file ownership and coordinate memory-heavy GIS work.
- Update `.agents/context/GOAL.md` living-state section when facts, decisions, risks or phase completion change. Do not rewrite the original problem, assessment requirements or leakage rules. Log evidence and reason for each material update in `.agents/context/WORK_LOG.md`; append, never erase prior entries.
- For ambiguous requests, use the brief and repo context for harmless reversible defaults and record them. Ask only for material decisions or inaccessible inputs that cannot be resolved safely. Do not infer authorization for a later phase from a successful notebook or test run.
- Before returning: check actual outputs, notebook execution status, relative paths, data size, leakage, Git diff/status, and unfinished work. A partial result with precise blockers is preferable to fake completion. End with a brief report, suggested next action, and stop.
