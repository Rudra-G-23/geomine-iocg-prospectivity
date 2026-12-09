# WORK_LOG.md 

Purpose: preserve evidence, decisions, failures, AI usage and handoffs across sessions. The coordinator is the single writer; other agents return entries for the coordinator to append. Record real elapsed time only if measured; otherwise write unknown. Do not record secrets, absolute personal paths or raw sensitive metadata.

## Logging Rules

- Record one entry per meaningful work unit, not per tool call.
- Group related actions into a single entry.
- Keep entries short, factual, and bullet-based.
- Include only fields relevant to the work performed.
- Omit empty fields instead of writing "N/A" or "Unknown".
- Do not log routine file reads unless they produce a useful finding.
- Never invent measurements, results, or completed actions.
- Clearly distinguish verified findings from assumptions.
- Do not duplicate information already documented elsewhere.
- Update GOAL.md only when the project's living state changes.
- Preserve historical entries. Append corrections when necessary.

## Entry Format

```
### YYYY-MM-DD HH:MM TZ | Agent role | Work item

**Status:** Completed / Partial / Blocked
**Summary:** What was done and why.

<!-- Include the following fields ONLY when relevant. -->

- **Files:** Important files read, modified, or generated.
- **Findings:** Relevant evidence, metrics, and observations.
- **Changes:** What was implemented, corrected, or generated.
- **Validation:** Tests or checks performed and actual results.
- **Decision:** Important decision and its rationale.
- **Uncertainty:** Assumptions or unresolved scientific questions.
- **Resources:** Measured RAM, disk, or runtime when significant.
- **Sources:** External references, URLs, and access dates.
- **Reproduction:** Essential commands, parameters, and versions.
- **Blocker:** Problem encountered and recovery attempted.
- **Next:** Remaining action or handoff.
- **GOAL.md:** Meaningful living-state changes.

## Context Management

- Read GOAL.md first to understand the current project state.
- Read only the latest relevant WORK_LOG.md entries.
- Search older entries by topic, date, file, or decision as needed.
- Never load the entire work log by default.
- Avoid repeating historical findings in new entries.

---
```


## Initial entry

- Phase: 0
- Status: instructions prepared; no local dataset inspection or notebook execution performed by these instructions
- Decision: inventory actual files, then execute a small teaching workflow; stop before production implementation
- Evidence: assignment and earlier guide identified in GOAL.md; exact local paths and layer inventory to be established
- Next: repository preflight and data researcher handoff


### 2026-12-02 UTC | Coordinator | Phase 0 discovery, education and planning handoff
Status: completed with explicit scientific blockers
Objective: execute the master prompt through local input discovery, inventory, bounded teaching notebooks, reconciliation and an approval-gated next-step plan.
Files read: `AGENTS.md`, `.agents/context/GOAL.md`, this log, `.agents/prompts/prompt.md`, both assignment PDFs, `docs/data/GEOMINE_DATASET_GUIDE.md`, local raw directory metadata, criteria workbook metadata, and inventory/notebook artifacts. The GA data and publications page was checked on 2026-12-02; it confirms the 2024 major-deposits compilation record but did not resolve the supplied-workbook datum or Appendix C classification rule.
Commands and versions: `gdalinfo --version` and `ogrinfo --version` reported GDAL 3.12.2. `uv sync` created the project-local Phase 0 environment. `python scripts/inspect_data.py` passed its smoke test. Notebook validation found 6/4/3/2 executed code cells in notebooks 0/1/2/3 respectively, with zero output errors.
Observed evidence: archive `data/raw/zip/130587_00_1.zip` has 1,008 members, 102,321,657 on-disk bytes and 5,293,311,299 uncompressed member bytes; extracted source is 4.8 GB. Inventory records 32 readable input raster subdatasets and 10 GA comparison raster subdatasets. Inputs report EPSG:4283, 10,464 by 9,006 pixels, approximately 0.000833333 degree resolution and bounds 132.79468..141.51468 E/-21.69049..-14.18549 N. Label funnel is 1,094 named, 1,069 numeric coordinate, 178 brief-bounds, 29 exact IOCG-group records, split 19/10. Full evidence is in `docs/data/inventory.json` and `docs/data/1_DATA_DICTONARY.md`.
Interpretation and uncertainty: S/D/P/T family meanings are locally supported by the criteria workbook, but every normalised input raster remains excluded pending provenance/leakage review. GA assessment outputs are comparison-only. The study-area vector is blocked by OpenFileGDB CDF support; label datum, valid footprint and snapped/deduplicated positive cells remain unknown. No real feature table, model, metric, score or target was claimed.
Changed/generated files: project dependency declaration and lockfile; `docs/data/1_DATA_DICTONARY.md`, `2_DATA_INTRO.md`, inventory CSV/JSON files, `3_NEXT_STEP.md`, `scripts/inspect_data.py`, four executed notebooks, the small Phase 0 sample manifest admitted by `.gitignore`, and GOAL living state.
Validation performed and actual result: inventory smoke test produced 43 logical entries; machine-readable inventories contain no absolute personal paths; `git diff --check` passed. Four clean-kernel notebook executions had zero output errors. No full raster stack or model run was attempted.
Resource usage: preflight recorded 713 GB free disk, 7.0 GiB available RAM and 6 CPUs; raw extracted data 4.8 GB; notebook sequence approximately 27 seconds. Full-pipeline resource use unknown.
Decision and rationale / alternatives: retain an empty feature allowlist and stop at the Phase 0 approval boundary. Using the normalised assessment rasters or guessing the mask/datum would violate the leakage and reproducibility rules. A 5 km EPSG:3577 grid remains the proposed first experiment, not an executed label grid.
Blockers and recovery attempted: OpenFileGDB/GDAL metadata access worked for rasters but could not decode the CDF-backed investigation-area vector. Rasterio likewise cannot read the FileGDB CDF raster path. The fallback is a documented CDF-capable reader or authoritative mask, followed by provenance review. No unapproved large download, raw-data mutation or system installation was attempted.
AI usage: Codex coordinator and two delegated workstreams for read-only inventory, documentation, notebook creation/execution and planning; elapsed time unknown. Web search was used only to check official GA publication availability.
Handoff / next action: owner should review `docs/data/3_NEXT_STEP.md` and explicitly approve Stage 1 evidence resolution before any production pipeline, API, UI, model or deployment work.
GOAL.md living-state changes: Phase 0 findings, environment, inventory, notebook status, blockers, resource observations and approval gate updated on 2026-12-02.

### 2026-12-02 UTC | Coordinator | Phase 0.5 data access resolution and practical learning
Status: completed within the Phase 0 boundary
Objective: resolve bounded raster access, inspect local/official provenance evidence, repair practical learning notebooks and document whether real modelling may begin.
Files read: `AGENTS.md`, `.agents/context/GOAL.md`, this log, `.agents/prompts/prompt.md`, both assignment PDFs, all Phase 0 data documentation and inventories, four notebooks, `Metadata Statement180920.docx`, `IOCG Assessment Criteria Table.xlsx`, `149917_01_1.xlsx`, official GA focus-area and deposit-compilation methodology material on 2026-12-02.
Commands and versions: GDAL CLI 3.12.2; Rasterio 1.5.2 linked to GDAL 3.12.2; absolute OpenFileGDB `gdal_translate -srcwin 4000 4000 256 256`; project-local `jupyter execute --inplace --timeout=180` without `--allow-errors`; Polars 2.2.0 for teaching-table transformations and Parquet.
Observed evidence: absolute `D3_norm_int` FileGDB bounded extraction yielded 516..658. Rasterio's driver registry lacks OpenFileGDB, while supplied TIFFs are readable. Input TIFF NoData is 2147483647, `Blank_raster` NoData is 127, and the FileGDB/TIFF grids differ by one row/column and a slight offset. The supplied Shapefile candidate mask is one EPSG:4283 polygon, 133.5..141 E and -21..-15 N. The 44 by 18 criteria table maps S/D/P/T to the four components. The local metadata statement documents assessment mappable proxies and subjective derivative buffers/cut-offs.
Interpretation and uncertainty: normalisation alone is not leakage proof. The assessment-proxy derivation and unverified label dependence mean no input passes the real-model allowlist. GA outputs remain comparison-only. Appendix C classification meaning was corroborated from GA methodology, but the supplied Appendix A workbook datum and the candidate mask's modelling semantics remain unknown.
Changed/generated files: `scripts/inspect_data.py`; `docs/data/archive/inventory.json`, `layer_inventory.csv`; `docs/data/docs/1_DATA_DICTONARY.md`, `2_DATA_INTRO.md`, `3_NEXT_STEP.md`; four existing notebooks; the small synthetic teaching Parquet and manifest; this log and GOAL living state.
Validation performed and actual result: inventory regeneration produced 43 logical entries: 32 assessment proxies, 10 comparison rasters and one readable mask. `git diff --check` passed. All four notebooks executed with no `--allow-errors` and zero stored error outputs: code cells/figures were 5/2, 4/2, 6/2 and 5/1. They showed 65,536 valid real bounded pixels, a 330-cell projected-mask demonstration, and a synthetic 400-row, 20-positive-like Parquet table. The synthetic model reported pooled out-of-fold AUC 0.801 and capture at 5/10/20% 0.25/0.25/0.25; these are not real results.
Resource usage: only bounded 256 by 256 pixel extraction and small synthetic tables; full feature-pipeline resource use remains unknown.
Decision and rationale / alternatives: use the bounded GDAL-to-temporary-TIFF bridge when FileGDB pixels must be inspected through Rasterio. Do not use supplied TIFF and FileGDB pixels together until explicitly aligned. Retain an empty feature allowlist and stop before production implementation.
Blockers and recovery attempted: direct Rasterio FileGDB opening cannot work with this build's registered drivers. The CDF mask copy is unreadable, but the package's Shapefile counterpart provides a candidate footprint. Workbook datum, mask semantics and source-level eligibility remain external evidence decisions.
AI usage: Codex coordinator with a data-research role and notebook-education role; tools used for local inspection, documentation, bounded extraction, notebook execution and official-source lookup; elapsed time unknown.
Handoff / next action: owner should approve or decline the Phase 1 evidence-resolution gate in `docs/data/docs/3_NEXT_STEP.md`. Do not start API, dashboard, chatbot or production pipeline.
GOAL.md living-state changes: Phase 0.5 access, footprint, NoData, eligibility and practical-learning evidence recorded on 2026-12-02.

