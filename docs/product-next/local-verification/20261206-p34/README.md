# P3/P4 local verification — 2026-12-06

## Scope, source and base

- Branch: `feat/map-explain-candidate-review`.
- Source/base commit: `57ed626953a1a8d211266d1efed62bc7d1da2426` on `enh/ghcr`.
- Verified pre-commit working tree on 2026-12-06; no model, raw-data, processed-data, DVC-pointer,
  active-model, or scientific-artifact changes.
- Supplied P12 archive `GeoMine-P12-Map-Intelligence.zip`, SHA-256
  `c09209534682c5ef84d0bbe704f84479a6fb54b954ba5057e911ed476e742348`.
- Supplied P34 archive `GeoMine-P34-Explain-Candidate-Review.zip`, SHA-256
  `85a661e6c0f76feeda9bb3aae914add5b799ca2a592ec0a043962dfb2c0820f4`.
- P34 manifest `base_archive_sha256` equals the actual P12 archive hash. P12 was applied first;
  P34 was then applied incrementally. P34 was not applied over original Phase 4 or used to bypass
  accepted P12. The preceding product-refinement base recorded by P12 was retained where useful.
- Source archives were extracted outside the repo for byte/hash review and were not committed by
  this report. Source changed paths were inspected; removed paths were treated only as review
  suggestions, never automatic deletions. `frontend/`, scientific numerical code, model artifacts,
  raw inputs, snapshots, historical reports, and `.env` were not overwritten wholesale.

## Changed-file reconciliation

- **P12 + product-refinement base:** retained existing accepted P1/P2 work and applied missing
  `frontend/src/analysis/*`, `MapView`/`MapOptions`/`CellDetails` changes, `ProductSettings`, analyst
  session isolation, styles, e2e, product-refinement docs, current prompts, `.githooks/pre-commit`,
  `scripts/audit-image.sh`, `scripts/install-git-hooks.sh`, and `.dockerignore`.
- **P34:** retained P12 evidence and screenshots and applied `MineralGuide`, `CandidateComparison`,
  `candidateEvidence`, `guideState`, `review-analysis.css`, `reviewEvidence.test.ts`, `App.tsx` and
  `MapAnalysisControls` deltas, release docs/QA, real-app `verify_map_workflows.py`, request-scoped
  `routes.py`, and `test_phase4_analyst.py` additions.
- **README:** manually reconciled. Kept current dashboard image, operations, Docker/GHCR/organization
  additions and version notes; corrected current prompt paths; kept P12/P34 history; added
  product-refinement links and local-verification link. No P12/P34 screenshot was removed.
- **`.dockerignore`:** merged P34 test/cache exclusions with current container exclusions; preserved
  secret/data rules.
- **`.agents/prompts/`:** current setup/sync prompts moved to `.agents/prompt/`; historical phase
  prompts and added `.agents/prompts/context/*` retained. No prompt or historical report deleted.
- **GOAL/WORK_LOG:** appended dated P12/P34/local verification entries without deleting prior
  records. Current repository documentation added under `docs/product-next/`; current
  `docs/engineering/`, `docs/archive/`, package version/lock, workflows, `Dockerfile`, and newer
  local organization work were retained.
- **Analyst:** request-scoped provider/model/session-header overrides only; no process-global
  environment mutation, no secret persistence, no API contract change, and no numerical change.
  Deterministic verified answers do not require an LLM.
- **Removed paths:** none applied. `.github/README.md` and any other locally removed current files
  were not restored; supplied removal suggestions were not used to delete local work.

### Integration fixes discovered by real-app verification

1. **Zoom accessible names:** OpenLayers zoom controls exposed only `+`/`–`; explicit `aria-label`
   values `Zoom in`/`Zoom out` added. No visual or camera behavior changed.
2. **QA-only CSP handling:** `verify_map_workflows.py` uses Playwright `bypass_csp=True` because
   Playwright `wait_for_function` evaluates predicates in the page while the app forbids `eval`.
   The deployed app CSP is unchanged; no `unsafe-eval` was added.
3. **Linked-camera settling:** Compare assertion waits for kinetic panning and both maps'
   `data-moving=false`, then compares actual shared camera. The acceptance was not weakened.
