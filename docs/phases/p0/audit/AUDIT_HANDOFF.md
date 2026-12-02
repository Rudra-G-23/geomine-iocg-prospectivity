# Phase 0 audit handoff to the Phase 1A coordinator

Date: 2026-12-02. Audit branch: `fix/phase0-audit`, based on committed `feat/setup` at `01cd1eb`. The audit worktree uses ignored symlinks to the primary raw data and virtual environment. No raw source was copied or changed. The primary `feat/setup` worktree had uncommitted Phase 1A files at audit completion, so **merge and cleanup are pending** under the audit prompt.

## Proposed context updates after merge

The coordinator owns `.agents/context/GOAL.md` and `.agents/context/WORK_LOG.md`; this audit made no edits to them. In the GOAL living state, record the 2026-12-02 verified facts below without changing the stable objective or Phase 0 approval boundary:

- The 31 named normalized criteria have local workbook/sidecar descriptions. The 2019 TISA paper says deposits were used after assessment, so normalization alone does not justify blanket exclusion. `P2a/P2b` criteria reference known deposits in buffer/weight rationale. Retain an empty training allowlist until source-specific review and coverage checks; GA outputs remain comparison-only.
- A GDA94-versus-GDA2020 sensitivity check of 29 provisional exact-IOCG records found 27 unique 5 km cells under either assumption and zero record assignment changes with origin `(-2500000,-2500000)` m. This is not final positive-cell count; the workbook datum remains unverified.
- The readable focus-area polygon is stepped, area about 445,707 km², and contains 16 provisional records; 28 lie in the raster rectangle and 29 in the brief rectangle. Its modelling semantics remain unverified. Footprint selection should follow scientific scope/coverage, not positive count.
- The `D3` FileGDB and TIFF grids differ in origin/dimensions. A 32 x 32 same-coordinate sample matched, but global equivalence and export cause are unknown. TIFF NoData and valid zero pixels were observed. Use a common aligned grid and explicit masks.
- Notebooks 0-3 were re-executed without `--allow-errors` or stored exceptions. Notebook 2 now aligns grid geometry with IDs; notebook 3 now explains a held-out test row and reports fold-local validation. All model results are synthetic.
- The original assignment brief and job description were located under `.venv/problem-statement/` and read directly. Brief pp. 3 and 7 allow input/proxy layers while prohibiting GA component/final maps as model features or labels; preserve that rule even though the 2019 paper says deposit points were excluded from its map calculation.

Append a WORK_LOG entry with the same evidence, commands and caveats. This is a handoff proposal, not authorization to pass the unresolved science gate.

## Files to reconcile

| Audit change | Integration consideration |
|---|---|
| `docs/data/audit/SCIENTIFIC_AUDIT.md`, `FEATURE_ELIGIBILITY.md`, `SPATIAL_VALIDATION_GUIDE.md` | Review with Phase 1A provenance, grid and test outputs; keep contradictory evidence explicit. |
| `docs/data/docs/0_KNOWLEDGE_SOURCE.md` | Audit updates historical snapshot wording, datum sensitivity, mask/raster caveats and notebook status. |
| Four existing notebooks | Teaching-only fixes. Phase 1A uses a `(0,0)` origin while the teaching notebook uses `(-2500000,-2500000)`; these produce identical 5 km boundaries but different ID strings. Use Phase 1A IDs for real joins and never treat synthetic metrics as real. Update the old pooled-metric summary in `docs/data/docs/3_NEXT_STEP.md` to identify it as a scale-mixing diagnostic during integration. |
| `docs/data/audit/AUDIT_WORK_LOG.md` | Separate audit record; preserve append-only primary log through coordinator reconciliation. |

## Phase 1B recommendation

Resolve the workbook CRS/epoch and Appendix C class policy; confirm the polygon's intended scope; audit parent-source independence and coverage of each proposed feature; select one canonical raster representation; freeze the grid contract; then build real cells and deduplicated labels. Use spatial blocks at least 50 km, fold-local preprocessing and fold-local AUC/capture against unlabelled background. Compare GA assessment maps only on shared valid cells. If any scientific gate fails, report it as a blocker rather than substitute the synthetic teaching output.

## Merge gate

At the last read-only check, the primary `feat/setup` worktree contained modified `.agents/context/GOAL.md`, `.gitignore` and untracked Phase 1A docs/code/tests. Confirm Agent 1 has finished and committed those changes and that the primary worktree is clean before reviewing the branch diff and merging. After merge, reconcile context files, rerun relevant notebooks/tests, verify audit commit containment, then remove this worktree and safely delete the merged audit branch. Do not force cleanup or push automatically.