### 2026-12-02 UTC | Coordinator | Phase 1A provisional real-data table
Status: completed as a reproducible provisional extraction; Phase 1B modelling remains gated by provenance and datum evidence.
Objective: build a fixed-origin 5 km EPSG:3577 grid, extract four real geological criteria, map known IOCG records and document limitations.
Files read: `AGENTS.md`, `.agents/prompts/03-prompt-phase-a1.md`, GOAL and prior work log, Phase 0 inventories and docs, four notebooks, both original assignment PDFs, criteria workbook, metadata statement, supplied GeoTIFFs, FileGDB subdatasets and label workbook. A temporary `pypdf` reader outside the project environment resolved the initially missing PDF text utility.
Commands and versions: project `.venv/bin/python -m geomine_iocg_prospectivity.phase1a`; GDAL `gdalinfo -json` and bounded `gdal_translate`; Rasterio, PyProj, GeoPandas and Polars from the existing project environment; `.venv/bin/python -m unittest discover -s tests -v`; `/usr/bin/time -v`.
Observed evidence: 17,830 centroid-in-polygon 5 km cells; 1,094 named -> 1,069 numeric -> 178 brief-bounds -> 29 IOCG (19/10 subtypes) -> 16 polygon records -> 14 unique positive cells. Four provisional S6/D3/P3/T1b1 input TIFF criteria have valid values in all selected cells. GDA94/GDA2020/WGS84 interpretations yield the same 14 positive cell IDs; GDA2020 maximum point shift relative to GDA94 is 1.77 m in this local transformation, WGS84 0 m. Four FileGDB/TIFF layers each matched at 4,096 corresponding sample locations, despite different grid origins and dimensions. Full statistics and map: `docs/data/docs/5_PHASE_1A_REPORT.md`.
Interpretation and uncertainty: input proxies are assessment-derived and only provisionally extraction-eligible; hidden label dependence is not ruled out. Workbook datum and focus polygon modelling authority are unverified. WGS84 zero displacement may reflect an identity/ballpark transformation. TIFF/FileGDB sample agreement is not whole-raster equivalence. Non-positive cells are unlabelled.
Changed/generated files: pipeline module, explicit feature allowlist, seven tests, Phase 1A assumptions and report, feature map, GOAL living state, `.gitignore`; ignored local `data/processed/` Parquet, audit, schema and manifest.
Validation performed and actual result: seven tests pass; `git diff --check` passed. Local table has 22 columns, unique cell IDs and 14 positive rows. Rebuild produced the same SHA-256 for main Parquet: `499982d83b7803bd7caa118582520df1d7991a704105e5a3256b9f1673bcb979`.
Resource usage: first build 17.84 seconds wall time, 868,544 KiB peak RSS; main Parquet 318,057 bytes and local audit 5,145 bytes. No full intermediate raster or full raster stack.
Decision and rationale: use TIFF counterparts consistently because Rasterio reads their declared NoData and masks; choose supplied focus polygon before label inspection; treat four geophysical assessment inputs as provisional until independent lineage audit. The selected polygon and criterion sample enable a real-data engineering table without claiming a validated model feature set.
Blockers and recovery attempted: workbook metadata search found no datum declaration. A temporary project-local PDF reader allowed direct review of the original brief and job description without changing project dependencies. Source-level label independence and footprint semantics require authoritative confirmation.
AI usage: Codex coordinator plus one documentation subagent; local code, data inspection, tests and report. No model training.
Handoff / next action: review Phase 1A report and provenance evidence; obtain datum and footprint confirmation before authorizing Phase 1B modelling. No push.
GOAL.md living-state changes: Phase set to 1A; real table, label counts, resource measurement, provisional allowlist and Phase 1B gate recorded.

### 2026-12-02 14:29 UTC | Coordinator | Integrate independent Phase 0 audit with Phase 1A
Status: completed; Phase 1B modelling remains gated.
Objective: merge the independent science/notebook audit after Phase 1A was committed and the primary worktree was clean, reconcile context, and verify the integrated repository.
Files read: `.agents/prompts/02-prompt-phase-0-audit.md`, `docs/data/audit/` deliverables, `docs/data/docs/4_PHASE_1A_ASSUMPTIONS.md`, `5_PHASE_1A_REPORT.md`, Phase 1A grid code/tests, original assignment brief and job description under ignored `.venv/problem-statement/`, GOAL living state, and both branch diffs. The brief controls the GA assessment-map exclusion even though the 2019 study describes deposit points as excluded from map calculation.
Commands and versions: `git worktree list`, `git status`, `git merge --no-ff --no-commit fix/phase0-audit`, `.venv/bin/python -m unittest discover -s tests -v`, `.venv/bin/jupyter execute --inplace --timeout=180` on four notebooks without `--allow-errors`, notebook JSON output inspection, local Markdown link check, `git diff --check`. Project environment: Python 3.13, GDAL CLI 3.12.2, Polars 2.2.0.
Observed evidence: Phase 1A commit `96268f2` preceded audit merge; primary worktree was clean. Audit branch commits `37f6fdd` and `bd9b13a` provided 31-row criterion matrix plus undefined `Blank_raster`, source/datum/footprint/raster findings, and notebook fixes. Phase 1A uses a `(0,0)` grid origin while the teaching notebook uses `(-2500000,-2500000)`; the physical 5 km boundaries coincide but ID strings differ. Real joins use Phase 1A IDs. The four provisional geophysical TIFF features and 14 unique positive cells remain engineering outputs, not approved modelling evidence.
Interpretation and uncertainty: workbook datum, focus-polygon modelling semantics and source-level label independence remain unverified. The paper's retrospective no-deposit-input statement does not override the brief's categorical rule against GA component/final maps as model features or labels. P2a/P2b parameter rationale references known IOCG positions. Synthetic pooled OOF AUC 0.801 mixes fold score scales and is only a diagnostic.
Changed/generated files: audit docs, knowledge source, four executed teaching notebooks, GOAL living state, this appended entry, and targeted corrections to Phase 0 next-step and Phase 1A assumptions docs. No raw source or Phase 1A production module changed.
Validation performed and actual result: seven Phase 1A unit tests passed. Four notebooks executed without `--allow-errors`; no code cell remains unrun and no stored exception output exists. GDAL still prints `ERROR 6` diagnostics while bounded FileGDB reads succeed. Active documentation links and `git diff --check` passed before merge commit.
Resource usage: integrated tests about 3.8 seconds and notebook execution about 27.4 seconds wall time; peak RSS not measured in this integration pass. No full raster stack or duplicate extraction.
Decision and rationale: preserve the Phase 1A `(0,0)` real grid convention, keep criterion eligibility provisional, and leave Phase 1B training behind datum/footprint/provenance review. The audit's corrected PDF discovery is documented in its separate log.
Blockers and recovery attempted: original PDFs were initially missed because they are inside ignored `.venv/`; located and read before merge. No remaining merge conflict.
AI usage: Codex coordinator plus three read-only geological/GIS/ML audit subagents; local tools and official sources; elapsed agent time unknown.
Handoff / next action: owner reviews `docs/data/docs/5_PHASE_1A_REPORT.md` and `docs/data/audit/SCIENTIFIC_AUDIT.md`, resolves authoritative datum, mask and source lineage, then decides whether Phase 1B may begin. No push.
GOAL.md living-state changes: inventory criterion count clarified, Phase 1A provisional table and audit findings reconciled, notebook status and verification updated, risks and decision gate retained.