4. **Guide invalidation filter:** changing selection/source now restores captured prior layer and
   inclusive range, stops playback, and restarted guide clears the filter for its steps; exiting
   still restores/keeps according to Return/Keep semantics.
5. **Laptop coverage:** real-app gate now checks 1024×768 in addition to 1440×900 and 390×844,
   after resizing without reload, no horizontal overflow, and no page errors.
6. **P34 interaction supplement:** added `verify_p34_interactions.py` for auto-play, invalidation,
   restart/return filter restoration, pin cap four, pin removal, one synthetic canonical-detail
   abort + Retry details, no external requests, and no LLM `/api/ask`. Ranked values remain visible
   during detail failure.

## Scientific invariants checked

- Existing validated E2 `phase-b3-v1` reused unchanged; no pipeline/model regeneration; no GA
  comparison values used as predictors; no scientific output modified.
- E2 score remains relative evidence on **0–100**, not discovery probability; components **0–1**;
  criteria **0–1000**; selected cell ID, coordinates, original candidate rank, exact ties, zero,
  missing, unknown/unassessed coverage, NoData and outside-support distinctions remain visible.
- Compare uses one actual OpenLayers `View`, retained selection, linked pan/zoom, independent legends,
  aligned served geometry, visible compare errors, inclusive visual-only range, fixed legends and
  overlays; range does not rescue filtered cells from Inspect/Search.
- Lowest-component has six categories, complete-grid counts summing to **30,380**, numeric filter
  disabled in that mode, visible retry; counts are not area-weighted/deposit counts.
- Guide has exactly Source, Energy, Pathway, Deposition, Together on canonical cell evidence, actual
  component/criteria scales, no inferred fluid path/probability/additive shares; manual + optional
  auto playback; reduced motion disables auto and retains manual; selection/source invalidates;
  restores prior map/layer/filter; Keep retains final layer while restoring range; no network/LLM.
- P4 pins 2–4 in original order; fifth disabled; removal works; shortlist/source resets pins; no
  candidate reranking; canonical `/api/explain` serially verified against cell/model/coordinates/
  score/component equality; unavailable detail explicit + retry; no invented percentages; map
  highlight uses actual served coordinates; original ranks retained.
- API/snapshot separation retained; no silent fallback; `phase-b3-v1` checked against active source;
  no unexpected external requests observed in real-app probes.

## Environment and artifacts

- `uv run python --version`: **Python 3.13.14**, `.venv/bin/python`, uv **0.13.6**; system `python3`
  was 3.14.4 and `python` was not on PATH; launcher used the project environment.
- `node -v`: **v24.18.0**; `npm -v`: **11.16.0**. `frontend/.nvmrc` says **24.22.3**; native checks
  used local Node 24.18.0. Locked packages only; no `package-lock.json` or `uv.lock` change.
- `docker --version`: **29.1.3**; `docker compose version`: **v5.8.1**; Docker daemon responded.
- Active model `models/active.json`: `schema_version=geomine-active-model-v1`, `model_version=phase-b3-v1`,
  `run_id=20261205T091553703264Z`, `artifact_root=models/runs/20261205T091553703264Z`,
  `bundle_sha256=4b15486b1745b3a0f9f903db336291ec11eaf45ffbfcf1e37291bbc85be17477`.
- `/api/health` on real app: `status=ok`, `dataset_status=validated`, `cells=30380`,
  `selected_model_version=phase-b3-v1`, `api_version=phase-2-v1`, `artifact_source=versioned_bundle`,
  same run/bundle. `/api/meta`: 30,380 cells, 5 km EPSG:3577 grid, WGS84 display.
- Reused the prior validated local bundle/snapshot/processed data; **no full pipeline rerun** and no
  artifact regeneration. DVC pointers unchanged.
- Because a separate unrelated container used port **8000**, native app used `python3 geomine.py
  serve --port 8010`; no second instance shared a port. `python3 geomine.py doctor` separately
  reported raw archive/workbook/frontend build/active model present. No provider secrets printed.
- Playwright test-only **1.65.3** and Chromium used; no project production dependency added; no lock
  changed; cached browser reused. Playwright installation/removal does not alter source. App CSP
  remains unchanged.

