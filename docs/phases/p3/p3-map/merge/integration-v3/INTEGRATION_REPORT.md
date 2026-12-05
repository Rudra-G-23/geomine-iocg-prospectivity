# Phase 3 Inspect V3 integration report

Status: **PASS with documented caveats**.
Date: 2026-12-05 (UTC).
Repository: `/home/rudra/learn/geomine-iocg-prospectivity`.
Branch: `feat/phase-3-map-and-ai-analyst` at `d5f67c6`.
Authorization: `.agents/prompts/p3/03-prompt-phase-3-merge.md`.

The V3 frontend is integrated into the canonical repository. The local Python package,
scientific values, DVC-tracked data and historical reports remain authoritative. No model
was retrained, no snapshot was re-exported, and no commit, push, branch or deployment was
performed.

## 1. What was integrated

| Area | Result |
|---|---|
| Frontend source | `frontend/src`, `frontend/index.html`, TypeScript/Vite configuration, `.nvmrc`, `package.json`, `package-lock.json` |
| Offline runtime data | `frontend/public/snapshot` (345 files) and `frontend/public/basemap` (6 files) |
| Prebuilt preview | `frontend/dist` (355 files), rebuilt from source during this integration |
| Frontend tests | `frontend/src/tests` plus the existing Vitest setup; 167 tests across 10 files |
| Browser harness | `frontend/e2e` |
| Python support | `scripts/export_phase3_snapshot.py`, `scripts/build_phase3_basemap.py`, `tests/test_snapshot.py` |
| Documentation | Phase 3, refresh, simplification and Inspect V3 reports; prompts; screenshots; `AI_USAGE.md`; `docs/data/DATA_USAGE.md` and audit |
| Provenance copies | `data/processed/phase-3/snapshot_manifest.json`, `validation_results.json`, donor `DELIVERY_MANIFEST.json` under `docs/integration-v3/source-package/` |
| Merge records | `MERGE_AUDIT.md`, `FILE_DECISIONS.csv`, this report and `DATA_LINKAGE.md` |

The donor frontend was copied as a coherent tree. The donor's partial Python subset was not
copied over the canonical package; the four shared modules were byte-identical and were
reused in place. The donor `ruff.toml` was not copied because the root `pyproject.toml`
already configures Ruff for Python 3.13.

## 2. What was not changed

- No raw source under `data/raw/` was modified.
- No processed Parquet, DVC pointer, DVC cache entry or distance manifest was overwritten.
- No score, component, percentile tie rule, cell ID, geometry, feature eligibility, model
  selection or target rule was changed.
- No scientific code was replaced by the UI subset.
- No historical phase report was rewritten. Historical test totals remain historical.
- No commit, push, reset, clean, branch, worktree or publication was performed.

The six shared text files that differed from the archive/donor were merged by meaning:
`README.md`, `AGENTS.md`, `.gitignore`, `.agents/context/GOAL.md`,
`.agents/context/WORK_LOG.md` and `docs/data/DATA_LINEAGE.md`. They were backed up first.

## 3. Data linkage verification

The browser reads the exported snapshot, not the Parquets. The full path and hash map is in
`DATA_LINKAGE.md`.

| Check | Result |
|---|---|
| Snapshot manifest inputs present and hash-matching | 7 / 7 |
| Snapshot manifest code files present and hash-matching | 4 / 4 |
| Declared snapshot outputs hash-matching | 344 / 344 |
| `frontend/public/snapshot` files | 345 |
| `frontend/dist/snapshot` files | 345 |
| `public` vs `dist` snapshot byte identity | 345 / 345 |
| Basemap `public` vs `dist` byte identity | 6 / 6 |
| `uv run dvc status` | Data and pipelines are up to date |
| Three serving Parquets vs DVC pointers and donor copies | identical SHA-256 |
| `*:Zone.Identifier` sidecars copied | 0 |

Snapshot values remain: 30,380 cells, 28,040 zero-score cells, 2,340 nonzero-score cells,
28 known IOCG display records, 27 covered records, 25 positive serving cells, 20 saved
candidates, 1,069 coordinate-valid workbook records behind saved distances. Scores remain
rankings, not discovery probabilities.