### 2026-12-02 UTC | Coordinator | Phase 1A final verification
Status: partial scientific finalization; NOT READY for Phase 1B.
Authorization: owner explicitly invoked `.agents/prompts/p1/02-prompt-phase-a1.1.md`; its Phase 1A scope supersedes stale Phase 0 instructions. Stayed on feat/setup; preserved user prompt relocations.
Evidence: original assignment and role PDFs read using existing /tmp PDF reader; context, audits, raw inventory, criteria workbook and local outputs reviewed by coordinator and three requested research agents.
Reproduction: pipeline failed with FileNotFoundError for moved allowlist; repaired current path. Added serial extraction of five GA final maps into isolated comparison Parquet/schema, and rejection test for component-map masquerading. Reference SHA-256 remains 499982d83b7803bd7caa118582520df1d7991a704105e5a3256b9f1673bcb979.
Observed: 17,830 x 22 table, 14 positive cells, 17,816 unlabelled; four adjacent positive blocks (1/4/1/8). All ten Ernest Henry records have valid pixels in all 31 criteria but are outside polygon. No datum assignment changes. Zero remains data. D2b/D2c descriptions corrected against workbook.
Decisions: preserve four-feature reference and footprint; no newly eligible features based on incomplete independent provenance; 29 unresolved and two design exclusions. Explicit empty training_features in extraction config. No training or downstream development.
Outputs: five requested reports, criterion eligibility JSON, spatial and quality scripts/results/maps, knowledge update and comparison artifacts. Full candidate grid statistics and fractional coverage remain unfinished; precise source and footprint questions drafted, not sent.
Validation: real pipeline exit 0, 33.76 seconds, peak 887,640 KiB RSS; reference 318,057 bytes; comparison 172,196 bytes. Nine unit tests pass. Quality and spatial scripts executed successfully by agents. Existing notebooks unchanged and inspected for stored execution errors, not re-executed. No commits, push, raw modification or large download.
AI use: coordinator and three requested research agents. Total investigation elapsed time not measured; no claim to have spent three hours.
Handoff: review PHASE1A_FINAL_REPORT.md and PHASE1B_HANDOFF.md; resolve material scientific questions before approving Phase 1B.
### 2026-12-02 UTC | Coordinator | Dataset lineage and DVC readiness
Status: lineage documented; DVC tracking not activated.
Objective: map current `data/` contents to their source/creating stage, establish persistent dataset-versioning instructions, and use DVC where safely possible.
Evidence: inspected current Git status, `.gitignore`, raw inventory/guide, sample manifest, Phase 1A manifest/schema/report, GOAL and prior work log. `data/raw/` is approximately 4.9 GB. `data/processed/` contains ignored generated Parquet/JSON outputs; only manifest/schema are Git-visible. `data/samples/` contains a synthetic teaching Parquet and manifest. The Phase 1A manifest lists the provisional table plus audit/comparison outputs. `dvc` is unavailable in PATH and `.venv/bin/dvc` is absent; no DVC configuration or remote exists.
Changes: added `docs/data/DATA_LINEAGE.md`; added dataset lineage/versioning requirements to `AGENTS.md`. No dataset bytes, raw sources, existing user changes, or DVC metadata were modified.
Decision: did not attempt an unconfigured `dvc add data/raw`; that would leave a 4.9 GB dataset in local cache without shared storage and may duplicate local contents. Lineage and current DVC status are explicitly documented as untracked. DVC activation requires an installed project-local DVC client and an owner-approved remote/storage location.
Validation: reviewed every current file in `data/processed/` and `data/samples/`; verified ignore rules and workspace free space. No DVC command could be run because the executable is unavailable. No tests run.
Handoff: configure a DVC remote with adequate capacity, install DVC in the project environment, then add raw, processed, and sample datasets as separate DVC-managed paths and verify `dvc status`/`dvc pull`. Update lineage with the resulting pointers and stage manifests.
### 2026-12-02 UTC | Coordinator | Initialize DVC for derived and sample datasets
Status: local DVC tracking active; raw sources intentionally excluded; no shared remote configured.
Objective: complete the requested DVC setup for data outside `data/raw/`.
Actions: installed DVC 3.67.1 as a project dependency (`pyproject.toml`, `uv.lock`); initialized DVC; configured the project-local cache at `.dvc/cache`; added DVC pointers for `phase1a_cells.parquet`, `phase1a_deposit_audit.parquet`, `phase1a_expert_comparison.parquet`, `phase1a_footprint_audit.parquet`, and `synthetic_spatial_ml.parquet`. Kept manifests and schemas in Git and updated ignore rules so processed-data pointers are not ignored. Removed the already Git-tracked synthetic Parquet from Git's index for DVC ownership; its working copy remains at the same path.
Evidence and verification: `uv run dvc status` reported `Data and pipelines are up to date.` All five data paths and pointer files exist. Processed and sample Parquet sizes total under 0.5 MB. `data/raw/` was not added or modified. DVC uses local cache only; no remote or off-machine backup is configured.
Handoff: commit DVC pointers/config and dependency changes with the project changes to retain version references. Configure and push to a shared remote if cross-machine recovery is needed. Continue to exclude raw data unless separately approved and storage is planned.

### 2026-12-03 04:43 UTC | Coordinator | data/processed README
Status: completed (documentation-only; no dataset changed)
Objective: user requested a README in `data/processed/` describing what was found.
Files read: all `data/processed/` files; `docs/data/DATA_LINEAGE.md`; `docs/phases/p1/phase-a2/docs/PHASE1A_FINAL_REPORT.md`, `FEATURE_SELECTION.md`, `FEATURE_QUALITY_ANALYSIS.md`, `PHASE1B_HANDOFF.md`; `.gitignore`; `.agents/context/GOAL.md`, this log.
Commands and versions: read-only Polars 2.2.0 re-check of shapes/counts/ranges/coverage/label funnel/positive clustering/expert isolation; `git ls-files data/processed`; `git check-ignore -v`; `uv run dvc status`; `date -u`. No GIS operation; no raw data touched; no tests re-run.
Observed evidence: 13 files on disk (4 DVC Parquet + 4 `.dvc` + 5 JSON); `phase1a_expert_schema.json` and `phase1a_spatial_verification.json` on disk but not Git-tracked; `data/processed/*` git-ignored with exceptions for `phase1a_manifest.json`, `phase1a_schema.json`, `*.parquet.dvc`.
Changed/generated files: created `data/processed/README.md`; added `!data/processed/README.md` exception to `.gitignore`; appended this entry. No dataset, raw source, manifest, schema or DVC pointer modified.
Validation performed and actual result: README written; ignore check after edit; `git diff --check`; `git status`; output listed. No modelling claims added; statuses marked VERIFIED_LOCAL vs UNVERIFIED per repo rules.
Resource usage: negligible; no heavy GIS operation.
Decision and rationale: single human-readable directory README; do not alter datasets or lineage facts; do not commit/push. Added gitignore exception so the README can be tracked, matching existing manifest/schema exception pattern.
Blockers and recovery attempted: none.
AI usage: coordinator read-only inspection + doc writing; time ~5 min measured.
Handoff / next action: owner review; remain at Phase 1A / NOT READY for Phase 1B; no training without approval.
GOAL.md living-state changes: none (no scientific fact/decision/risk change).

### 2026-12-03 UTC | Coordinator | Explain processed data for new readers
Status: completed (documentation-only; no dataset changed)
Objective: clarify what `data/processed/` means, what it contains, and why it matters.
Files read: `data/processed/README.md`, `data/processed/phase1a_manifest.json`, `data/processed/phase1a_schema.json`, `docs/data/DATA_LINEAGE.md`, `docs/phases/p1/phase-a2/docs/PHASE1A_FINAL_REPORT.md`, `.agents/context/GOAL.md`, this log, and `.agents/prompts/p1/02-prompt-phase-a2.md`.
Changes: added a plain-language overview and grouped inventory to the top of `data/processed/README.md`. Kept the existing detailed inventory and technical notes. No dataset or source file changed.
Validation: reviewed the resulting Git diff; `git diff --check` passed. No tests run because only documentation changed.
Handoff: none; existing Phase 1B approval gate remains unchanged.
GOAL.md living-state changes: none (no scientific fact/decision/risk change).

### 2026-12-03 UTC | Coordinator | Local Australian mineral deposits EDA
Status: completed within exploratory analysis; Phase 1B training remains gated.
Objective: use the local `data/raw/149917_01_1.xlsx` workbook in `notebooks/Australian_Mineral_Deposits_EDA.ipynb`, add the dataset download link, install notebook dependencies, and rerun locally.
Evidence: the local workbook and prior embedded workbook matched SHA-256 `615c5d1c6d3e45761efd427f0123b191c483c32e7f63b167f16acb2e07265aca`. The guide's `#dataset-download-link` anchor exists; the working relative link from `notebooks/` is `../docs/data/archive/GEOMINE_DATASET_GUIDE.md#dataset-download-link`.
Changes: removed the redundant embedded workbook, resolved the workbook from the repository root, added a clear missing-file error, updated setup/source/reproducibility text, and added the notebook's direct imports to `pyproject.toml` and `uv.lock`. `uv add` installed seaborn 0.13.2 and wordcloud 1.9.6 in the project `.venv`; existing libraries were reused. No raw data or other notebook was changed.
Validation: project-local Jupyter executed all 41 code cells with zero stored errors. Saved output reports Polars 2.2.0, Python 3.13.14, the local source path and matching hash, 1,094 deposit records, 306 original columns and 1,862 bibliography entries. `nbformat.validate` and `git diff --check` passed. The notebook is 11,273,723 bytes with saved output and no embedded XLSX bytes.
Execution note: the default sandbox blocked Jupyter's local kernel socket, so the successful run used elevated local socket access. No model training or production pipeline was run.
GOAL.md living-state changes: added the verified notebook execution and source status; no phase gate changed.