## Exact commands and observed results

Commands run from repo root unless noted. `python` vs `python3` difference is recorded above.
Initial `python geomine.py doctor`: **exit 127**, `command not found: python`; final `python3 ...`
passed. No claim that skipped tests passed.

### Python / source integrity

```text
python3 geomine.py doctor
  PASS Python 3.13.14; raw archive; deposit workbook; frontend build present;
  active model pointer present; Docker Compose v5.8.1; no credentials printed.
uv sync --frozen
  PASS; checked/installed pinned project packages; no lock update.
uv run ruff check .
  PASS (after final re-run; no findings).
uv run ruff format --check .
  PASS (after final re-run; no reformat needed).
uv run ruff format frontend/e2e/verify_map_workflows.py frontend/e2e/verify_p34_interactions.py ...
  PASS changed-file formatting; repository check afterward.
uv run pytest -q
  PASS; see final recorded count in WORK_LOG and command output; includes 7 subtests.
```

### Frontend (workdir `frontend`; Node 24.18.0, locked npm 11.16.0)

```text
npm ci --no-audit --no-fund
  PASS; 73 locked packages; no lock edits.
npm run typecheck
  PASS; tsc -b.
npm test
  PASS; see final count in WORK_LOG; Vitest maxWorkers=1.
npm run build
  PASS; tsc -b + Vite 8.4.1 production build; 339 modules; API mode.
npm run test:integration
  PASS; node scripts/test-snapshot.mjs; real local snapshot required; no fixture substitution.
```

### Real app and browser

```bash
python3 geomine.py serve --port 8010
curl -s http://127.0.0.1:8010/api/health
curl -s http://127.0.0.1:8010/api/meta
```

App returned the artifacts listed above. Browser tests used reduced-motion where appropriate; automatic
guide test used `no-preference`. No uncaught page errors, no external requests. No live-provider LLM
answer tested; no `/api/ask` is called by P12/P34 deterministic visual checks. A single aborted
canonical-detail request in the supplemental test is explicitly synthetic test instrumentation,
not a production error or fake data substitution; retry returned real API evidence.

```bash
# QA-only environment; no production lock changed; no Chromium download needed
uv venv /tmp/opencode/geomine-p34-qa
uv pip install --python /tmp/opencode/geomine-p34-qa/bin/python playwright
qa=/tmp/opencode/geomine-p34-qa/bin/python
$qa frontend/e2e/verify_map_workflows.py --stage p12 --url http://127.0.0.1:8010/ --out /tmp/geomine-final-p12
$qa frontend/e2e/verify_map_workflows.py --stage p34 --url http://127.0.0.1:8010/ --out /tmp/geomine-final-p34
$qa frontend/e2e/verify_p34_interactions.py --url http://127.0.0.1:8010/ --out /tmp/geomine-final-p34-interactions
```

Observed: `Real-map acceptance PASS` for P12 and P34; all seven P34 supplemental `PASS` lines;
real OpenLayers, 30,380 cells, linked maps, range/category/layout, P34 guide/pins/retry, no external,
no LLM. The equivalent in-repo QA-only installation is `uv pip install playwright`, but `uv sync`
can remove it; using the separate `/tmp/opencode/geomine-p34-qa` environment avoids that. Earlier
direct `uv run python frontend/e2e/...` runs also passed on the same app. Committed screenshots are
from actual runs; final re-runs on the final built app passed. Existing `geomine-verify` on port
8000 was not stopped, rebuilt, or modified.

### Source integrity / DVC

```text
git diff --check
  PASS no whitespace errors.
command -v dvc / uv run dvc status
  FAIL/UNAVAILABLE: no dvc CLI; `error: Failed to spawn: dvc; No such file or directory`.
find data models -name '*.dvc' ...
  DVC pointers found; none changed in git status.
models/active.json and serving bundle path/hash inspected; unchanged.
git diff --name-only ...
  No raw data, processed Parquet, model, active-pointer, `.env`, `.dvc`, or serving-artifact output.
```

No `dvc repro`, `dvc pull`, pipeline, training, raster rebuild, image publication, push, or remote
change was run. DVC status is **blocked by missing CLI**, not claimed passed; unchanged pointers and
existing validated API are the evidence used.

