# P1/P2 — Map intelligence local verification (2026-12-06T07:02:52Z)

## Source, base, branch

- Sync prompt: `docs/archive/map-intelligence/GeoMine-P12-sync-prompt.md`
- Source ZIP: `docs/archive/map-intelligence/GeoMine-P12-Map-Intelligence.zip`
  - sha256 `c09209534682c5ef84d0bbe704f84479a6fb54b954ba5057e911ed476e742348`, 28,729,914 bytes
  - extracted outside the repo to `/tmp/opencode/geomine-p12-extract` (no `.git`, caches, `.env`, data copied from it)
- ZIP declared base archive: `GeoMine-Explorer-product-refinement.zip`
  (`base_archive_sha256` `5e00312f7b69f8cc2090842ae52b9d0a0d331a18bc7ab18324a110e6d55d119f`).
  **That base ZIP is not present locally**, but the product-refinement package is applied uncommitted
  in sibling worktree `/home/rudra/.herdr/worktrees/geomine-iocg-prospectivity/enh-ai-analyst-chat-interface`
  (same `57ed626` base). We used it to verify `base_sha256` values.
- Local base commit: `57ed626` (`enh/ghcr`).
- Branch: `feat/map-intelligence`, already a separate worktree at
  `/home/rudra/.herdr/worktrees/geomine-iocg-prospectivity/feat-map-intelligence`. No `enh/ghcr` history rewritten.
- Local backup of the untracked source archive: `/tmp/opencode/p12-backup-20261206T063041Z` (not a repo file; raw data untouched).

## Scope applied

P1 linked Compare workspace (single shared OpenLayers `View`, same selected cell, synchronized pan/zoom,
independent layer/legend, visible failure+retry, pending-scalar note), **P2 lowest-component** categorical map
(minimum of four aligned component grids; exact-tie category; incomplete-evidence; whole-grid counts; no backend change),
**inclusive visible-only range** (normalized 0–1; E2/100 for filtering only; reset; inactive on categorical), and associated
fixes (stale "Demo" label removed, stale aborted layer requests, applied vs draft candidate distance/spacing,
exact ties, Inspect cue in comparison/categorical). `data-ui-build` set to `product-v5-p12`.
**No P3/P4**, no model fit, no E2 numeric change, no raster change, no GA predictor, no new dataset, no LLM/network call,
no numerical/serving artifact change. No P34.

## Manifest reconciliation

Source bytes compared to `CHANGE_MANIFEST.json` `base_sha256`/`release_sha256`. All release hashes verified.

### Base-match (applied release file)
`.agents/context/GOAL.md`, `frontend/e2e/README.md`, `frontend/src/components/CellDetails.tsx`,
`frontend/src/components/MapOptions.tsx`, `frontend/src/map/MapView.tsx`.

### Added (new, absent locally)
`.agents/prompts/context/geomine-p12-sync.md`, `docs/product-next/README.md`, `docs/product-next/p12/**`
(`RELEASE.md`, `gallery.html`, `qa/**`), `frontend/e2e/verify_map_workflows.py`,
`frontend/src/analysis/mapEvidence.ts`, `frontend/src/analysis/mapEvidence.test.ts`,
`frontend/src/analysis/MapAnalysisControls.tsx`, `frontend/src/styles/map-analysis.css`.

### Local differs from base -> manually reconciled (not blindly copied)
- `frontend/src/App.tsx`: local `57ed626` differs from the P12 product-refinement base and lacks its
  settings/session additions. Applied **only the P12 delta** (`base -> release`) generated from the verified base,
  with fuzz; one hunk (`data-ui-build`) applied manually. Preserved local-only structure
  (`inspect`-v3 origin -> `product-v5-p12`, existing Model & data/Help nav, mode badge, no `ProductSettings`,
  no `openSettings`, local CSS set + added `map-analysis.css`; corrected a fuzzy CSS-import insertion).
  **Product-refinement-only changes were not pulled in** (P12 does not require them).
- `README.md`: preserved local newer content (dashboard image, `.agents/prompt` vs `.agents/prompts`,
  root-vs-`docs/product/REPORT.md` path, Docker "All about Docker" section, GHCR note); applied only the
  "Current product increment: P1/P2" section. No repo-structure claims we don't satisfy were copied.