### 2026-12-03 UTC | Coordinator | Phase B1 engineering closure and Phase 1B preparation
Status: completed Phase B1 proposal; Phase 1B modelling awaits owner review of footprint and eligibility. No real-data model fitted.
Objective: follow `.agents/prompts/p1/prompt-phase-b1.md` to close Phase 1A engineering issues, compare two footprints, and design the next modelling phase.
Evidence read: original assignment and role PDF locations under `.venv/problem-statement/` (previously reviewed in repository audit); Phase A2 feature/quality/spatial research; 31-criterion workbook-derived review; raw TIFFs and investigation Shapefile through bounded analysis; current Phase 1A outputs and DVC pointers. The brief controls geographic scope and GA map isolation. Parent-source independence and workbook datum remain unverified.
Commands and results: rebuilt with `OMP_NUM_THREADS=1 POLARS_MAX_THREADS=2 .venv/bin/python -m geomine_iocg_prospectivity.phase1a`; ran `scripts/verify_phase1a_spatial.py`, `scripts/phase1a_quality.py`, and `docs/phases/p1/phase-b1/analyze_footprints.py`; ten unit tests passed; `uv run dvc status` reported data and pipelines up to date; `git diff --check` passed. Main Phase 1A Parquet SHA-256 remained `499982d83b7803bd7caa118582520df1d7991a704105e5a3256b9f1673bcb979`.
Observed evidence: repaired both audit script paths. One authoritative extraction configuration contains four provisional geological inputs and an empty training permission list; the builder rejects promotion through that list. Builder manifest now hashes source inputs, code/config and its five outputs, including expert comparison/schema, and records exact sizes. The spatial verification JSON is generated by the separate script. No shared DVC remote exists; clean-checkout regeneration instructions and their limits are in `docs/data/DATA_LINEAGE.md`.
Footprint result: supplied polygon yields 17,830 5 km cells, 16 Tennant records, 14 unique positive cells and four positive-bearing 50 km blocks. The brief box with four-criterion sampled valid support yields 30,380 cells, 17 Tennant plus ten Ernest Henry records, 25 unique positive cells and twelve positive-bearing blocks. Its 25-point rule is sampled support, not exact full-area coverage. A predeclared east/west two-fold split with a 50 km boundary exclusion retains 10 or 15 training positive cells; nearest test/training positive centroids are 605.8 km apart. Region and subtype are confounded, and two folds give unstable metrics.
Decision and rationale: propose regional valid-data footprint because it reflects the assignment scope and locally observed geological coverage, independently of model metrics or positive yield. Propose S6/D3/P3/T1b1 as a conditional four-component training core under explicit residual provenance risk, with P4/T1c1 as predeclared coverage/lineage-reviewed expansion. Exclude P2a/P2b, deposit-derived inputs, undefined Blank_raster and GA potential maps from training. Preserve zero and missingness distinctly. No production model or downstream product begun.
Outputs: `docs/phases/p1/phase-b1/PHASE1B_PLAN.md`, `FOOTPRINT_COMPARISON.md`, bounded analysis script, JSON and block CSV; Phase 1A engineering, manifest/schema, documentation and test repairs; updated GOAL living state and this appended log. Existing user changes to `data/processed/README.md`, prompt files and notebooks were preserved; no commit, push, raw modification or large download.
Remaining decisions: owner approval of the regional footprint, sampled coverage rule and conditional feature eligibility. Source-level parent provenance and workbook datum remain disclosed uncertainties. Before modelling, freeze input versions and proposed folds, then run regional extraction and test actual shared support. DVC local cache is not cross-machine storage.
AI usage: coordinator plus two delegated agents for engineering and footprint analysis; elapsed time not measured.

### 2026-12-03 UTC | Coordinator | Phase 1B modelling and validation

**Status:** Completed for owner review.
**Summary:** Followed `.agents/prompts/p1/04-prompt-phase-b2.md` and recorded Abhirup's reviewer clarifications verbatim in `docs/phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md` and GOAL living state. Built the full input-raster footprint with four geological criteria, retained the polygon reference, and ran geometric baseline, regional logistic and bagged logistic validation against a fixed GA expert map.
- **Findings:** 30,380 cells; 27 covered IOCG records, 25 positive cells; 12 positive-bearing blocks. Baseline zeroes 29,319 cells, 19 positives. Logistic AUC west/east 0.447/0.474; bagged 0.595/0.774. Detailed fold captures, curves and limitations are in `docs/phases/p1/phase-b2/PHASE1B_REPORT.md`.
- **Outputs:** Phase 1B Parquets, manifests, schema, DVC pointers, model pickle, two executed notebooks, figures, 20 spaced greenfield candidates and report. Raw inputs unchanged.
- **Reproduction:** `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 POLARS_MAX_THREADS=2 .venv/bin/python scripts/run_phase1b.py`; provenance and hashes in `data/processed/phase1b_manifest.json` and phase report `validation_summary.json`.
- **Uncertainty:** workbook coordinate datum, source-level feature provenance, regional/subtype confounding, sparse positives, zero-veto proxy failure, exact fractional raster coverage and cross-machine DVC retrieval remain unresolved.
- **Validation:** 21 unit tests passed; both new notebooks executed all code cells with no stored errors; `dvc status` up to date and `git diff --check` passed.
- **Next:** Owner reviews scientific findings before production API/UI/analyst development.

### 2026-12-03 UTC | Coordinator | Organize Phase 1B review package

**Status:** Completed.
**Summary:** Grouped Phase 1B figures, validation results and the serialized model under `figures/`, `results/` and `model/`, with a new folder README. Updated the reusable ML writer, both notebooks, report and live context links to the new paths.
- **Validation:** Re-ran the ML writer and both notebooks; all 12 notebook code cells executed without stored errors. The 21 unit tests passed, report links resolve, `dvc status` is up to date and `git diff --check` passed. Fold metrics, assignments and target CSV bytes match the previous committed outputs.
- **Decision:** Kept the feature eligibility configuration and main report at the package root so the dataset manifest and review entry point remain stable. No scientific method or dataset selection changed.

### 2026-12-03 UTC | Coordinator | Add Ruff formatting and lint checks

**Status:** Completed.
**Summary:** Added Ruff to the project development dependencies and lockfile, configured Python 3.13 formatting and focused lint rules for Python files and notebooks, formatted the existing code, and documented commands in `README.md` and `AGENTS.md`. Preserved the pre-existing notebook 4 execution-count edit.
- **Validation:** `uv run ruff check .` and `uv run ruff format --check .` pass; 21 unit tests pass; Phase 1B pipeline rebuilt successfully after source formatting. Fold assignments and validation metrics match the prior committed results. `dvc status` reports up to date; `git diff --check` passes.
- **Reproducibility:** Regenerated Phase 1B manifest and validation summary so code hashes match the formatted modules. No Parquet DVC pointer changed.
### 2026-12-04 UTC | Coordinator | Phase 1B.5 exploratory model improvement

Status: completed E0 verification and fixed E1-E3 experiment; selected expanded geological baseline as development serving ranking. Phase 2 awaits owner review.
Evidence: read Phase B3 prompt, original B2 report/results, 31-criterion eligibility review, original workbook-derived descriptions and current Parquets. HEAD was `dbae168`, exactly the external-review commit. Three independent investigations reviewed geology, baseline and validation. The experiment plan and eight-feature configuration were written before new extraction and fitting. Four new GA input rasters were read serially; original artifacts and raw data were preserved.
Command: `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 POLARS_MAX_THREADS=2 uv run python -m geomine_iocg_prospectivity.phase_b3`. Observed: 30,380 same cells, 25 positives, all eight features valid; E2 zeros 28,040 versus E0 29,319. West/east E2 AUC 0.581/0.761; expanded logistic 0.143/0.331; expanded bagged 0.431/0.759. Details and tie-aware capture in `docs/phases/p1/phase-b3/results/metrics.csv`. The west improvement and east decline are exploratory because the same deposits informed the plan. P2a/P2b and GA expert outputs remain excluded from predictors.
Artifacts: `data/processed/phase_b3_cells.parquet` with DVC pointer, versioned feature config, manifest, fixed-split metrics and curves, fold-relative positive ranks, selected baseline map, 20 spaced targets, and Phase 2 contract. The full-data bagged pickle is retained only as a comparison; its exact mean-logit contributions are stored in the cell artifact. Distances use all coordinate-valid workbook deposits across commodities and are post-score filters.
Validation: 24 unit tests passed; notebooks 4 and 5 executed with no error outputs. Ruff format/check for changed Python and notebooks passed. Timed run 27.31 s wall, peak RSS 920,644 KiB. Local DVC status reported up to date. No commit, push, production API, UI or analyst work.
Limitations: workbook coordinate datum remains assumed GDA94; source-level parent independence remains unverified; geographic subtype shift and only 25 positives limit claims; DVC has no shared remote. Next action: owner reviews B3 selection and Phase 2 handoff.

### 2026-12-04 UTC | Coordinator | Organize processed datasets by creating phase

Status: completed local file organization; no commit or push requested.
Evidence: inventory of `data/processed/`, DVC pointers/status, active code, notebooks, tests and references. Moved Phase 1A outputs to `data/processed/phase-1a/`, Phase 1B outputs to `phase-1b/` and B3 output to `phase-b3/`, retaining original filenames and Parquet bytes. The prior detailed README is preserved in `docs/data/archive/PROCESSED_README_2026-12-03.md`; the new root README maps current roles and paths.
Changes: updated active code readers/writers, notebook paths, tests, current reports, GOAL and DATA_LINEAGE. Original Phase 1A/B manifests remain unchanged historical records with flat-path output keys. The regenerated B3 manifest records current locations and hashes. Adjusted `.gitignore` to keep nested DVC pointers and schemas/manifests in Git while ignoring Parquet contents.
Verification: `uv run dvc status` reports up to date; 24 unit tests pass; B3 experiment reran on the same 30,380 cells and 25 positives; notebooks 4 and 5 executed with zero errors. Raw sources and historical model results were not changed. DVC still has no shared remote.

### 2026-12-04 UTC | Coordinator | Explain processed files and publish organization

Status: processed-data guide expanded and repository publication requested by owner.
Evidence: inspected all eleven Parquet schemas and row counts in the three phase folders before writing `data/processed/README.md`. The guide now explains every Parquet and JSON file in plain language, distinguishes historical and current footprints, and states the DVC/GitHub availability limit. The phase-folder move, active path updates and B3 manifest were verified in the preceding entry.