## 4. Checks actually run

### Python

| Command | Result |
|---|---|
| `uv run python -m unittest discover -s tests -q` | PASS: 43 tests, 8.364 s |
| `uv run python -m pytest -q` (all collected tests) | PASS: 63 tests and 7 subtests, 21.24 s |
| `uv run python -m pytest -q tests/test_snapshot.py` | PASS: 20 tests, 9.43 s |
| `uv run ruff format --check .` | PASS: 35 files already formatted |
| `uv run ruff check .` | PASS |
| `uv run dvc status` | PASS: data and pipelines up to date |

`pytest` was added as a development dependency (`uv add --dev pytest`, resolved to 9.2.0)
because the imported snapshot tests use pytest. The existing unittest suite still passes.

### Frontend

Run from `frontend/` with Node v24.18.0 and npm 11.16.0. The package requires Node
`>=24 <25`; `.nvmrc` records 24.22.3, which is newer than the installed patch but within the
declared range.

| Command | Result |
|---|---|
| `npm ci` | PASS: 73 packages, 0 vulnerabilities |
| `npm run typecheck` | PASS |
| `npm test` | PASS: 10 files, 167 tests, 14.64 s |
| `npm run build` | PASS: 326 modules transformed; `dist/index.html` 1.09 kB, CSS 95.52 kB, JS 840.34 kB |
| Build output | 355 files in `dist`; 345 snapshot files; 6 basemap files; 72 MB total |
| Rebuilt `dist` vs donor `dist` | `index.html`, JS and CSS byte-identical |

### API mode

The real FastAPI service was started with:

```bash
uv run uvicorn geomine_iocg_prospectivity.api:app --host 127.0.0.1 --port 8000
```

Measured responses (single local run; not latency guarantees):

| Request | Status | Bytes | Observed |
|---|---:|---:|---|
| `/health` | 200 | 124 | 30,380 cells, `phase-b3-v1` |
| `/meta` | 200 | 4,100 | model and capability metadata |
| `/cell?lat=-20.70&lon=140.50` | 200 | 307 | `r-451_c175`, score 0.0, deposition 0.0 |
| `/explain?lat=-20.70&lon=140.50` | 200 | 2,240 | zero-score explanation, `thin_coverage: null` |
| `/cell?lat=-19.65&lon=134.19` | 200 | 308 | `r-422_c45`, score 0.0, deposition 0.0 |
| `/explain?lat=-19.65&lon=134.19` | 200 | 2,244 | zero-score explanation, `thin_coverage: null` |
| `/targets?n=20` | 200 | 13,431 | 20 positive-score candidates, first `r-332_c101` |
| `/layers/score/grid` | 200 | 475,510 | 30,380 cells, layer `score` |
| `/layers/source/grid` | 200 | 510,593 | 30,380 cells |
| `/layers/energy/grid` | 200 | 566,816 | 30,380 cells |
| `/layers/pathway/grid` | 200 | 542,217 | 30,380 cells |
| `/layers/deposition/grid` | 200 | 483,589 | 30,380 cells |
| `/layers/known-deposits` | 200 | 5,440 | 28 records |
| `/layers/known-positive-cells` | 200 | 4,547 | 25 cells |
| `/cell?lat=-91&lon=140` | 422 | 0 | invalid WGS84 coordinates |
| `/cell?lat=0&lon=0` | 404 | 0 | outside study footprint |

`POST /ask` is not implemented.

### Browser checks

An ad hoc Playwright 1.65.2 harness (kept outside the repository in `/tmp/opencode/pw`) ran
two Chromium checks at 1440×900:

1. **API mode** through Vite (`http://127.0.0.1:5173/?cell=r-451_c175`):
   - observed requests to `/api/health`, `/api/meta`, `/api/layers/score/grid`,
     `/api/layers/known-deposits`, `/api/layers/known-positive-cells`, `/api/targets`,
     `/api/cell` and `/api/explain`;
   - the page showed `Local API`, cell `r-451_c175`, score 0, and the zero-deposition
     explanation;
   - no page errors or console errors.