- `.agents/context/WORK_LOG.md`: local differs (newer 2026-12-06 GHCR/version entries; product-refinement
  is not recorded in this worktree). Preserved all entries; appended this verification record. Nothing deleted.
- `.agents/context/GOAL.md`: local matches base; applied release + appended-state (release adds P12 living line).

### Removed paths
Treated as review-only; nothing deleted. (`CHANGE_MANIFEST.json` note + P12 scope.)

### Local data linkage (not committed)
Symlinked canonical, immutable artifacts from `/home/rudra/learn/geomine-iocg-prospectivity` into this worktree
(ignored paths only; no copies, no writes to source): `data/raw/*`, `data/processed/*`, `data/runs/*`,
`models/active.json`, `models/runs`, `.dvc/cache`, `frontend/public/snapshot`, `.env`. No `.env` value printed.
DVC status is up to date. No full pipeline re-run; validated `phase-b3-v1` serving bundle reused unchanged
(run `20261205T091553703264Z`, 30,380 cells, model `phase-b3-v1`, artifact root `models/runs/20261205T091553703264Z`).

### Test-harness-only adaptations (no production change)
`frontend/e2e/verify_map_workflows.py` (delivered by P12) modified for this branch + harness:
- `bypass_csp=True` for the Playwright page only (deployed app sends CSP blocking injected string predicates);
- product-refinement-only expectations reconciled to this branch: `Verified cell evidence` -> `Grounding check passed`;
  `Open settings`/`Model & data`/`About & help` -> `Model & data`/`Help` nav; `Model & data` nav preserved;
- OpenLayers zoom uses `button.ol-zoom-in` (OL exposes `title`, not `aria-label`, and text `+`);
- `linked()` reads both maps in one atomic `page.evaluate` snapshot (kinetic panning race);
- `screenshot("05-settings-providers")` path renamed accordingly. Production app/CSP/build unchanged.

## Scientific invariants (unchanged, verified)

- E2 `prospectivity_score` 0–100; four components 0–1; criteria/input proxies 0–1000. `nativeMaximum` score=100 else=1.
- Relative evidence ranking, **not** discovery probability; no calibrated probability added. Original E2 score, rank,
  exact zeros, missing, no-data, genuine zero vs outside support, tie vs incomplete, model version + serving build preserved.
- Range inclusive `[min,max]`, visual-only; **not** a scientific exclusion, rerank, re-selection, or model update;
  E2 normalized only for selection (E2/100); overlay markers stay; hidden cells remain selectable; no filtering on Lowest.
- Lowest = `min(source,energy,pathway,deposition)`; missing/invalid component => `missing`; ties `===` exact (no epsilon) => `tie`;
  counts sum to full grid `cells.length` (verified 30,380); `requireAlignedGrid` (modelVersion/crs/resolution/origin/id/order/geometry)
  fails visibly. Fixed colors/legends; no network/LLM for deterministic visuals.
- Compare: shared actual OpenLayers `View` (not copied pan/zoom); same selected cell; `requireAlignedGrid`; fail visibly; no silent fallback;
  API/snapshot separation and user settings retained; scalar pending keeps prior layer with explicit label.
- No GA component/final maps as predictors; known-deposit distance/density never a feature; P2a/P2b exclusions preserved;
  no model/serving numerical artifact touched; no snapshot re-export; no retraining. No P34.

## Commands actually run (exit codes recorded)

Python (project venv via `uv`, `UV_CACHE_DIR=/tmp/geomine-uv-cache`, Node-independent):
- `python3 geomine.py doctor` -> **0** (Python 3.13.14; raw archive + workbook present via symlink; active model pointer present;
  Docker Compose v5.8.1; provider creds not printed). (`python` not on PATH; `python3` used.)