### 2026-12-04 UTC | Phase 2 documentation workstream | Authorization and contract draft

Status: Phase 2 in progress on new `feat/phase-2-api` branch; endpoint measurements and full integration still pending.
Authorization: owner explicitly requested a branch from `feat/data-pipeline` and directed `.agents/prompts/p2/01-prompt-phase-2.md`, superseding the stale Phase 0 stop line in AGENTS.md.
Evidence read: original project objective and previous work log; Phase B3 model selection, handoff, eight-feature configuration, manifest and validation metrics; current API, explanation and serving contract source. Original assignment brief and job description locations verified under `.venv/problem-statement/`; prior guide located under `docs/data/archive/`.
Changes: created `docs/phases/p2/PHASE2_REPORT.md`, `API_CONTRACT.md`, `EXPLANATION_ENGINE.md`, `PHASE3_HANDOFF.md`; corrected active instructions and source paths in `AGENTS.md`; set current authorized phase and added living-state entry in GOAL; appended a Phase 2 note to the knowledge source. These documents distinguish selected E2 from exploratory E3, preserve zero/missing distinction, and reserve `/ask` and map for later phases.
Verification: B3 manifest reports 30,380 cells, 25 positives, eight-feature coverage, E2 zero count 28,040 and selected score transform. B3 metrics CSV reports E2 west/east AUC 0.581/0.761 with 15/10 held-out positive cells. API examples, tests, endpoint timing and resource usage require the integrated service run and are not yet claimed.
Remaining: reconcile docs with final API schemas, record measured responses/tests/resource use, add distance artifact lineage after its stage manifest and DVC pointer are available, verify links and Git diff.

### 2026-12-04 UTC | Coordinator and delegated workstreams | Phase 2 API completion

Status: Phase 2 API and faithful E2 explanations implemented on `feat/phase-2-api`; map and grounded analyst remain later phases.
Evidence: the owner approved `.agents/prompts/p2/01-prompt-phase-2.md`; `docs/phases/p1/phase-b3/feature_config_v1.json` and `results/manifest.json` identify the selected E2 artifact; `data/processed/phase-b3/phase2_distance_manifest.json` records the new post-score distance output. The B3 manifest now identifies the selected serving family as the expanded geological baseline and labels the bagged intercept as an evaluated alternative.
Outputs: `src/geomine_iocg_prospectivity/serving_contract.py`, `explanation.py`, `api.py`, `scripts/build_phase2_distances.py`, the DVC-tracked `phase_b3_deposit_distances.parquet`, its manifest, API/explanation/contract tests, Dockerfile, and four Phase 2 documents. Updated GOAL, AGENTS, knowledge source, processed-data guide and data lineage. Raw sources and prior model alternatives remain intact.
Verification: local FastAPI TestClient loaded and validated the 30,380-cell artifact; `/health`, `/cell`, `/explain` and `/targets` returned real project data. The inspected example `r-473_c184` has score zero, average-rank percentile 46.15042791310072 and tied zero deposition criteria; response explicitly rejects treating this tie as moderate prospectivity. `/targets?n=1` selected `r-332_c101` at 118.70991425887999 km from the nearest coordinate-valid workbook record. Example locations near Cloncurry and Tennant Creek both returned HTTP 200 and zero scores. The full `uv run python -m unittest discover -s tests` suite passed 36 tests in 7.127 s; `uv run ruff format --check .`, `uv run ruff check .`, `git diff --check`, and local `uv run dvc status` passed.
Measured resource use: one in-process TestClient run recorded startup 1.198 s, first `/cell` 107.13 ms, `/explain` 8.68 ms, `/targets?n=3` 43.63 ms, and Python-process peak RSS 337.8 MiB including imports and TestClient. These are single-run local observations, not service latency guarantees.
Limitations and handoff: a Dockerfile was added but `docker info` reported Docker unavailable in this WSL 2 distro, so image build remains unverified. Fractional raster coverage was not established; the explanation returns an unknown thin-coverage indicator instead of inventing confidence. Workbook datum, parent-source independence and exploratory model selection remain limitations. The Phase 3 map handoff is `docs/phases/p2/PHASE3_HANDOFF.md`; `/ask` is reserved for a later grounded analyst phase. No commit or push was requested.

### 2026-12-04 UTC | Phase 2 closure corrections | External review follow-up

Status: targeted Phase 2 corrections implemented on `feat/phase-2-api` after external review of commit `441102f`; no model retraining or score-method change. The map and analyst remain later work.
Evidence and changes: `.agents/prompts/p2/02-prompt-phase-2-fix.md` requested Docker startup closure, geological target reasons, zero-score exclusion, balanced explanations, thin-coverage investigation, typed response schemas, full-region map data, actual deposit locations and exact acceptance locations. `Dockerfile` includes the distance manifest and startup artifacts; `.dockerignore` excludes unnecessary context. API returns cell-specific positive-score targets with a geological reason, favorable and limiting evidence and explicit zero-component geometric-mean explanation. Typed health, meta, explanation and geographic responses are documented in `docs/phases/p2/API_CONTRACT.md`. Full-region `/layers/score/grid` returns fixed-origin EPSG:3577 triples; deposit records and positive cell centroids have separate overlays.
Verification: exact `/explain` coordinates Cloncurry `(-20.70, 140.50)` and Tennant Creek `(-19.65, 134.19)` returned HTTP 200 for `r-451_c175` and `r-422_c45`; both score zero because deposition responds at zero. `/layers/score/grid` returned 30,380 triples, 475,510 JSON bytes, in 110.39 ms in one local TestClient run. `/layers/known-deposits` returned 28 actual in-footprint IOCG workbook records across 26 audit cell IDs, one outside serving coverage; the serving table has 25 positive cells. `/targets?n=500` returned 223 spaced positive-score cells and no zero-score targets. A bounded `S6_norm_int` pixel-center check found indicative valid fractions 0.9868 (3,098 samples) at `r-473_c184` and 1.0 (3,178 samples) at `r-466_c17`; no validated all-feature thin-coverage measure exists, so the API returns unknown.
Checks: `uv run python -m unittest discover -s tests -q` passed 43 tests in 7.371 s; `uv run ruff format --check .` reported 32 formatted files; `uv run ruff check .`, `uv run dvc status` and `git diff --check` passed. Static Docker COPY inspection found all source paths, including `phase2_distance_manifest.json`; Docker image build remains unverified because Docker is unavailable in this WSL distribution. Workbook datum remains an unverified GDA94 assumption. No commit or push requested.

### 2026-12-05 UTC | Coordinator | Integrate Inspect V3 frontend into canonical repository

Status: completed local Phase 3 integration on `feat/phase-3-map-and-ai-analyst`; no commit, push, branch, deployment, retraining, snapshot re-export or scientific-value change.
Authorization and evidence: owner supplied `.agents/prompts/p3/03-prompt-phase-3-merge.md`. Compared the working tree with the extracted `geomine-pharse3-review.zip` (260 shared files, 0 different) and with the extracted V3 donor at `/home/rudra/projects/geomine-ui-inspect-v3` (962 files, six shared text files different). Verified the three serving Parquets against DVC pointers and donor copies by SHA-256; `uv run dvc status` reported up to date. The donor contains a partial Python subset only, so the canonical local package, `api.py`, DVC state, raw data and historical reports were retained.
Changes: imported the V3 frontend source, locked dependencies, 345-file offline snapshot, six-file basemap, rebuilt 355-file `dist`, e2e harness, exporter, basemap builder, snapshot tests, Phase 3/UI documentation, donor prompts, `AI_USAGE.md`, `docs/data/DATA_USAGE.md` and its audit. Added `frontend/.env.example`, `docs/integration-v3/{MERGE_AUDIT.md,FILE_DECISIONS.csv,DELETIONS_AND_EXCLUSIONS.md,DATA_LINKAGE.md,INTEGRATION_REPORT.md,evidence/}`, and `data/processed/phase-3` provenance copies. Merged `README.md`, `AGENTS.md`, `.gitignore`, GOAL, WORK_LOG and `DATA_LINEAGE.md` by meaning. Added pytest 9.2.0 as a development dependency. No unique file was deleted; Windows `*:Zone.Identifier` sidecars, the donor's duplicate Python subset and donor `ruff.toml` were excluded. Pre-existing files edited or merged were backed up to `/home/rudra/backups/geomine-p3-merge-20261205T040146Z/` with `RESTORE_MANIFEST.json`.
Verification: 43 unittest tests and 20 imported snapshot tests passed; Ruff format/check passed on 35 Python files. `npm ci` installed 73 packages with no vulnerabilities; TypeScript passed; 167 frontend tests across 10 files passed; production build transformed 326 modules and produced 355 `dist` files (345 snapshot, 6 basemap), byte-identical to the donor preview. All 344 declared snapshot outputs and all 7 input/4 code hashes match local canonical artifacts; `public` and `dist` snapshot/basemap copies match. FastAPI returned 200 for both acceptance cells (`r-451_c175` Cloncurry, `r-422_c45` Tennant Creek), both score zero with deposition zero and `thin_coverage: null`; five 30,380-cell grid routes, 28 known deposits, 25 positive cells and 20 saved targets also returned 200. Vite API mode used the real `/api` proxy and loaded `r-451_c175`; the static snapshot preview made only local requests and loaded `r-422_c45`; both browser checks had no console/page errors. Screenshots are in `docs/integration-v3/evidence/`.
Limitations: no DVC remote; snapshot and `dist` are intentionally Git-ignored and must be distributed or regenerated separately; Docker remains unavailable; no live LLM, `/ask`, dynamic snapshot targets or production server; browser checks covered Chromium at 1440×900 only; installed Node 24.18.0 satisfies `>=24 <25` but is older than `.nvmrc` 24.22.3. Full evidence and the suggested next action are in `docs/integration-v3/INTEGRATION_REPORT.md`.

