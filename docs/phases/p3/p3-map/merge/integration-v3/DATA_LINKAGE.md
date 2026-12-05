# Phase 3 data linkage: canonical Parquets to offline frontend

Status: **VERIFIED_LOCAL**. Date: 2026-12-05 (UTC). Scope: the Inspect V3 integration
authorized by `.agents/prompts/p3/03-prompt-phase-3-merge.md`.

This document traces the data the browser actually displays back to the canonical files in
this repository. It does not claim that the browser reads Parquet directly, and it does not
describe the GA component/final maps as predictors or labels.

## 1. One-way flow

```text
canonical processed data (Parquet/JSON/CSV)
        |
        |  scripts/export_phase3_snapshot.py  (not rerun during integration)
        v
frontend/public/snapshot/  (JSON + GeoJSON, 345 files)
        |
        |  npm run build  (copies public assets)
        v
frontend/dist/snapshot/   (byte-identical copy)
        |
        |  browser fetch (same origin)
        v
SnapshotAdapter -> map, Inspect panel, explanations, candidates, Analyst demo
```

A separate, explicit path exists for the local API:

```text
FastAPI (src/geomine_iocg_prospectivity/api.py)
        |  reads the canonical Parquets and manifests
        v
Vite dev server /api proxy -> http://127.0.0.1:8000
        |
        v
ApiAdapter (frontend/src/data/api.ts)
```

The two modes are selected at build/start time by `VITE_DATA_MODE`. Snapshot mode is the
default. API mode is never silently substituted with snapshot data when a request fails.

## 2. Snapshot provenance

The imported snapshot is the reviewed V3 export, not a new export made during this merge.
Its `manifest.json` records:

| Field | Value |
|---|---|
| Schema | `geomine-snapshot-v1` |
| Generated at | `2026-12-04T10:40:30Z` |
| Source revision marker | `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58` |
| Model version | `phase-b3-v1` |
| Grid | EPSG:3577, 5,000 m, origin `(0, 0)` |
| Cells | 30,380 |
| Zero-score cells | 28,040 |
| Nonzero-score cells | 2,340 |
| Known IOCG display records | 28 |
| Covered IOCG records | 27 |
| Positive serving cells | 25 |
| Saved candidates | 20 |
| Audited cell IDs | 26 |
| Zero-score percentile tie | 46.15042791310072 |
| Coordinate-valid workbook records behind saved distances | 1,069 |
| Capabilities | saved targets only; no deposit subtypes; no GA grid; no measured thin coverage |

These are the same values as the canonical Phase B3 and Phase 1B artifacts. They were not
recomputed or altered by the merge.

## 3. Input identity

Every input listed by `frontend/public/snapshot/manifest.json` exists at the same relative
path in this repository and matches the recorded SHA-256 and byte count.

| Snapshot input | Bytes | SHA-256 |
|---|---:|---|
| `data/processed/phase-b3/phase_b3_cells.parquet` | 1,169,014 | `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a` |
| `data/processed/phase-1b/phase1b_deposit_audit.parquet` | 6,176 | `49ec65c8a09392eaf5f089b3196cd24215ff50dc49fec589544f57d0b625ff52` |
| `docs/phases/p1/phase-b3/feature_config_v1.json` | 1,171 | `0fd994b7f18ae30198c7547a4b120d6c329a48688fddd7ff998ccd62c9ffdc75` |
| `docs/phases/p1/phase-b3/results/manifest.json` | 4,525 | `2ca454e92249c027e82dd5109b265e0b7be1f965a39e09635949c77c870f6868` |
| `docs/phases/p1/phase-b3/results/metrics.csv` | 954 | `9822220335186e83e60ccb815e738146f759948c4fcebe32200d2181810ab449` |
| `docs/phases/p1/phase-b3/results/greenfield_targets.csv` | 3,147 | `72af0c528206383effb6a70da5b29ea6445af92f5d185fb234920d4d04068fb4` |
| `data/processed/phase-1b/phase1b_manifest.json` | 15,840 | `dc73f725e4f8881e7cd3c9bb138c0434821396420f989be06fd69582ca2aa1ba` |

The three packaged Parquets also match their DVC pointers and the donor copies. The local
files were reused in place; they were not overwritten by the donor package.

| Parquet | SHA-256 | DVC status |
|---|---|---|
| `phase_b3_cells.parquet` | `761d744f...c81a` | pointer and local cache agree |
| `phase1b_deposit_audit.parquet` | `49ec65c8...ff52` | pointer and local cache agree |
| `phase_b3_deposit_distances.parquet` | `96ce377a...b509` | pointer and local cache agree |

`uv run dvc status` reported `Data and pipelines are up to date.` There is no configured
shared remote, so this verifies the local cache only.