2. **Offline snapshot** (`http://127.0.0.1:5174/?cell=r-422_c45`):
   - observed requests only to the local static server: `metadata.json`, `grid.json`,
     `deposits.geojson`, `targets.json`, one explanation chunk and the local basemap;
   - no `/api/` request and no non-local request;
   - the page showed `Data snapshot`, cell `r-422_c45`, score 0, and the zero-deposition
     explanation;
   - no page errors or console errors.

Screenshots are preserved at:

- `docs/integration-v3/evidence/api-mode-r-451_c175.png`
- `docs/integration-v3/evidence/snapshot-mode-r-422_c45.png`

See `docs/integration-v3/evidence/README.md` for the capture context and asserted requests.

The static preview was served with:

```bash
python3 -m http.server 5174 --bind 127.0.0.1 --directory frontend/dist
```

## 5. Acceptance locations

| Location | Latitude | Longitude | Cell | Result |
|---|---:|---:|---|---|
| Cloncurry review point | −20.70 | 140.50 | `r-451_c175` | HTTP 200, score 0, deposition 0; displayed in API and snapshot mode |
| Tennant Creek review point | −19.65 | 134.19 | `r-422_c45` | HTTP 200, score 0, deposition 0; displayed in API and snapshot mode |

Both are zero-score cells because the deposition component responds at zero. This is not
missing data and not evidence of mineral absence; the UI states the zero-response reason.

## 6. Deletions, exclusions and recovery

No unique source, data, document or historical file was deleted. The integration added
files and replaced only the six shared text files, each backed up externally at:

```text
/home/rudra/backups/geomine-p3-merge-20261205T040146Z/
```

`RESTORE_MANIFEST.json` records the original path, backup path, byte count and SHA-256 of
every backed-up file. `FILE_DECISIONS.csv` records the action and reason for each imported
or reused group, and `DELETIONS_AND_EXCLUSIONS.md` records the exclusions explicitly.

Excluded from the copy, without deleting donor files:

- Windows `*:Zone.Identifier` download metadata (not application data);
- the donor's partial duplicate Python package (canonical local package retained);
- donor `ruff.toml` (root `pyproject.toml` is authoritative);
- donor dependency internals such as `node_modules`.

`frontend/public/snapshot`, `frontend/dist`, `frontend/node_modules` and dependency caches
are ignored by Git. The snapshot and preview remain present in the working tree for offline
use and are recoverable from the donor package or by deliberate regeneration.

## 7. Caveats and unfinished work

- **No DVC remote.** `dvc status` verifies the local cache only. A clean checkout on another
  machine cannot pull the Parquets until a remote is configured.
- **Snapshot is not in Git.** It is a 73 MB generated artifact and is intentionally ignored.
  The integration report and tests assume the working tree still contains it.
- **No Docker run.** Docker was unavailable in this WSL distribution, so the Dockerfile was
  not built or started. API mode was verified with a local uvicorn process.
- **No live LLM or `/ask`.** The Analyst is the labelled prepared demo. There is no live
  language model, token stream or general free-form understanding.
- **No dynamic target filtering in snapshot mode.** Only the 20 saved candidates at 10 km
  exclusion and 20 km spacing are available. The API can serve targets from the distance
  table, but the snapshot adapter deliberately rejects other parameters.
- **No production web server.** The static preview uses Python's simple HTTP server; API
  mode uses the Vite dev proxy. A production deployment, reverse proxy and CORS policy were
  not tested.
- **Browser coverage is narrow.** Chromium at 1440×900 only; no Firefox, Safari, mobile
  device, screen-reader, keyboard-only or reduced-motion acceptance run.
- **Node patch differs.** Installed 24.18.0 satisfies `>=24 <25` but is older than the
  `.nvmrc` pin 24.22.3.
- **No regeneration.** The snapshot was imported, not re-exported. The exporter's behavior
  was exercised only through the imported tests against the existing snapshot.
- **No commit or push.** All integration changes are uncommitted working-tree changes.

## 8. Suggested next action

Review the uncommitted integration diff and the two acceptance screenshots. If acceptable,
the owner can authorize a commit. Before publishing, decide how the 73 MB snapshot and the
prebuilt `dist` should be distributed (donor package, release asset or regenerated build),
because both are intentionally excluded from Git.