### 2026-12-05 UTC | Coordinator | Verify Phase 3 paths and local runtimes

**Status:** Completed with environment limitation.
**Summary:** Rechecked the current repository after the Phase 3 file-location move and verified the canonical frontend, snapshot assets, API artifacts and documentation paths.

- **Changes:** Corrected stale current links from `docs/integration-v3/` and the old Phase 3 directories to `docs/phases/p3/merge/integration-v3/`, `docs/phases/p3/merge/p3-inspect-v3/`, `docs/phases/p3/merge/p3-refresh/`, and `docs/phases/p3/LOCAL_RUN.md`.
- **Validation:** `npm run typecheck`, `npm test` (167 tests), `npm run build`, `uv run ruff format --check .`, `uv run ruff check .`, snapshot tests (20 passed), and DVC status with `DVC_SITE_CACHE_DIR=/tmp/geomine-dvc-cache` passed. A fresh FastAPI instance on port 8001 returned validated health/metadata, both acceptance explanations, targets, all five complete grids, and both overlays. The static preview served index, snapshot metadata, basemap manifest and built assets on port 5173.
- **Blocker:** The repository's documented port 8000 was occupied by a stale prior uvicorn process that did not answer requests and could not be controlled from this session. The fresh API instance was healthy on an unused port; no application routing was changed. The combined `unittest discover`/TestClient command also timed out in this sandbox, while the isolated snapshot suite and fresh network API checks passed.
- **Next:** Stop the stale port-8000 process in the owning terminal, then rerun the documented API-mode browser smoke check through the Vite `/api` proxy.

### 2026-12-05 UTC | Coordinator | Integrate and verify grounded Phase 4 Analyst

**Status:** Local integration complete with provider and browser limitations; no commit or push.

**Authorization and changes:** Read `.agents/prompts/p3/p3-map/01-prompt-phase-3.md`, the supplied `.agents/prompts/p4/01-integrate-grounded-analyst.md`, `README_PHASE4.md` and the implementation archive. Applied the archive's conflict-checking installer after a clean dry-run. Added the grounded analyst backend, schemas, allowlisted tools, grounding validator, provider controls, evaluator and coverage producer. Adapted the existing `AnalystPanel.tsx` to preserve all ten examples, selected-cell behavior, evidence visuals, map focus actions, OpenLayers map and snapshot mode. Added production `httpx` and updated API metadata/documentation. No geological score, model artifact, historical metric, label, raw source or snapshot changed.

**Evidence:** `uv run uvicorn geomine_iocg_prospectivity.analyst_app:app --host 127.0.0.1 --port 8000` started successfully. `/health`, `/meta`, `/analyst/status` and `/analyst/capabilities` returned HTTP 200; 30,380 cells and `phase-b3-v1` matched. Ollama 0.32.6 was reachable and `qwen3:1.7b` was already installed, so no model pull was necessary. Explicit Groq mode without a key returned deterministic fallback; auto mode selected Ollama and then fell back after strict fact-selection rejection. No Groq inference was run because no key was configured.

**Verification:** 92 Python tests plus 7 subtests passed; the Phase 4 suite passed 29 tests; `npm run typecheck`, 167 frontend tests, production build, `uv run ruff format --check .` and `uv run ruff check .` passed. `scripts/build_phase4_coverage.py` processed all eight real TIFF inputs serially and reported 30,380 cells, zero thin cells and zero positive-score thin cells. Deterministic and Ollama ten-question transcripts are under `eval/phase4_results/`: both have 9 PASS, 0 FAIL and Q8 BLOCKED; Ollama used zero model answers and delivered verified fallback for the model-dependent questions. The unseen native-tool check did not pass with the local model.

**Limitations:** The current environment lacks Chromium/Chrome and Playwright, so live Analyst click-through screenshots and browser console verification were not rerun; existing Phase 3 browser evidence remains historical. Docker was not run. Q8 is honestly unknown/blocked, not a pass. Full evidence and launch instructions are in `docs/phases/p4/PHASE4_TEST_REPORT.md` and `README_PHASE4.md`.


## 2026-12-05 — Repository organization and real-data product verification

Owner authorization: full repository organization, raw-to-app workflow, Docker lifecycle,
future model build preservation, clean documentation, and a safe local synchronization
prompt. No remote Git writes, image publishing, or Pages deployment were performed.

Read all 99 source Markdown documents structurally and reviewed active scientific and
engineering contracts with the supplied brief/JD. Inventory accounts for 561 original
payload files; 29 historical navigation links repaired and 3 duplicate groups retained.
Reusable helpers moved into the Python package with compatibility launchers. Added safe
nested raw extraction, complete pipeline, provenance/cache DAG, validated immutable bundles,
atomic activation/recovery, combined web app, Compose and future GHCR workflows. Preserved
E2 scoring and scientific limitations; current map/API/analyst share artifacts and coverage.

VERIFIED_LOCAL: official two raw downloads rebuilt successfully (first extraction/build
118.105s; final source build 77.584s); optional legacy branch 95.450s; cached rerun 8.789s with
8 cached stages plus fresh validation. Final active build organized-final-20261205.
117 Python tests + 7 subtests passed; 175 frontend tests passed; TypeScript/build/Ruff and
wheel build passed. 13 actual HTTP checks passed. Analyst 9 pass / 0 fail / 1 blocked, 10 grounded,
0 accepted LLM answers. Q8 remains blocked because sampled thin cells=0. Compose actual
rendering passed for default/Ollama/GHCR; no Docker daemon runtime or fresh browser test.
Chromium acquisition returned 403. See docs/engineering/VERIFICATION.md and JSON receipts.
Original changed/relocated bytes preserved in docs/archive/pre-reorganization/; source and
delivery manifests support safe merging without overwriting local raw data or secrets.

2026-12-05 local synchronization: merged the reorganized `geomine-organized-product.zip`
(SHA-256 `343f0f40441874673c09f1413ce7c1654bb54e80984309e45958cd2057d7b9a1`) into a new
branch `feat/sync-organized-product` from HEAD `b66fa9d`, without commits or pushes. The
1,482-file delivery manifest verified exactly; 108 paths were added, 70 baseline-matching
paths replaced, 428 unchanged, 875 delivered generated outputs left for local rebuild, and
three local-only paths preserved. One uncommitted local deletion of the historical Phase 4
prompt was resolved by restoring the source file. Pre-edit backup of 498 files
(83,623,086 bytes) is at `/home/rudra/learn/geomine-sync-backup-20261205T091428Z`, with
`FILE_DECISIONS.csv`, hashes and restore mapping under
`docs/engineering/local-sync/20261205T091428Z/`.

VERIFIED_LOCAL: `python3 geomine.py pipeline` passed all 9 stages in 169.163 s and activated
run `20261205T091553703264Z` / model `phase-b3-v1` (30,380 cells, 25 positive, 28,040
zero-score, 28 known deposit records, 20 saved targets), bundle SHA-256
`4b15486b1745b3a0f9f903db336291ec11eaf45ffbfcf1e37291bbc85be17477`. Checks: 117 Python
tests + 7 subtests, 175 frontend tests across 11 files, typecheck, production build, Ruff
format/check, `dvc status`, 13 HTTP checks, and headless Chromium map/candidate/cell/analyst
interaction with no console or request errors. Analyst remained deterministic (9 pass, 0
fail, 1 blocked, 0 model used); no live LLM is claimed. App is running at
`http://127.0.0.1:8000/`, with the current listener PID recorded in
`/tmp/opencode/geomine-app.pid`. Docker Compose could not run because Docker Desktop WSL
integration is disabled; that verification remains blocked. Report:
`docs/engineering/local-sync/20261205T091428Z/SYNC_REPORT.md`.

2026-12-06 canonical dependency cleanup: removed the root `requirements-export.txt` and
updated the current Phase 3 exporter documentation to use the project `pyproject.toml`
and `uv.lock` via `uv sync --frozen` and `uv run`. Historical manifests and archived
evidence were preserved; no generated files or scientific artifacts were changed.

VERIFIED_LOCAL: with `UV_CACHE_DIR=/tmp/geomine-uv-cache`, `uv sync --frozen` succeeded;
`uv run pytest -q tests/test_snapshot.py` passed 20 tests; Ruff format/check passed for
the exporter, snapshot pipeline and snapshot tests; the exporter `--help` command passed;
and `git diff --check` passed. The root export requirements file is absent. The first
validation attempt hit the sandbox's read-only default uv cache and was rerun successfully
with the temporary project-specific cache.

2026-12-07 provenance and README merge follow-up: hardened `git_revision()` so an artifact
root nested inside a Git checkout is not mistaken for a Git checkout itself, preserving
`None` for ZIP-style roots. Restored the Docker operations disclosure section that was
present on `main` but omitted from the merged README.

VERIFIED_LOCAL: `tests/test_pipeline.py` passed 16 tests; Ruff format/check and
`git diff --check` passed. The selected pre-push suite still reaches the known API
`TestClient` startup hang after partial progress; no new failure was observed in the
focused pipeline tests.

2026-12-06 development version and GHCR workflow readiness: changed the package version
from `0.1.0` to `0.1.0.dev0` in `pyproject.toml` and `uv.lock`. Added `attestations: write`
and `id-token: write` to the manual GHCR container job because it enables BuildKit
provenance and SBOM attestations. No image was published.

