# Local synchronization report — reorganized GeoMine product

**Date:** 5 December 2026 (UTC)
**Branch created for this work:** `feat/sync-organized-product`
**Starting HEAD:** `b66fa9d7dcd87492d8f749fe3a74830d4789cb93`
**Incoming ZIP:** `geomine-organized-product.zip`  
**ZIP SHA-256:** `343f0f40441874673c09f1413ce7c1654bb54e80984309e45958cd2057d7b9a1`  
**Staging tree:** `/home/rudra/learn/geomine-sync-staging/geomine-iocg-prospectivity`  
**Working checkout:** `/home/rudra/learn/geomine-iocg-prospectivity`

## Outcome

The reorganized delivery was compared file by file, merged into the checkout without touching
raw data, DVC state, virtual environments, `node_modules`, `.git`, or secrets, and rebuilt
from the local raw sources. The fresh pipeline build is active, all documented Python and
frontend checks passed, and the same-origin map/API/analyst application is running locally.

Docker Compose could not be started because this WSL distribution has no Docker CLI and
Docker Desktop's WSL integration is disabled. That is a real environment blocker, not a
configuration claim. The verified local server uses the built API-mode frontend, the new
validated bundle, and deterministic analyst mode. It is **not** a container verification.

## Baseline and comparison

The delivery manifest verified **1,482 of 1,482** source files by SHA-256. The uploaded-source
baseline records 561 files. Before editing, all 561 tracked local files matched that baseline
except one uncommitted deletion (the historical Phase 4 prompt, discussed below).

| Decision | Count | Meaning |
|---|---:|---|
| `unchanged` | 428 | Local bytes already equaled the reorganized source. |
| `add` | 108 | New source code, tests, docs, launchers, frontend source, Compose/deploy files. |
| `replace_matching_baseline` | 70 | Local file equaled the uploaded baseline; replaced with the coordinated reorganized update. |
| `generated_rebuild` | 875 | Delivered working outputs were deliberately not copied; the local pipeline rebuilt them from local raw sources. |
| `preserve_local_only` | 3 | Incoming ZIP, `requirements-export.txt`, and the local integration source-package manifest. |
| `merge_local_changes` | 1 | The local deletion of the historical Phase 4 prompt, resolved by restoring it. |

The full row-by-row record with local, source and baseline hashes is
[FILE_DECISIONS.csv](FILE_DECISIONS.csv). The comparison covered 1,485 paths: 1,482 delivery
files plus three local-only paths.

### Coordination that was kept together

- `pyproject.toml` and `uv.lock` were updated as one set. The reorganized project makes DVC
  and notebook packages optional groups; `uv sync --frozen` succeeded, and the launcher
  installed only the locked core/development environment.
- `frontend/package.json` changed only to add the `test:integration` script; the existing
  `frontend/package-lock.json` remained valid. `npm ci` installed 73 packages.
- Container files, `deploy/`, the same-origin `web_app`, tests, pipeline modules, docs, and
  compatibility scripts were merged together. No old phase report was rewritten as a new
  execution.

### Conflict resolved

The only conflict was an uncommitted local deletion of
`.agents/prompts/p4/01-integrate-grounded-analyst.md`. The source and base baseline both
retain it, and current documentation links to it. There was no local content to preserve, so
the file was restored from the delivery. If that deletion was intentional, it can be removed
again after the report is reviewed. No scientific or configuration conflict was found.

## Protected local state

The following were not copied over or deleted:

- `data/raw/` including the original 98 MB archive at `data/raw/zip/130587_00_1.zip`, the
  workbook, both complete `.gdb` directories, and raster sidecars. The pipeline added the two
  nested archives and extraction receipts that the outer archive expects.
- `.env` (absent on this machine, so deterministic analyst mode is the default).
- `.git/`, `.dvc/` configuration and cache, `.venv/`, `frontend/node_modules/`, caches.
- `requirements-export.txt` and the local `docs/phases/p3/p3-map/merge/integration-v3/source-package/DELIVERY_MANIFEST.json`,
  which are tracked locally but absent from the delivery.
- The incoming ZIP at the repository root.

There were no local `models/runs/` before this synchronization. The pipeline created a new
bundle and active pointer; the delivery's prebuilt bundle was not copied in.

Recorded identity:

| Item | Value |
|---|---|
| Outer archive SHA-256 | `bcf574cd765e725fd116bb98e16efec395ea77800208b47c6dea741b9fdbc468` |
| Workbook SHA-256 | `615c5d1c6d3e45761efd427f0123b191c483c32e7f63b167f16acb2e07265aca` |
| Raw tree at baseline | 4.8 GB, complete extraction preserved |
| DVC config | local cache directory only; no remote configured |
| `.env` | absent; no secret was read, written, or reported |

## Backup and restore

Before editing, **498 files (83,623,086 bytes)** that would be replaced or regenerated were
copied outside the checkout to:

