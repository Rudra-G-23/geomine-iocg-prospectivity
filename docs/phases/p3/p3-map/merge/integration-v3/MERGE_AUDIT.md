# Phase 3 merge audit

Status: **VERIFIED_LOCAL** for the inventory, byte comparisons and data-identity checks below.
Date: 2026-12-05 (UTC). Integration branch: `feat/phase-3-map-and-ai-analyst`.

This audit records what was compared before any integration copy. It is the evidence behind
`FILE_DECISIONS.csv` and `INTEGRATION_REPORT.md`. No scientific artifact was retrained,
re-exported or overwritten during this audit.

## 1. Inputs and authority

| Role | Actual local input | Notes |
|---|---|---|
| Local repository | `/home/rudra/learn/geomine-iocg-prospectivity` | Git root, branch `feat/phase-3-map-and-ai-analyst`, tip `d5f67c6` (`phase 3 map prompts added`). |
| Phase 3 comparison archive | `geomine-pharse3-review.zip` | Extracted read-only to `/tmp/opencode/geomine-p3-review`. Root-level layout (no wrapper directory). |
| UI donor | `/home/rudra/projects/geomine-ui-inspect-v3` | Extracted `geomine-ui-inspect-v3` directory. The donor ZIP itself was not present in the workspace; the extracted directory is the delivered package. Wrapper normalized when comparing. |
| Protected recovery | `/home/rudra/backups/geomine-p3-merge-20261205T040146Z` | Timestamped external backup of every pre-existing file edited or merged. `RESTORE_MANIFEST.json` records original path, backup path, bytes and SHA-256. |

The local repository is authoritative. The Phase 3 archive is a comparison reference only.
The UI donor supplies the frontend and its offline snapshot; it does not replace the complete
Python package, `api.py`, DVC state, raw data, notebooks or phase reports.

## 2. Rechecked archive comparison

Windows `*:Zone.Identifier` sidecars were excluded from every file count. Dependency internals
(`node_modules`, `.venv`, caches, `.git`, `.dvc`) were excluded from routine comparison but the
`.dvc` configuration was inspected separately.

| Comparison | Result |
|---|---:|
| Phase 3 archive files (including `.dvc` metadata) | 262 |
| UI donor files after wrapper normalization | 962 |
| Shared relative paths | 18 |
| Shared paths with identical bytes | 12 |
| Shared paths with different bytes | 6 |
| Only in Phase 3 archive | 244 |
| Only in UI donor | 944 |

The six different shared files are exactly the ones named in the merge prompt:

- `AGENTS.md`
- `README.md`
- `.gitignore`
- `.agents/context/GOAL.md`
- `.agents/context/WORK_LOG.md`
- `docs/data/DATA_LINEAGE.md`

They were merged by meaning, not by filename, timestamp or "newest wins". All other shared
files were byte-identical and reused.

### Local branch vs the Phase 3 archive

| Comparison | Result |
|---|---:|
| Local repository files (working tree, excluding ignored dependency/cache internals) | 1,555 |
| Archive files (same exclusions) | 260 |
| Shared paths | 260 |
| Shared paths with different bytes | 0 |
| Only in local repository | 1,295 |
| Only in archive | 0 |

The 1,295 local-only paths are the real raw/processed data, DVC cache, local environment and
the newly supplied `.agents/prompts/p3/03-prompt-phase-3-merge.md`. The archive contains no
newer code than this branch. This matches the prompt's statement that the archive represents
this branch's work. The extra `.dvc/.gitignore` and `.dvc/config` bring the archive file count
to the recorded 262.

## 3. Python subset check

The UI donor contains only a scientific subset of the Python package. The four shared Python
files were compared against the local package:

| File | Result | Action |
|---|---|---|
| `src/geomine_iocg_prospectivity/__init__.py` | Identical | Reuse local |
| `src/geomine_iocg_prospectivity/explanation.py` | Identical | Reuse local |
| `src/geomine_iocg_prospectivity/phase1b_dataset.py` | Identical | Reuse local |
| `src/geomine_iocg_prospectivity/serving_contract.py` | Identical | Reuse local |

The donor does not contain `api.py`, `baseline.py`, `phase1a.py`, `phase_b3.py` or
`spatial_ml.py`. The complete local package remains canonical. No duplicate Python package
was created under `frontend/`.