- `uv sync --frozen` -> **0**
- `uv sync --frozen --extra data-versioning` -> **0** (DVC optional group; no lockfile change)
- `uv lock --check` -> **0**
- `uv run ruff check .` -> **0**; `uv run ruff format --check .` -> **0** (78 files)
- `uv run ruff format frontend/e2e/verify_map_workflows.py` -> applied; `uv run ruff check frontend/e2e/verify_map_workflows.py` -> **0**
- `uv run pytest -q` -> **117 passed, 7 subtests passed** (1 benign Starlette httpx deprecation warning) -> **0**
- `uv run dvc status` -> **"Data and pipelines are up to date."** -> **0**
Frontend (`cd frontend`, Node **v24.18.0**, `.nvmrc` 24.22.3, locked `package-lock.json`, `npm ci` -> **0**):
- `npm run typecheck` -> **0**; `npm test` -> **12 files / 179 tests passed** -> **0** (incl. new `mapEvidence` tests)
- `npm run build` -> **0**; `npm run test:integration` -> **12 files / 179 passed** (real snapshot symlink) -> **0**
  (re-run after edits; `npm run test:integration` requires `frontend/public/snapshot`, present here)
Docker:
- `docker compose build app` -> **0** (`geomine-iocg-prospectivity:local`; pinned bases; no publish). Local `frontend/public/snapshot`
  symlink temporarily moved out of the build context for the build and restored (no repo change); container builds in API mode.
- `docker compose up -d app` + `docker compose ps` -> **healthy**; app on `127.0.0.1:8000`; canonical `models`+`data/processed`
  + `docs/phases/p1/phase-b3` bind-mounted read-only via `/tmp/opencode/geomine-p12-compose.override.yaml`.
- `GET /api/health` -> **200** `{status:ok,dataset_status:validated,cells:30380,selected_model_version:phase-b3-v1,run_id:20261205T091553703264Z,bundle_sha256:4b15486b...,artifact_source:versioned_bundle}`;
  `GET /api/meta` -> **200**; `GET /` -> **200** (built UI served).
- No `docker compose` on a second port; no image pushed; no remote changes.
E2E (real OpenLayers + real serving data; no fixtures):
- QA env: `uv venv /tmp/opencode/pwvenv`, `uv pip install playwright` -> **Playwright 1.65.3** (user-approved; no repo/lock change);
  Chromium `~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`.
- `python frontend/e2e/verify_map_workflows.py --stage p12 --url http://127.0.0.1:8000/ --out /tmp/geomine-real-p12 --chromium ...`
  -> **Real-map acceptance PASS** -> **0**. No uncaught page errors. Screenshots copied to `screenshots-e2e/`; real app screenshots `screenshots-real/`.
- Real screenshots captured at **1440x900 (desktop)**, **1024x768 (laptop)**, **390x844 (mobile)**, Explore + Compare.
Repository hygiene: `git diff --check` -> clean; only reviewed files staged; no `.env`, secrets, raw data, DVC pointers, model/snapshot, or generated `dist` staged.

## Blockers / limitations (honest)

- Full e2e against the **product-refinement** UI couldn't be run verbatim because this branch is `enh/ghcr`+P12 and does
  **not** include the separate product-refinement package; reconciled test selectors to this branch's actual UI instead.
  Product-refinement itself was **not** merged (out of P12 scope). P34 not applied (no P34/P3/P4 in this increment).
- Real **before** screenshots: pre-sync container image was rebuilt in place; not captured as a second live instance.
  P12 supplies real-app `qa/before` + `qa/after` fixtures at `docs/product-next/p12/qa/`; this report records **real after** app screenshots.
- E2E `screenshot("05-settings-providers")` etc. renamed in our harness; nothing production-affecting.
- CSP `bypass_csp` is test-only. Kinetic-panning race in the shipped test predicate was fixed in test code; app already shares the view.
- Performance observed on this machine (not promised): `uv run pytest -q` ~28 s; `npm test` ~16 s; `npm run build` ~2 s; `docker compose build app` ~141 s;
  `docker` app healthy; e2e ~tens of seconds. 8 GB laptop honored; no heavy GIS jobs run.
- Original ZIP fixture results are **not** treated as production pass; production correctness rests on this local run against the real bundle.
- No live LLM provider acceptance claimed (deterministic analyst); provider/fallback identity preserved. No DVC remote; DVC checked local cache.

## Proposed next action

Human review of `git diff` + `git diff --stat`, then commit staged work on `feat/map-intelligence`. No push/merge unless authorized.
Scientific + UI invariants above are a checklist for review. Optional follow-ups: merge product-refinement base separately (out of P12),
capture real before/after pairs from a pinned old image, re-run `stage=p34` only after P34 sync.