VERIFIED_LOCAL: `UV_CACHE_DIR=/tmp/geomine-uv-cache uv lock --check` passed; installed
package metadata reports `0.1.0.dev0`; and `git diff --check` passed. GitHub Actions and
GHCR publication were not executed from this checkout.

2026-12-06 follow-up: the requested package version is `0.0.1`; synchronized the editable
package entry in `uv.lock` with the existing `pyproject.toml` value. `uv lock --check`,
package metadata inspection, and `git diff --check` passed.

### 2026-12-05 — P1/P2 — Map intelligence

Implemented presentation/workflow changes only. E2 and serving schema preserved. Fresh: 35
Python regression tests, 4 pure frontend assertions (Node adapter), 55 TS/TSX syntax
transpiles, 12 browser fixture assertions. Full real-data, locked frontend and real
OpenLayers acceptance blocked; local verification required. Evidence and limitations:
`docs/product-next/p12/RELEASE.md`.

### 2026-12-05 — P3/P4 — Explain and candidate review

Implemented presentation/workflow changes only. E2 and serving schema preserved. Fresh: 35
Python regression tests, 8 pure frontend assertions (Node adapter), 60 TS/TSX syntax
transpiles, 22 browser fixture assertions. Full real-data, locked frontend and real
OpenLayers acceptance blocked; local verification required. Evidence and limitations:
`docs/product-next/p34/RELEASE.md`.

### 2026-12-06 — P12+P34 sync on `feat/map-explain-candidate-review`

Manually reconciled accepted P1/P2, product-refinement, P12 and P34 onto base `57ed626`; did not
apply P34 over original Phase 4, overwrite current Docker/GHCR/organization changes, delete removed
paths, expose secrets, or touch raw/processed/model/snapshot/DVC artifacts. Verified supplied
archive SHA-256s `c09209534682c5ef84d0bbe704f84479a6fb54b954ba5057e911ed476e742348`
(P12) and `85a661e6c0f76feeda9bb3aae914add5b799ca2a592ec0a043962dfb2c0820f4`
(P34); P34 manifest base hash matches actual P12. Current `.agents/prompt/` + historical
`.agents/prompts/` retained; current GOAL/WORK_LOG/README history retained.

Reused unchanged `phase-b3-v1` / `20261205T091553703264Z`, bundle `4b15486b1745b3a0f9f903db336291ec11eaf45ffbfcf1e37291bbc85be17477`.
Integration fixes: OpenLayers zoom accessible names; QA-only Playwright CSP bypass + settled
linked-camera comparison; actual-app guide invalidation restores captured range + safe restart;
laptop check. Added `frontend/e2e/verify_p34_interactions.py`; CSP remains unchanged. No
scientific output changed.

VERIFIED_LOCAL (Python 3.13.14 / uv 0.13.6; Node v24.18.0 / npm 11.16.0; actual output in report):

- `python3 geomine.py doctor`: passed; raw/workbook/build/model/Compose checks.
- `uv sync --frozen`: passed; `uv run ruff format --check .`: 79 passed; `uv run ruff check .`: passed.
- `uv run pytest -q`: **119 passed + 7 subtests**, 1 Starlette deprecation warning.
- `npm ci --no-audit --no-fund`; `npm run typecheck`; `npm test`; `npm run build`; `npm run test:integration`:
  passed; **14 files / 186 tests** twice; 339 modules; real snapshot; no lock edit.
- `python3 geomine.py serve --port 8010` (separate unrelated 8000 container untouched); `/api/health`
  and `/api/meta`: validated `phase-b3-v1`, **30,380 cells**, `phase-2-v1`, `versioned_bundle`.
- Separate QA env `/tmp/opencode/geomine-p34-qa`, Playwright 1.65.3 + cached Chromium; no production
  dependency lock. Final `verify_map_workflows.py --stage p12`: PASS; final `--stage p34`: PASS;
  final `verify_p34_interactions.py`: all seven PASS. Actual desktop 1440x900, laptop 1024x768,
  mobile 390x844; no overflow/page errors/external requests; no `/api/ask`.
- P34 auto-play + reduced-motion + selection invalidation + restoration; P12/P34 range/ties/missing;
  pin cap four/removal; one synthetic aborted canonical-detail request + Retry details; serial
  `/api/explain`; no model data modified. No formal perf/WCAG audit.

BLOCKED (not passed): `dvc` CLI absent / `uv run dvc status` cannot spawn; no DVC pointers changed.
Docker daemon present, but final `GEOMINE_IMAGE=geomine-iocg-prospectivity:p34-review docker compose
build app` failed on SciPy download timeout (attempt 1) and Docker Hub `docker/dockerfile` TLS timeout
(attempt 2); no final image, no Compose up/ps, no containerized browser check, no registry/publish.
No live-provider LLM acceptance or production scientific validation. `python` command not found;
`python3` used. Native Node 24.18.0 vs `.nvmrc` 24.22.3 recorded. `python geomine.py` literal not run;
`python3` launcher passed. No push/remote changes. `git diff --check` passed.

Full evidence incl. changed-file decisions, invariants, screenshots, blockers and next action:
`docs/product-next/local-verification/20261206-p34/README.md`.

### 2026-12-09 UTC | Merge remote main into P12/P34 feature branch

Fetched `origin/main` at `e661366` and merged it into clean
`feat/map-explain-candidate-review` at `c3c60dc`. Resolved overlapping P12/P34 map,
candidate and guide UI with main's Analyst response, model details, server-configured
Groq provider, settings layout, Git hooks and showcase. Retained the feature branch's
map navigation and settings shortcut. The main branch changed only a generated B3
manifest runtime field, breaking the existing snapshot input hash; retained the
feature branch's manifest matching the validated snapshot. No scientific values,
raw inputs or serving bundle were regenerated.

Fresh checks: `uv lock --check`, `python3 geomine.py doctor`, `uv run pytest -q`
(120 passed, 7 subtests passed), repository-wide Ruff format/check, frontend
`npm run typecheck`, `npm test` (186 passed), `npm run lint`, `npm run build`,
`npm run test:integration` (186 passed), and `git diff --cached --check` passed.
These checks do not establish live-provider, browser, container or deployment
acceptance for this merge.
### 2026-12-06 UTC | Coordinator | Push and commit quality gates

**Status:** Workflow and local-hook integration completed; full Python suite verification is blocked by an API TestClient startup hang in this environment.

Updated `.github/workflows/ci.yml` so every branch push and pull request runs the complete
Python test suite, Ruff format/lint, frontend lint/typecheck/unit tests/build, and a
non-publishing container build. Documented automatic push checks and tag/manual GHCR behavior
in `.github/workflows/README.md` and `docs/engineering/RELEASING.md`. Preserved the existing
uncommitted local pre-commit and pre-push hooks, which run Ruff/frontend lint on commit and
Python/frontend tests on push.

Verification: frontend typecheck, lint, 175 unit tests, and production build passed. Ruff
format and lint passed. Full `pytest -q` collected 117 tests but hangs at
`tests/test_api.py::ApiTests::test_acceptance_coordinates_and_zero_explanation` during
`TestClient(app).__enter__`; a 30-second focused timeout reproduced the hang. Direct API
lifespan execution completed in 3.8 seconds. `git diff --check` passed before the latest edits.

2026-12-06: added versioned `.githooks/pre-commit` and `.githooks/pre-push` scripts plus
`scripts/install-git-hooks.sh`. Pre-commit runs Python Ruff format/lint checks and the
frontend lint command; pre-push runs the Python tests, frontend typecheck, and frontend
tests. Added the frontend `lint` script using the TypeScript compiler's no-output static
check. The managed checkout's read-only `.git/config` prevented activating
`core.hooksPath` locally; the installer remains available for normal writable checkouts.

VERIFIED_LOCAL: Ruff format/check passed with `UV_CACHE_DIR=/tmp/geomine-uv-cache`; frontend
lint and typecheck passed; frontend tests passed with 11 files and 175 tests. The full
Python suite reached the first API test during verbose collection but did not complete
within 90 seconds, so the pre-push Python test verification remains incomplete in this
environment.

2026-12-06 correction: normal CI and the local pre-push hook now run the existing
dataset-independent Python test set. Full data-dependent tests remain in the manual
`integration.yml` workflow after `geomine.py pipeline --download` creates the required
artifacts. This prevents clean clones from failing on missing generated data.

2026-12-06 product-refinement integration: branch `enh/ai-analyst-chat-interface`
was created from `enh/ghcr`; the donor ZIP and sync prompt are preserved under
`docs/archive/enh-analyst-chat-interface/`. The donor was extracted to a sibling temporary
directory and merged file by file rather than copied wholesale. Newer local work was kept:
GHCR release-tag automation, `docs/engineering/RELEASING.md`, canonical `.agents/prompts/`
paths, the README dashboard image, and the local product report path. Added the settings and
evidence conversation UI, session-only provider state, request-scoped credential forwarding,
candidate-spacing explanation, Docker cache/ownership refinements, local quality scripts and
product-refinement records. No raw data, generated bundle, model registry, notebook,
snapshot, `.env` or donor duplicate path was committed.