The new exporter `scripts/export_phase3_snapshot.py` has SHA-256
`0e7015fcc88eb58809bcf4bf6363e797d9005fadfb8736e97d93987347cd3b90`, matching the
snapshot manifest's recorded code hash. `tests/test_snapshot.py` verifies that hash and the
canonical explanation equality.

## 4. Dataset identity check

The three packaged Parquets are complementary to their DVC pointers, not redundant copies.
The local canonical files already exist, so the UI copies were **not** restored over them.

| Relative path | Bytes | MD5 | SHA-256 | Result |
|---|---:|---|---|---|
| `data/processed/phase-b3/phase_b3_cells.parquet` | 1,169,014 | `97de3c7120e5ebc75d9b0780cc2aa997` | `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a` | Local = donor = DVC pointer |
| `data/processed/phase-b3/phase_b3_deposit_distances.parquet` | 257,371 | `cbb04fb8c12091d92b2782bbc5f2591b` | `96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509` | Local = donor = DVC pointer |
| `data/processed/phase-1b/phase1b_deposit_audit.parquet` | 6,176 | `ed58a2760285b1484e3a59a2e1c0dfc2` | `49ec65c8a09392eaf5f089b3196cd24215ff50dc49fec589544f57d0b625ff52` | Local = donor = DVC pointer |

`uv run dvc status` reported `Data and pipelines are up to date.` The local DVC cache remains
the only configured store; there is no shared remote. The UI package's distance file is the
same Phase 2 artifact restored during the earlier UI refresh; its presence does not enable
dynamic snapshot filters.

## 5. Frontend integrity check

| Check | Result |
|---|---:|
| `frontend/public/snapshot` real files | 345 (344 declared outputs + `manifest.json`) |
| Snapshot declared output hashes verified | 344 / 344 |
| `frontend/dist/snapshot` files | 345 |
| `public/snapshot` vs `dist/snapshot` byte identity | 345 / 345 |
| `frontend/public/basemap` files | 6 |
| `public/basemap` vs `dist/basemap` byte identity | 6 / 6 |
| `frontend/dist` real files | 355 |
| Snapshot tree bytes | 72,908,985 (both source and dist) |

All snapshot manifest input hashes match the local canonical files and configuration. All
snapshot manifest code hashes match the local canonical modules once the exporter is copied.
The snapshot is the offline dataset consumed by the frontend; the browser reads local JSON
and GeoJSON, not Parquet, and makes no external data request.

The `*:Zone.Identifier` files present in the extracted donor are Windows download metadata.
They were excluded from the copy. They are not application data and no original donor file was
modified or deleted.

## 6. Scientific values rechecked

The unchanged snapshot metadata records:

- selected ranking: E2 expanded geological baseline, model version `phase-b3-v1`;
- 30,380 cells, EPSG:3577, 5,000 m resolution, origin `(0, 0)`;
- 28,040 exact-zero score cells and 2,340 nonzero-score cells;
- 28 displayed actual IOCG records, 27 covered records and 25 positive serving cells;
- four components: source, energy, pathway, deposition;
- 20 saved targets at 10 km known-deposit exclusion and 20 km spacing;
- 1,069 coordinate-valid workbook records used for the post-score distance artifact.

These values are preserved. Scores remain rankings, not discovery probabilities. GA
component/final maps remain comparison-only and deposit distances remain post-score target
filters. No model score, component, percentile tie rule, cell ID, geometry, feature
eligibility, model selection or target rule was changed.

## 7. Merge boundary and recovery

The integration adds the V3 frontend, its offline snapshot/basemap, support scripts/tests,
Phase 3 documentation, prompts and the donor delivery manifest. It does not delete unique
source, data, documents or historical evidence. The only files replaced are the six shared
text files listed above, each backed up externally before editing. Every other pre-existing
file is preserved in place.

Restore procedure: copy the required file from
`/home/rudra/backups/geomine-p3-merge-20261205T040146Z/files/` back to the repository root
and re-run the affected checks. See `RESTORE_MANIFEST.json` for the exact hashes.

`FILE_DECISIONS.csv` was created before the copy. File-level destination hashes were filled
after the merge for verification; directory-group rows intentionally leave hash cells blank
because their per-file identities are recorded in the snapshot manifest, `DATA_LINKAGE.md`
and the donor tree. The six merged text files therefore show both their donor source hash and
their final repository hash. `DELETIONS_AND_EXCLUSIONS.md` lists every exclusion and confirms
that no repository or donor file was deleted.

No `git reset`, `git clean`, destructive mirror, branch switch, commit, push or publication
was performed.