`/home/rudra/learn/geomine-sync-backup-20261205T091428Z`

- [BACKUP_MANIFEST.json](BACKUP_MANIFEST.json) records every path, SHA-256, byte count, and
  absolute backup location.
- [RESTORE.md](RESTORE.md) contains a restore command.
- The backup was moved outside the repository so pytest and Ruff would not discover copied
  test modules.

## Rebuild

Command actually run (this machine has `python3`, not `python`):

```bash
python3 geomine.py pipeline
```

The launcher used Python 3.13.14 and the frozen lock. All nine stages passed:

| Stage | Seconds |
|---|---:|
| inventory | 4.437 |
| features | 43.699 |
| baseline | 0.546 |
| spatial_ml | 14.050 |
| selected_model | 22.650 |
| target_distances | 5.576 |
| coverage | 17.629 |
| snapshot | 7.887 |
| validation | 6.120 |

**Run ID:** `20261205T091553703264Z`
**Status:** passed
**Total elapsed:** 169.163 seconds
**Manifest:** `data/runs/20261205T091553703264Z/manifest.json`

The run rebuilt features, baseline/ML comparisons, selected E2 cells, post-score distances,
sampled coverage, the static snapshot, validation transcripts, and a new immutable serving
bundle. No delivered working output was used to skip a stage.

## Verification

| Check | Actual result |
|---|---|
| `uv run pytest -q` | **117 passed, 7 subtests passed**, one Starlette/httpx deprecation warning |
| `uv run ruff format --check .` | **77 files already formatted** |
| `uv run ruff check .` | **All checks passed** |
| `npm ci --no-audit --no-fund` | 73 packages installed |
| `npm run typecheck` | passed |
| `npm test` | **175 passed across 11 files** |
| `npm run build` | **329 modules transformed**; API-mode default; production assets built |
| `npm run test:integration` | **175 passed across 11 files** |
| `uv run --frozen --extra data-versioning dvc status` | **Data and pipelines are up to date** |
| `python3 scripts/check_app.py --base-url http://127.0.0.1:8000` | **13 HTTP checks passed** |
| Chromium interaction | map canvas, candidates, cell evidence, Cloncurry zero-score cell, analyst answer; no console, page, or failed-request errors |
| `git diff --check` | passed after trimming one delivered test file's extra trailing blank line |

The DVC check installed the optional DVC group into the project environment. The next
launcher sync removed it again; the lockfile and `.dvc` configuration were not changed.

## Model, build, and provider identity

| Item | Verified value |
|---|---|
| Scientific model version | `phase-b3-v1` (E2 expanded geological baseline) |
| Active build / run ID | `20261205T091553703264Z` |
| Bundle manifest SHA-256 | `4b15486b1745b3a0f9f903db336291ec11eaf45ffbfcf1e37291bbc85be17477` |
| Serving cells | 30,380 |
| Positive cells | 25 |
| Zero-score cells | 28,040 |
| Known IOCG deposit records | 28 |
| Covered IOCG records | 27 |
| Saved targets | 20 |
| Thin-coverage cells | 0 (Q8 honestly blocked, not a pass) |
| Configured analyst provider | `deterministic` |
| Provider actually used | `deterministic` (grounded API response, no LLM) |
| Groq | not configured; no key present |
| Ollama | host service reachable and `qwen3:1.7b` installed, but **not selected** for this run |

`/api/health` and `/api/meta` agree on the model version, run ID, bundle hash, and artifact
source. The analyst returns a grounded deterministic answer and the UI labels it
"Verified API (no LLM)". Ollama availability is not a live-LLM acceptance result; the
separate host Ollama service remains running and is not controlled by the local stop command.

## Running application

**URL:** http://127.0.0.1:8000/ (also http://localhost:8000/)
**Process:** uvicorn `web_app:app`, started with `python3 geomine.py serve` and bound to
`127.0.0.1:8000`.
**PID file:** `/tmp/opencode/geomine-app.pid` (current listener PID)
**Log:** `/tmp/opencode/geomine-app.log`

Stop the verified local application:

```bash
kill "$(cat /tmp/opencode/geomine-app.pid)"
```

The documented Docker workflow remains the preferred full stack. Its stop command, once the
Docker blocker is resolved, is:

```bash
docker compose down
```

### Docker blocker

`docker compose up --build -d` returned:

```text
The command 'docker' could not be found in this WSL 2 distro.
We recommend to activate the WSL integration in Docker Desktop settings.
```

A Windows Docker Desktop binary exists under `/mnt/c/...`, but it is not integrated with
this WSL distribution. No container was built or started, so no image identity or Compose
health status is claimed.

## Running map and UI evidence

The browser was headless Chromium from the local Playwright cache, viewport 1440 × 900.

