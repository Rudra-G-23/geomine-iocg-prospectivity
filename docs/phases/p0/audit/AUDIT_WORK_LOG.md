# Phase 0 audit work log

### 2026-12-02 UTC | Independent audit | Evidence, corrections and handoff

Status: audit branch prepared; merge pending Phase 1A completion.
Objective: independently review scientific assumptions, notebook mechanics, source provenance and repository consistency within Phase 0.
Files read: `AGENTS.md`, `.agents/prompts/02-prompt-phase-0-audit.md`, `.agents/context/GOAL.md`, `.agents/context/WORK_LOG.md`, all Phase 0 data docs/inventories, scripts, four notebooks, supplied criteria workbook, metadata DOCX, label workbook, raster XML sidecars and bounded GIS windows. Original assignment/JD PDFs were searched for but unavailable. Official URLs and access date are cited in the three audit guides.
Commands and versions: `git status`, `git worktree list`; `gdalinfo`/bounded GDAL and Rasterio checks reported GDAL 3.12.2; project Polars 2.2.0, PyProj 3.8.0; `jupyter execute --inplace --timeout=180` with no `--allow-errors`; OpenPyXL/PyProj datum sensitivity check; Markdown path check; `git diff --check`.
Observed evidence: 31 documented normalized criteria plus undefined `Blank_raster`; 29 provisional exact-IOCG records, 27 unique proposed 5 km cells under either GDA94/GDA2020 interpretation, zero changed assignments, maximum shift 1.768 m, nearest edge 85.528 m. Candidate stepped polygon area about 445,707 km²; provisional records 29 brief rectangle, 28 raster rectangle, 16 polygon. FileGDB/TIFF grid mismatch; 1024/1024 aligned bounded D3 values matched, explicit NoData and valid zero samples found. Synthetic fold AUCs 0.992/0.966/0.994/0.976 and pooled OOF 0.801 are not real geological metrics.
Interpretation and uncertainty: label datum, polygon semantics, source-level feature independence and global raster equivalence remain unresolved. The 2019 paper's deposit exclusion statement weakens blanket proxy rejection; `P2a/P2b` still need criterion-design leakage review.
Changed files: four educational notebooks; `docs/data/docs/0_KNOWLEDGE_SOURCE.md`; four focused audit deliverables and this audit log. No primary worktree or raw source modified.
Validation: the first notebook execution exposed a shared-data symlink path display error; fixed the worktree path handling and reran. All four notebooks subsequently executed with no stored Python exceptions or unrun code cells; GDAL printed `ERROR 6` diagnostic text but bounded raster values were returned. Notebook 2 showed 342 bounded intersecting cells after grid snapping. `git diff --check` and active Markdown links checked before commit.
Resource usage: one bounded GIS operation at a time; no full raster stack or duplicate extraction. Disk free about 711 GB and available RAM about 7.6 GiB at worktree setup. Total elapsed time and peak RSS unknown.
Decision: preserve empty real feature allowlist; use fold-local validation reporting; defer merge until Phase 1A commit and clean primary worktree.
AI usage: Codex coordinator plus read-only geological, GIS and ML research subagents; local tools and official web sources; elapsed time unknown.
Handoff: see `AUDIT_HANDOFF.md`; coordinator should reconcile the primary GOAL/WORK_LOG only after merge.

### 2026-12-02 UTC | Independent audit | Correct PDF discovery and integration context

Status: corrected before merge.
Objective: resolve an incorrect source-availability claim from the first audit entry.
Observed evidence: original 10-page `GeoMine_Take-Home_Brief.pdf` and 3-page `GeoMine_JD_AI-ML_Engineer.pdf` are under ignored `.venv/problem-statement/`; direct text extraction used the existing temporary `/tmp/geomine-pdf-reader` package path. The brief, pp. 3 and 7, explicitly permits GA input/proxy layers and prohibits GA component/final maps as features or labels. The 2019 paper's statement that deposit points were excluded from map calculations does not override this rule. Phase 1A's `(0,0)` origin and the notebook's `(-2500000,-2500000)` origin define the same 5 km lattice but different ID strings.
Correction: the preceding entry's claim that the original PDFs were unavailable was false; both were found and read. The scientific audit, feature matrix, handoff and knowledge source were corrected.
Validation: no production grid module changed; pending merge review should preserve Phase 1A's real ID convention.