### Docker

```text
GEOMINE_IMAGE=geomine-iocg-prospectivity:p34-review docker compose build app
```

- Attempt 1: **exit 1**; frontend-build succeeded (locked `npm ci`, Node `24.22.3`, `npm run build`,
  339 modules); pinned Python dependency step failed downloading `scipy==1.18.1` (package extraction/
  network timeout; suggested `UV_HTTP_TIMEOUT` increase). No final image.
- Attempt 2: **exit 1** before build; Docker Hub `docker/dockerfile` metadata TLS handshake timeout.
- Docker `compose up`, `compose ps`, and containerized browser acceptance **not run** because no final
  image was built. Native app + locked frontend + real-map checks above passed. This is an
  **environment/network blocker, not a source test failure**; no Docker result is claimed.
- No existing container, image `:local`, volume, `.env`, secret, remote, or registry was modified.

## Screenshots

All PNGs below are from the actual app, actual serving bundle, actual OpenLayers rendering, and
**30,380 real cells**. Release-supplied synthetic screenshots are separate and retained.

- P12 actual: [`screenshots/p12/`](screenshots/p12/)
- P34 actual desktop **1440×900**, laptop **1024×768**, mobile **390×844**: [`screenshots/p34/`](screenshots/p34/)
  - `01-explore`, `02-candidates`, `03-inspect`, `04-analyst`, settings/model/search
  - `09-compare`, `10-range-settings`, `11-filtered-comparison`, `12-lowest-component`
  - `13-guide-start`, `14-guide-source`, `15-guide-energy`, `16-guide-pathway`, `17-guide-deposition`, `18-guide-score`
  - `19-pins`, `20-candidate-comparison`, `21-candidate-inputs`, `22-pinned-map`
  - `23-laptop-explore`, `24-laptop-compare`, `25-mobile-explore`, `26-mobile-compare`, `27-mobile-explain`
- Supplemental guide/pin/detail retry: [`screenshots/p34-interactions/`](screenshots/p34-interactions/)
- No image-input review is claimed in this report; browser assertions and saved files were checked.

## Performance observations and accessibility

- No formal FPS/memory benchmark or CI performance threshold measured; no performance regression claimed.
- Actual `data-rendered-feature-count=30380`; readiness checks passed inside 120s on real app; no
  transient range error in probes; no unexpected network. Compare loads second grid lazily; Compare
  and P34 canonical details load serially; Compare grids reuse cached geometry/no new model run;
  guide needs no key/LLM; existing `GUIDE_STEP_MS=4200`; reduced-motion disables auto-play.
- Playwright checks horizontal overflow at desktop/laptop/mobile and resize without reload; keyboard
  focus/pin/settings paths were exercised by scripted roles; zoom now has accessible names; no known
  remaining accessibility issue from these checks. No claim of full WCAG audit.
- App CSP unchanged. QA-only CSP bypass is not a production security change. No secret in page or
  docs. No network fetch for scientific visuals beyond same-origin app data.

## Blockers / proposed next action

- **Docker:** retry `GEOMINE_IMAGE=geomine-iocg-prospectivity:p34-review docker compose build app`
  with reliable Docker Hub/PyPI access and `UV_HTTP_TIMEOUT=300` where honored; then run isolated
  `GEOMINE_PORT=8011` Compose + `compose ps` + real-map check. Do not modify locks or publish.
- **DVC:** install/reviewed local DVC tooling separately and run `uv run dvc status` (or environment
  `dvc status`) without `dvc pull/repro`; confirm pointers and bundle unchanged.
- **Provider:** optional separately authorized Ollama/Groq acceptance on disposable non-secret
  session; verified deterministic API is not a successful live-LLM test.
- **Science:** production scientific validity is not inferred; retain blocked Q8/thin-coverage and
  other historical scientific limits. No full clean-data rebuild in this UI-only sync.
- **Node:** native Node 24.18.0 passed; exact local `.nvmrc` 24.22.3 not installed. Docker pinned
  24.22.3 could not complete due network. No lock update made.

No live provider, production deployment, published image, pushed branch, or scientific validation is
claimed. No source blocker remains for native/locked P12/P34 checks.
