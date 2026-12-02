# WORK_LOG.md - Append-only discovery log

Purpose: preserve evidence, decisions, failures, AI usage and handoffs across sessions. The coordinator is the single writer; other agents return entries for the coordinator to append. Record real elapsed time only if measured; otherwise write unknown. Do not record secrets, absolute personal paths or raw sensitive metadata.

## Initial entry

- Phase: 0
- Status: instructions prepared; no local dataset inspection or notebook execution performed by these instructions
- Decision: inventory actual files, then execute a small teaching workflow; stop before production implementation
- Evidence: assignment and earlier guide identified in GOAL.md; exact local paths and layer inventory to be established
- Next: repository preflight and data researcher handoff

## Append a new entry per meaningful work unit or handoff

```text
### YYYY-MM-DD HH:MM TZ | Agent role | Work item
Status: completed / partial / blocked
Objective:
Files read (relative paths, source URLs and access date as relevant):
Commands and versions:
Observed evidence (paths, layer IDs, counts, CRS, units, bytes, metrics):
Interpretation and uncertainty (verified vs inferred vs unknown):
Changed/generated files:
Validation performed and actual result:
Resource usage (measured peak RAM, disk, elapsed time or unknown):
Decision and rationale / alternatives:
Blockers and recovery attempted:
AI usage (tool and task; time if measured):
Handoff / next action:
GOAL.md living-state changes:
```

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