VERIFIED_LOCAL: `uv sync --frozen`; Ruff format/check; dataset-independent Python subset 65
passed; full data-dependent suite 119 passed plus 7 subtests (using temporary copies of the
existing validated artifacts and raw inputs); frontend typecheck; 178 frontend tests; `npm run test:integration`
178 passed; production build 331 modules; `docker compose config --quiet`; app image
`sha256:900eadb6f34d3458d72b2af3b8d4068bdcb71fe42d4cffe12e67545f63716356`
(344,763,457 bytes). The image imported the installed package without `/app/src` or
`PYTHONPATH` as non-root. A read-only mount of the existing bundle returned validated
30,380 cells, model `phase-b3-v1`, run `20261205T091553703264Z`, zero cell `r-451_c175`,
positive cell `r-332_c101` at 85.0, 20 candidates, and a grounded deterministic answer.
Browser checks covered desktop/mobile widths, zero and positive evidence, timestamp
disclosure, locked composer, Settings/Info, no console errors and no horizontal overflow;
snapshot mode made zero `/api/` requests. A test Groq key stayed in the password field and
was absent from storage, cookies, URLs and the page after reload; an invalid key returned
HTTP 400 without echo. Evidence:
`docs/product-refinement/qa/local-integration/README.md`.

BLOCKED: no live Groq/Ollama answer, no fresh pipeline build, no GitHub Actions run and no
GHCR publication. The worktree had no generated artifacts, so full data-dependent checks
used the existing main-checkout bundle through temporary read-only copies/mounts, which were
removed afterwards. These checks do not certify production hosting or scientific validity.

### 2026-12-07 UTC | Analyst model details and Docker startup diagnosis

Added a Model/API details disclosure below the live Analyst evidence disclosure. It reports
the response provider/model, configured provider, backend state, Groq/Ollama availability and
provider attempts without exposing credentials. The live provider status is passed from the
existing Analyst panel contract. Improved missing serving-artifact startup errors to name the
required pipeline and supported Compose command.

VERIFIED_LOCAL: Ruff format/check and `git diff --check` passed; frontend typecheck, 26 tests
with one expected generated-snapshot skip, and production build passed; `docker compose config
--quiet` passed. `python3 geomine.py doctor` confirmed the raw archive, workbook, active model
pointer and serving artifacts are absent in this checkout. Docker daemon access is denied here,
so healthy container startup remains unverified; the API test startup check was stopped after
reproducing the repository's known TestClient lifespan hang.

VERIFIED_LOCAL follow-up: `python3 geomine.py pipeline --download` found/downloaded the official
130587 archive and 149917 workbook, verified the extracted raw layout, reused valid cached
stages, and reached validation. The active bundle `20261207T011921327412Z` is present with
`phase-b3-v1`; `geomine.py doctor` and `geomine.py models list` report both raw inputs and the
active model. A direct Uvicorn startup completed application lifespan, but local socket access
is restricted in this environment. The validation command remains blocked by the known
TestClient startup hang.

### 2026-12-07 01:59 UTC | Frontend product refinement | Dashboard, Analyst and Settings cleanup

**Status:** Completed
**Summary:** Refined the dashboard chrome, Inspect cell action, Analyst feedback and Settings
hierarchy without changing scientific logic, scoring, API contracts or provider behavior.

- **Files:** `frontend/src/App.tsx`, `frontend/src/components/CellDetails.tsx`,
  `frontend/src/components/AnalystPanel.tsx`, `frontend/src/components/ProductSettings.tsx`,
  `frontend/src/styles/analyst.css`, `frontend/src/styles/inspect.css`,
  `frontend/src/styles/product.css`.
- **Changes:** Removed the redundant header `Explore` word/map icon and the Analyst settings
  icon; hid the `Evidence only` badge next to the Analyst title; removed the Inspect `Demo`
  badge; grouped and right-aligned the Analyst `Explain`/`Clear` context actions; added a
  numbered provider hierarchy (Provider, Groq, Local Ollama) with status/type badges in
  Settings. Selected-cell explanations now remove the previous selected-cell reply, show a
  spinner plus looping shimmer while reading, enforce a minimum 1.8 s visible loading state,
  and then append the fresh canonical explanation.
- **Validation:** `npm run typecheck` passed; `npm test` passed 12 files / 178 tests;
  `npm run build` passed (331 modules). Scoped `git diff --check -- frontend/src` passed; a
  repository-wide `git diff --check` reports trailing whitespace in a concurrently modified
  `.env.example`, which was left untouched.
- **Browser check:** Headless Chromium smoke checks against `geomine_iocg_prospectivity.web_app`
  at `127.0.0.1:8123` using the local serving bundle confirmed the revised desktop and mobile
  dashboard header, Settings hierarchy, Analyst header, right-aligned context actions, and the
  loading-to-answer transition for cell `r-332_c101`. This was a visual interaction check, not
  a full scientific or accessibility audit.
- **Uncertainty:** No live LLM provider answer was exercised because no provider was configured;
  the deterministic canonical cell explanation path was checked. The screenshots were temporary
  local QA captures and were not added to the repository.
- **Next:** Owner review of the revised product surfaces; no commit, push or publication was
  performed.

### 2026-12-07 02:01 UTC | Server-side Groq key enforcement

**Status:** Completed
**Summary:** Diagnosed the configured-key issue: the local `.env` had a Groq key but
`GEOMINE_ANALYST_PROVIDER=deterministic`, so Compose correctly started the API in
evidence-only mode. Removed the Groq key field and browser credential header from the
frontend, removed the backend session-key override, and set this local `.env` provider to
`groq` without recording the secret.

- **Validation:** Targeted Python analyst tests passed (31 tests); Ruff format/check passed;
  frontend typecheck passed; frontend tests passed (12 files / 178 tests); production build
  passed (331 modules); `docker compose config --quiet` passed and resolved the provider as
  `groq` with the key redacted.
- **Runtime limitation:** Docker/container startup and live Groq inference were not exercised
  because this environment cannot access the local Docker/app socket. The owner should recreate
  the app container and verify `/api/analyst/status` before claiming live provider success.

### 2026-12-07 02:20 UTC | Overlay source information

**Status:** Completed
**Summary:** Added an info icon and accessible popover to each Map Options overlay: Known
IOCG records now explain that they are original workbook coordinate locations, while positive
cell centres explain the deduplicated serving-grid cell labels and their distinction from
record locations. Added layout styling so the icons remain aligned with their controls.

- **Validation:** Frontend typecheck passed; frontend tests passed (12 files / 178 tests);
  production build passed (331 modules).

### 2026-12-07 02:34 UTC | Map Options close control

**Status:** Completed
**Summary:** Added a visible close/cancel X button to the open Map Options panel. It has
an accessible label and title, closes the panel through the existing state handler, and
preserves Escape and outside-click dismissal.

- **Validation:** Frontend typecheck passed; frontend tests passed (12 files / 178 tests);
  production build passed (331 modules).

### 2026-12-07 02:33 UTC | About & Help social links

**Status:** Completed
**Summary:** Updated Settings > About & Help with GitHub and LinkedIn links. Added reusable
GitHub and LinkedIn line icons, retained the project repository link, and added a styled
Connect section for the LinkedIn profile and GitHub project.

- **Validation:** Frontend typecheck passed; frontend tests passed (12 files / 178 tests);
  production build passed (331 modules).

### 2026-12-07 02:38 UTC | Analyst answer hierarchy and Local Ollama setup split

**Status:** Completed
**Summary:** Refined the Analyst answer surface and split the Local Ollama setup guidance
into two explicit, collapsible paths.

- **Files:** `frontend/src/analyst/LiveAnalystEvidence.tsx`,
  `frontend/src/components/ProductSettings.tsx`, `frontend/src/styles/product.css`.
- **Changes:** Settings > AI & providers > Local Ollama now offers two toggle sections:
  `Install manually with command` with the `ollama serve`/pull commands, copy action and
  installer link, and `Prompt for installation` with the guided setup prompt and Docker note.
  The Analyst `Read full grounded answer` control is now a highlighted card placed directly
  above the `Show … on map` action, renders the answer as a point-wise bullet list, and no
  longer draws a divider between the trigger and the answer text.
- **Validation:** `npm run typecheck` passed; `npm test` passed (12 files / 178 tests);
  `npm run build` passed (331 modules); scoped whitespace checks on the changed frontend
  files and `WORK_LOG.md` passed.
- **Browser check:** Headless Chromium against the local serving bundle confirmed both setup
  toggles at desktop and mobile widths, and the highlighted grounded-answer card, bullets,
  missing divider and placement above the map action on a real API response. The local ask
  selected Ollama, but the model did not complete that request; the verified deterministic
  API answer was displayed and labelled as such. No live model completion is claimed.
- **Next:** Owner review; no commit, push or publication performed.

### 2026-12-09 | Enable local Git hooks during download builds

**Status:** Implemented
**Summary:** `python geomine.py pipeline --download` now runs the existing hook installer
before starting the pipeline. Hook setup failure is reported but does not block a build,
which supports source ZIPs without Git metadata and repositories with existing hook conflicts.
README, architecture, and setup guidance describe the behavior. Existing README edits were
preserved.

- **Validation:** Commit hooks passed Ruff format, Ruff lint, and frontend TypeScript lint.
  The initially absent lockfile-pinned frontend dependencies were installed with `npm ci`.

### 2026-12-09 | Reviewer showcase motion and latest image tag

**Status:** Implemented
**Summary:** Solution layer/gallery tabs and Case Study layer tabs now cycle automatically,
pausing while hovered or keyboard-focused and respecting reduced-motion preferences. Showcase
stat counters count up once on page load except on Evidence; the initial Case Study score also
counts up once, and recorded AUC bars reveal from zero. Deployment commands now explicitly use
the GHCR `latest` tag. Updated the source generator and regenerated the static pages.

- **Validation:** Regenerated six pages with `./.venv/bin/python showcase/tools/build.py --repo .`;
  `git diff --check` passed. Browser and automated tests were not run.
