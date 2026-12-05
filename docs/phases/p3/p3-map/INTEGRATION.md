# Integrating Phase 3 into the GeoMine repository

## What this delivery represents

This is a **CHAT_BUILD** result created in an isolated directory from your uploaded source ZIP and two real Parquet files. The source archive's comment is `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58`, from the reviewed `feat/phase-2-api` snapshot. The archive had no `.git` directory. No repository branch was created, and no commit, push, merge or deployment is implied by the delivered ZIP.

The ZIP includes a standalone prebuilt snapshot and enough canonical source/input material to regenerate its data. Integration into an existing repository should reuse that repository's canonical Python modules. Do not copy the packaged `src/` directory over your current backend.

## Prepare a safe working branch

Read your current `AGENTS.md`, `.agents/context/GOAL.md` and latest `WORK_LOG.md` first. The attached Phase 3 implementation request explicitly advances authorized work to the map; preserve the older history in the log. Inspect your actual checkout before choosing a branch:

```bash
git status --short
git branch --show-current
git log -1 --format='%H %s'
```

Compare your current Phase 2 code with the archive's canonical contracts. If `feat/phase-3-map` already exists, inspect and continue it safely. Otherwise, after confirming the corrected Phase 2 base and preserving local changes, create the new local branch from that base. Do not reset a branch or overwrite unrelated changes to make integration convenient. A worktree is an option when you need isolation, but DVC data may not appear in it automatically.

## Copy or merge the feature deliberately

| Delivered item | Integration action |
| --- | --- |
| `frontend/` source, lockfile and configuration | Add as the frontend, or merge into any existing suitable frontend |
| `scripts/export_phase3_snapshot.py` | Add the exporter and keep imports pointed at your current canonical modules |
| `scripts/build_phase3_basemap.py` | Add the optional reproducible Natural Earth subset builder |
| `docs/phases/p3/` | Add setup, user guide, implementation and evidence documents |
| `.agents/prompts/p3/GEOMINE_PHASE3_BUILD_PROMPT.md` | Preserve the full active specification |
| `frontend/public/basemap/` | Add the small source-attributed local context map assets |
| `frontend/public/snapshot/` | Use as generated snapshot output; follow the repository's DVC/generated-data policy |
| `data/processed/phase-3/` | Retain the snapshot lineage and manifest records |
| Packaged `src/geomine_iocg_prospectivity/` | Reference material for standalone export; **do not replace** current backend modules |
| Packaged Phase 1/B3 inputs and manifests | Compare hashes and reuse matching existing artifacts rather than duplicating datasets |
| Packaged `.agents/context/` | Merge the new living-state/log entries; preserve current history |

Generated datasets, `frontend/dist`, `node_modules`, virtual environments and caches should remain ignored by Git under the project's policy. The downloadable ZIP intentionally contains its small real snapshot and prebuilt output so it works independently. That packaging decision does not authorize committing generated data to the repository. Do not run `dvc repro` for a stage that has not actually been declared and tested.

## Snapshot mode while editing

Use Node 24 as specified by `frontend/.nvmrc` and `frontend/package.json`. From the integrated repository root:

```bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Snapshot is the default in `.env.example`. Open the Vite local URL printed by the server. Source changes reload through Vite; the existing saved snapshot remains the data source until you regenerate it.

To create a new static preview after changes, run `npm run build`. The built app is relative-path compatible with the documented Python HTTP server. The Vite development `/api` proxy is not part of a static Python server or an ordinary static deployment.

## Regenerate the snapshot

The standalone package includes the two validated Parquets, their matching manifests, the canonical explanation/validation modules, and `requirements-export.txt`. From the delivery root, with `uv` installed:

```bash
uv venv .venv-export --python 3.12
uv pip install --python .venv-export/bin/python -r requirements-export.txt
.venv-export/bin/python scripts/export_phase3_snapshot.py
```

Python 3.12.16 was used for standalone regeneration checks. The original repository uses Python 3.13 or later; in that existing compatible `uv` environment, the equivalent command is `uv run python scripts/export_phase3_snapshot.py`. The exporter accepts `--cells PATH`, `--deposits PATH`, `--output PATH` and an optional `--generated-at ISO_TIMESTAMP`. The selected inputs must match the reviewed configuration/manifests; it fails on mismatches rather than combining unrelated versions.

The default export destination is `frontend/public/snapshot/`, with a provenance copy at `data/processed/phase-3/snapshot_manifest.json`. Rebuild the frontend after regeneration so `frontend/dist` contains the same snapshot version. Canonical Python imports include GeoPandas/Rasterio, so those dependencies are pinned even though this exporter does not open the raw raster collection. Cell explanations are exported into bounded on-demand chunks; the initial browser load does not fetch every explanation.

The basemap already works without regeneration. If you intentionally need to reproduce it, the optional command `.venv-export/bin/python scripts/build_phase3_basemap.py` downloads only the pinned Natural Earth sources, verifies their hashes and writes the same small local subset. This step needs internet and Shapely; normal snapshot viewing does not. Its cache is separate from deliverable data.

## Local API mode

Run this mode in the **complete original repository**, after confirming its actual current serving contract. The backend needs all of the following matching artifacts:

| Artifact | Why it is required |
| --- | --- |
| `data/processed/phase-b3/phase_b3_cells.parquet` | Full validated E2 serving cells |
| `docs/phases/p1/phase-b3/feature_config_v1.json` | Criterion definitions and component configuration |
| `docs/phases/p1/phase-b3/results/manifest.json` | Selected model family/version and cell checksum |
| `docs/phases/p1/phase-b3/results/metrics.csv` | Spatial development validation metadata |
| `data/processed/phase-1b/phase1b_deposit_audit.parquet` | Actual IOCG overlay records |
| `data/processed/phase-1b/phase1b_manifest.json` | Deposit audit checksum provenance |
| `data/processed/phase-b3/phase_b3_deposit_distances.parquet` | Complete all-workbook post-score distance table |
| `data/processed/phase-b3/phase2_distance_manifest.json` | Distance checksum, algorithm and workbook provenance |

The last distance Parquet was **not supplied for CHAT_BUILD**. Its reviewed manifest expects 30,380 rows and SHA-256 `96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509`. A `.parquet.dvc` pointer does not provide its rows. Retrieve the matching file from your own local DVC cache/storage, or regenerate it using the original matching workbook and the existing producer in the full repository:

```bash
uv run python scripts/build_phase2_distances.py
```

The producer uses the workbook `data/raw/149917_01_1.xlsx` with SHA-256 `615c5d1c6d3e45761efd427f0123b191c483c32e7f63b167f16acb2e07265aca`. It does not require the raw raster stack. Do not substitute the 28 visible IOCG records for the 1,069 coordinate-valid workbook records. Do not disable startup validation to make an incomplete API run.

Start the API in one terminal from the original repository root:

```bash
uv run uvicorn geomine_iocg_prospectivity.api:app --host 127.0.0.1 --port 8000
```

Start the frontend in a second terminal:

```bash
cd frontend
VITE_DATA_MODE=api npm run dev -- --host 127.0.0.1
```

Alternatively set `VITE_DATA_MODE=api` in a local `.env.local` and restart Vite. The frontend uses `/api`; `vite.config.ts` proxies that prefix to `http://127.0.0.1:8000`. Both services bind to loopback. No wildcard CORS is added.

The application should show **Local API** only for this explicitly chosen mode. An offline service, invalid artifact or failed request remains an error; it must not silently switch to snapshot data. `/health` checks status, and `/docs` or `/openapi.json` on port 8000 exposes the actual API schema.

## Adapter and geometry checks

The same React interface works with `SnapshotAdapter` and `ApiAdapter`. The adapter owns metadata, full grid values, overlays, containing-cell lookup, explanations and targets. Map geometry uses real 5,000 metre EPSG:3577 squares. Negative row and column lookup uses `floor`, and geographic coordinate order is longitude then latitude for GeoJSON.

The regional grid is loaded from `/layers/{layer}/grid`; the bounded point route `/layers/{layer}` must not be substituted as a full 30,380-cell map. The existing service has no `/layers/ga/grid`, deposit-subtype field or `/ask` route. A cell-level GA comparison is already available through `/explain` and remains a separate reference.

API targets are dynamic only when the service can load its full validated distance artifact. They require positive scores, all-workbook exclusion distances, projected centre-to-centre spacing and the established tie order. Snapshot targets preserve saved ranks and saved membership. Filtering a saved list is not regional reranking.

## Verify the integrated result

Run the frontend type/build and adapter tests, the relevant Python exporter tests, and the original repository's tests and Ruff gates. Exact executed checks from the delivered package are listed in [PHASE3_VALIDATION.md](PHASE3_VALIDATION.md); they are not a substitute for checks on your later modified checkout.

Verify both exact locations in both adapters when the real service is available:

| Location | Latitude | Longitude | Expected containing cell | Expected E2 behavior |
| --- | ---: | ---: | --- | --- |
| Cloncurry acceptance point | -20.70 | 140.50 | `r-451_c175` | Zero deposition makes the score zero |
| Tennant Creek acceptance point | -19.65 | 134.19 | `r-422_c45` | Zero deposition makes the score zero |

Then check all five layers, target selection, known-deposit versus positive-cell overlays, a coordinate outside support, malformed coordinates, unavailable API, rapid repeated selections, and the narrow-screen layout. Confirm the full grid count and current model version. When testing offline snapshot mode, block external requests and confirm that map graphics, town labels and interface text remain available.

Update the living-state entry in `GOAL.md`, append an evidence-based `WORK_LOG.md` record, update `DATA_LINEAGE.md` and record AI/tool assistance. Preserve scientific decisions and previous history. Report Docker as verified only if you actually build and run it. A mocked or intercepted API transport is contract testing, not a real-service end-to-end result.

The next project phase is the tool-grounded analyst after the map/API integration is confirmed. The map delivery alone does not complete that analyst or the whole take-home assignment.