## 4. Code identity

The snapshot manifest records the exact exporter and canonical modules used to produce it.
All four hashes match the files now in this repository.

| Code file | SHA-256 | Role |
|---|---|---|
| `scripts/export_phase3_snapshot.py` | `0e7015fcc88eb58809bcf4bf6363e797d9005fadfb8736e97d93987347cd3b90` | Snapshot exporter; imported unchanged |
| `src/geomine_iocg_prospectivity/explanation.py` | `a70f0e28eb49dd6118c4658b66862cfe685672ce9510c3ec15e4f62467f03afd` | Canonical per-cell explanation |
| `src/geomine_iocg_prospectivity/serving_contract.py` | `229154e536c706c53265fc603694c2556626d43b38884776c37d5751fe382bd9` | Serving validation and loaders |
| `src/geomine_iocg_prospectivity/phase1b_dataset.py` | `693d629469f2f24f3c4da379792944c14d110b4c0f1c0f0556dba5eace01d5b3` | Grid/index and file hashing helpers |

`tests/test_snapshot.py` imports the exporter and the canonical modules, checks the manifest
hashes, and asserts that every exported explanation equals `explain_cell` for its cell.

## 5. Output identity

| Check | Result |
|---|---|
| Files in `frontend/public/snapshot/` | 345 (344 declared outputs + `manifest.json`) |
| Declared output hashes matching | 344 / 344 |
| Declared output bytes | 72,861,535 |
| Total snapshot tree bytes | 72,908,985 |
| Files in `frontend/dist/snapshot/` | 345 |
| `public/snapshot` vs `dist/snapshot` | 345 / 345 byte-identical |
| Basemap files | 6 in `public/basemap`, 6 in `dist/basemap`, byte-identical |
| Files in `frontend/dist/` | 355 |
| Rebuilt `dist` vs donor `dist` | `index.html`, JS and CSS byte-identical |
| Windows `*:Zone.Identifier` files | 0 copied |

The snapshot is intentionally ignored by Git because of its size. It is present in this
working tree for offline use and is recoverable from the donor package or by deliberate
regeneration. `frontend/dist` and `frontend/node_modules` are likewise ignored.

## 6. What each browser view reads

| View or action | Snapshot file | Canonical origin |
|---|---|---|
| Map score layer | `grid.json` | `phase_b3_cells.parquet` selected score |
| Component layers | `grid.json` | four component columns in the same table |
| IOCG markers | `deposits.geojson` | `phase1b_deposit_audit.parquet`, canonical `in_footprint` filter |
| Positive-cell overlay | derived from `grid.json` `known_iocg` flags | `phase_b3_cells.parquet` |
| Saved candidates | `targets.json` | `greenfield_targets.csv` and B3 manifest |
| Inspect score/components | `grid.json` lookup | `phase_b3_cells.parquet` |
| "Why this score" | `explanations/<chunk>.json` | `explain_cell` over the same cell row |
| Data source dialog | `metadata.json` | exporter manifest and canonical counts |
| Analyst prepared answers | selected cell explanation, metadata and saved targets | no live model |

The browser does not read the distance Parquet. Saved candidate distances are frozen in
`targets.json`; the 30,380-row distance table is used by the API and validated against
`phase2_distance_manifest.json`. Its presence does not enable dynamic filtering in the
static snapshot.

## 7. API-mode linkage

The canonical backend is `src/geomine_iocg_prospectivity/api.py`. It loads the same serving
table, deposit audit and distance table, validates them, and exposes:

- `/health`, `/meta`
- `/cell`, `/explain`
- `/targets`
- `/layers/{score,source,energy,pathway,deposition}/grid`
- `/layers/known-deposits`, `/layers/known-positive-cells`

`POST /ask` is not implemented. `frontend/vite.config.ts` proxies `/api/*` to
`http://127.0.0.1:8000` and strips `/api`, so the browser sees same-origin requests and the
CSP does not need a cross-origin exception. A plain static server does not provide this
proxy; API mode therefore requires the Vite dev server plus the FastAPI process.

## 8. Regeneration boundary

The exporter is imported for provenance and testing but was **not run** during this merge.
Running it rewrites `data/processed/phase-3/snapshot_manifest.json` and removes obsolete
files in an existing output directory. If regeneration is genuinely required:

1. confirm the canonical inputs and code revision match the intended export;
2. run into an isolated staging directory, not directly over the reviewed snapshot;
3. compare the new manifest, counts and hashes with the reviewed values above;
4. update `docs/data/DATA_LINEAGE.md` and this document together;
5. rerun the Python snapshot tests and frontend tests before replacing the runtime snapshot.

No model retraining, score change, feature change, raw-raster processing or label change is
authorized by this integration.