- The initial map loaded one OpenLayers canvas (1040 × 800), the prospectivity scale,
  known-deposit overlay, score/component tabs, 20 candidates, and the Analyst panel.
- Clicking candidate `r-332_c101` showed score **85.0**, percentile **100.0**, components
  source 1.000 / energy 0.561 / pathway 1.000 / deposition 0.929, and the limiting-energy
  explanation.
- Selecting the Cloncurry review point resolved `r-451_c175` at score **0.0**, with the
  deposition-zero explanation and 8/8 input availability.
- The Analyst example "Explain Cloncurry" returned a grounded deterministic answer for
  `r-451_c175`; the UI showed "Verified API response · no LLM · Grounding check passed".
- No browser console errors, page errors, or failed network requests occurred.

Screenshots and browser records:

- [browser-map.png](browser-map.png)
- [browser-target-selected.png](browser-target-selected.png)
- [browser-cell-evidence.png](browser-cell-evidence.png)
- [browser-cloncurry.png](browser-cloncurry.png)
- [browser-analyst.png](browser-analyst.png)
- [browser-check.json](browser-check.json), [browser-flow.json](browser-flow.json),
  [browser-cell-evidence.json](browser-cell-evidence.json),
  [browser-cloncurry.json](browser-cloncurry.json)

API evidence is in [HTTP_SMOKE.json](HTTP_SMOKE.json) and the `http/` directory.

## Selected-cell and target results

| Request | Cell | Score | Components (source/energy/pathway/deposition) |
|---|---|---:|---|
| Cloncurry `(-20.70, 140.50)` | `r-451_c175` | 0.0 | 1.000 / 0.336 / 1.000 / 0.000 |
| Tennant Creek `(-19.65, 134.19)` | `r-422_c45` | 0.0 | 1.000 / 0.738 / 0.327 / 0.000 |
| Top saved/spaced target | `r-332_c101` | 84.971 | 1.000 / 0.561 / 1.000 / 0.929 |

Both review coordinates resolve to genuine zero-score cells because deposition responds at
zero. This is criterion nonresponse, not proof of mineral absence, and the API/UI say so.
`/api/targets?n=5&min_km_from_known=10` returned five positive-score candidates; the map UI
showed the validated 20-target set.

## Old entry points to the integrated workflow

| Old route | Current route |
|---|---|
| `scripts/inspect_data.py` | `pipeline.inventory` stage, invoked by `python geomine.py pipeline`; compatibility script retained |
| `scripts/run_phase1b.py` | `phase1b_dataset`, `baseline`, and `spatial_ml` stages |
| `scripts/build_phase2_distances.py` | `pipeline.distances` stage |
| `scripts/export_phase3_snapshot.py` | `pipeline.snapshot` stage |
| `scripts/build_phase4_coverage.py` | `pipeline.coverage` stage |
| Direct `api.py` / `analyst_app.py` startup | `web_app:app` same-origin app, API under `/api` |
| Ad-hoc Uvicorn command | `python geomine.py serve` after a frontend build |
| API-only Dockerfile | Multi-stage Dockerfile plus `compose.yaml` (container start blocked here) |
| Loose model artifacts | `models/runs/<run_id>` plus `models/active.json` registry |

## Git and data state

- No commit, push, image publication, or deployment was performed.
- Tracked files changed: 75 modified; 59 new untracked path groups. Generated
  `models/runs/`, `data/runs/`, `frontend/dist/`, caches, environments, and raw data are
  ignored by Git.
- `data/processed/` was regenerated and `dvc status` reports up to date; DVC pointers and
  cache configuration are intact.
- No `.env`, token, key, secret, or raw-data dump was added to tracked content.
- The only deliberate formatting cleanup beyond the source was removing one extra trailing
  blank line from `frontend/src/tests/data.test.ts` so `git diff --check` passes.

## Remaining limitations

1. **Docker/Compose runtime is unverified.** The CLI is not available in WSL. The local
   Python server is running, but this is not a container test.
2. **No live LLM was exercised.** Deterministic grounded answers are useful but are not a
   live provider acceptance result. Ollama is reachable and installed but was not selected.
3. **Q8 remains blocked.** Sampling found zero thin-coverage cells, including zero
   positive-score thin cells. The blocked acceptance scenario was not converted to a pass.
4. **Browser evidence is headless Chromium at one viewport.** It is real rendering and
   interaction, not a manual cross-browser review.
5. **Scientific limits are unchanged:** E2 is an exploratory relative ranking, the workbook
   datum remains an assumption, and GA component/final maps are comparison-only.

## Next action

To complete the requested container path on a machine with Docker Desktop WSL integration
enabled:

```bash
docker compose up --build -d
python3 scripts/check_app.py --base-url http://127.0.0.1:8000
docker compose down
```

Until then, the verified local application is left running at
**http://127.0.0.1:8000/** with stop command
`kill "$(cat /tmp/opencode/geomine-app.pid)"`.
