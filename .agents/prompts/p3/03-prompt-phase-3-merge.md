# GeoMine local integration: Phase 3 project + Inspect V3 UI

You are working on my local GeoMine application. I developed the scientific Python project and datasets locally, then developed the newer Inspect V3 frontend separately. Integrate that V3 UI into the existing local application and reconcile duplicates without losing required code, data, documents, provenance, or useful local changes.

Complete the audit, implementation, verification, and reversible cleanup. Do not stop after proposing a plan.

WHAT EVER YOU DID MAKE SURE YOU CREATE A DOC SO WE KNOW ABOUT WHAT YOU DELETED. 

## 1. Locate the inputs and establish authority

Find these inputs within the project locations I provide, or discover them from the current workspace:

- LOCAL_REPOSITORY: my actual existing GeoMine Git repository, including its current tracked, untracked, and ignored files.
- UI_DONOR: geomine-ui-inspect-v3(1).zip, geomine-ui-inspect-v3.zip, or its extracted geomine-ui-inspect-v3 directory.
- BASE_REFERENCE: geomine-pharse3-review.zip, if available. The spelling “pharse3” is the uploaded filename. this branch it self this work. 

The Phase 3 archive has files at its root; the UI archive has a geomine-ui-inspect-v3 wrapper directory. Normalize that wrapper when comparing. Do not accidentally nest a second complete project under frontend/.

My actual local repository is the base application. The Phase 3 ZIP is a comparison reference; it must not overwrite newer local work. The V3 package is the intended UI donor, not a replacement for the whole repository.

Read applicable AGENTS.md files, .agents/context/GOAL.md, .agents/context/WORK_LOG.md, the active phase briefs, docs/phases/p2/API_CONTRACT.md, and the V3 brief and integration documentation.

This request explicitly authorizes the local integration, necessary compatibility fixes, validation, documentation updates, and reversible cleanup described here. Older Phase 2-only or V3-only status statements do not block this integration. Preserve their scientific restrictions and historical context. Do not expand into retraining, new scientific features, a live LLM analyst, or deployment.

Proceed with reasonable reversible decisions and record them. Ask only when an unresolved conflict materially affects data identity, model behavior, unique user work, or a genuinely irreversible action. Do not request confirmation for every copy or edit.

## 2. Treat these archive findings as evidence to recheck locally

A prior read-only comparison of the exact supplied ZIPs found:

| Comparison after removing the UI wrapper | Files |
|---|---:|
| Phase 3 archive | 262 |
| V3 UI archive | 962 |
| Shared relative paths | 18 |
| Shared paths with identical bytes | 12 |
| Shared paths with different bytes | 6 |
| Only in Phase 3 | 244 |
| Only in V3 | 944 |

The six shared files with different contents are:

- AGENTS.md
- README.md
- .gitignore
- .agents/context/GOAL.md
- .agents/context/WORK_LOG.md
- docs/data/DATA_LINEAGE.md

Merge these deliberately. Do not choose a version using filename, timestamp, ZIP title, or “newest wins.”

Four Python files in the UI package match the Phase 3 copies exactly: src/geomine_iocg_prospectivity/__init__.py, explanation.py, phase1b_dataset.py, and serving_contract.py. The UI package contains only this scientific subset; it does not contain the complete backend or api.py. Reuse the complete local Python package.

The three UI Parquets matched both the size and MD5 in the Phase 3 .dvc pointers:

| Relative data path | Bytes | MD5 |
|---|---:|---|
| data/processed/phase-b3/phase_b3_cells.parquet | 1169014 | 97de3c7120e5ebc75d9b0780cc2aa997 |
| data/processed/phase-b3/phase_b3_deposit_distances.parquet | 257371 | cbb04fb8c12091d92b2782bbc5f2591b |
| data/processed/phase-1b/phase1b_deposit_audit.parquet | 6176 | ed58a2760285b1484e3a59a2e1c0dfc2 |

A .parquet.dvc pointer and its .parquet data file are complementary, not redundant copies. The Phase 3 archive does not contain these three actual Parquets or the complete raw dataset. Inspect the real local data and DVC state before restoring anything.

All 345 frontend/public/snapshot files matched their frontend/dist/snapshot counterparts. Each snapshot tree totals 72,908,985 bytes. All six basemap files and the favicon also match across public/ and dist/. This is expected source/build duplication.

The UI DELIVERY_MANIFEST.json listed 961 payload files whose hashes and sizes all matched. The 962nd file is that manifest itself. Its snapshot manifest's 344 declared outputs, seven inputs, and four code entries also matched. These are file-integrity findings, not a fresh local build, API test, or browser test.

Recheck all relevant claims against my local workspace. If it has evolved, document the differences; do not force it back to an archived state merely to match these figures.

## 3. Audit first and prepare recovery

Before editing:

1. Identify the real Git root, current branch, status, staged changes, unstaged changes, and untracked work. Preserve all existing changes.
2. Inventory both inputs, including relevant hidden and ignored files. Use rg for references and explicit inspection for ignored files. Exclude dependency internals from routine searches, but inspect their top-level contents before classifying anything as disposable.
3. Locate actual raw archives, the workbook, complete geodatabases, processed data, models, notebooks, reports, assignment PDFs, environment files, DVC metadata, cache, and remotes. Do not print secret values.
4. Pay special attention to .venv/problem-statement/: both project instruction files say important assignment PDFs may be there. Never assume every file under .venv is a disposable dependency.
5. Inspect DVC configuration and status. The archived .dvc/config has only a local cache setting and no remote. Do not assume dvc pull can recover missing data. The cache may hold the only usable data copy.
6. Record checksums for protected scientific artifacts and files you will edit, replace, or consolidate. Stream large-file hashing; avoid loading whole rasters or duplicating entire datasets.
7. Back up files that will be replaced or edited to a timestamped location outside the active repository. Record original path, backup path, size, and hash in a restore manifest. Preserve the donor ZIP unchanged.
8. Create docs/integration-v3/MERGE_AUDIT.md and FILE_DECISIONS.csv before integration.

For each relevant file or grouped generated tree, classify:

- KEEP_LOCAL_CANONICAL
- IMPORT_UI
- MERGE_CONTENT
- IDENTICAL_REUSE
- KEEP_REQUIRED_RUNTIME_ASSET
- KEEP_HISTORICAL_EVIDENCE
- REBUILD_GENERATED
- QUARANTINE_CONFIRMED_REDUNDANT
- KEEP_UNRESOLVED

FILE_DECISIONS.csv must record source path, destination/counterpart, role, comparison result, hashes where applicable, relevant references, chosen action, reason, and recovery path. “No import found” is not sufficient evidence that a document or dataset is unused.

Do not run git reset --hard, git clean, destructive mirror/sync commands, automatic stash/reset, broad recursive deletion, or an extension-based cleanup. Do not change branches, commit, push, or publish unless separately requested.

## 4. Merge according to file responsibility

### Keep the local scientific application authoritative

Preserve the complete src/geomine_iocg_prospectivity package, existing scientific scripts, tests, notebooks, raw sources, trained artifacts, DVC pointers/cache, pyproject.toml, uv.lock, .python-version, Dockerfile, and original phase documentation.

Compare the UI's four shared Python modules against current local files. If identical, reuse local files and do not create a duplicate package. If different, inspect the actual diff and provenance before resolving it. Never replace the complete backend with the UI subset.

### Import the coherent V3 frontend

Import or merge all related frontend pieces together:

- frontend/src, including components, styles, map, data adapters, Analyst, search, interactions, and tests.
- frontend/package.json, package-lock.json, .nvmrc, tsconfig.json, vite.config.ts, and index.html.
- frontend/public/snapshot, frontend/public/basemap, favicon, and their notices.
- frontend/e2e and useful verification instructions.

If an existing local frontend is present, compare it with V3 and preserve unrelated useful local changes. Do not copy only App.tsx or CSS. Maintain one canonical frontend source tree and the existing OpenLayers Canvas renderer.

Preserve the supplied dist as a recoverable reference until a clean local source build succeeds. Never hand-edit compiled JavaScript or CSS.

### Integrate support files without replacing existing directories

Add or merge scripts/export_phase3_snapshot.py, scripts/build_phase3_basemap.py, and tests/test_snapshot.py. Preserve existing scripts and tests.

Bring across useful new docs/phases/p3*, docs/data/DATA_USAGE.md, DATA_USAGE_AUDIT.json, V3 prompts, screenshots, source notices, and AI_USAGE.md. Preserve prior phases and useful historical evidence. Treat these reports as records of their original environments.

Merge README.md, AGENTS.md, GOAL.md, WORK_LOG.md, DATA_LINEAGE.md, and .gitignore by meaning. Append work-log evidence and update living-state sections; do not erase previous work or rewrite the original assignment.

Retain the UI DELIVERY_MANIFEST.json as donor-package provenance, preferably under docs/integration-v3/source-package/. Do not present it as a manifest of the newly merged repository.

## 5. Handle data and duplicates conservatively

For each of the three matching Parquets:

- If the canonical local file already matches, reuse it.
- If it is missing, restore from the UI only after checking the actual local .dvc pointer and applicable manifest.
- If it differs, preserve both versions separately and investigate. Do not overwrite the local file or relabel its model version to satisfy the frontend.

Keep .dvc pointers, manifests, schemas, dataset provenance, and raw sources. Do not delete DVC cache objects as ordinary duplicates. Respect existing DVC/Git policy and avoid silently adding large data contents to Git.

Keep frontend/public/snapshot as the input used by development and builds. A standalone prebuilt preview needs a complete frontend/dist, including dist/snapshot and dist/basemap. Generated output can be rebuilt or excluded from Git without deleting the only usable offline preview.

Do not run the snapshot exporter merely because the UI changed. Existing exported data already matches the reference artifacts.

Important exporter behavior: --output alone does not isolate all writes. The exporter also rewrites data/processed/phase-3/snapshot_manifest.json and removes obsolete files in an existing output directory. If a concrete problem requires regeneration, first inspect side effects and provenance handling, use a genuinely isolated staging copy, and preserve original inputs and manifests. Do not claim an old hardcoded source revision represents newly changed code.

Several other equal-byte files have distinct roles. Phase 1A and Phase 1B expert schemas belong to separate stages. The duplicated Phase 1A reports/images and reused before/after screenshots may have different inbound links. Inspect script, notebook, manifest, Markdown, image, and runtime references before consolidating them.

Only quarantine confirmed redundant files after updating necessary references and passing affected checks. Record exactly how to restore them. Leave ambiguous files in their original locations. There is no permanent deletion of unique source, data, documents, or historical evidence in this task.

Keep useful duplication when the paths serve different workflows. Optimizing for the fewest files is not the goal.

## 6. Preserve a coherent development environment

Use the local project's Python/uv environment and existing lockfile. The base project requires Python >=3.13 and configures Ruff for py313.

The UI root ruff.toml targets py312 and can override the canonical pyproject.toml configuration. Do not copy it blindly into the root. Reconcile needed settings into the existing canonical configuration.

requirements-export.txt describes a separate standalone export environment. It must not replace or be installed indiscriminately over the canonical uv environment.

The frontend declares Node 24.x; .nvmrc records 24.22.3. Respect package-lock.json and use npm ci. Do not upgrade the stack as part of the merge.

The existing Python tests use unittest, while the imported snapshot tests use pytest. The archived base environment has no pytest dependency. If needed, add only a compatible project-local test dependency, documenting the minimal lock change. Do not claim that unittest discovery executed pytest-style functions.

Inspect .env files without exposing secrets. The old integration guide mentions frontend/.env.example, but none exists in the supplied UI archive. Add a small accurate nonsecret example if useful, describing only variables supported by the code.

Respect the 8 GB CPU-only laptop: bounded work, no parallel memory-heavy GIS processing, no needless notebook reruns, no raw-raster rebuilding, and no dependency reinstall solely for tidiness.

## 7. Connect the V3 UI to the existing application

Inspect frontend/src/data/{index,api,snapshot,types,http,projection}.ts and the real backend contract. Use the existing adapter boundary.

The UI already supports:

- Snapshot mode by default.
- API mode when VITE_DATA_MODE=api is set at Vite startup or build time.
- Optional VITE_API_BASE, normally the same-origin /api prefix.

Its existing API requests are:

- GET /health
- GET /meta
- GET /cell?lat=...&lon=...
- GET /explain?lat=...&lon=...
- GET /targets
- GET /layers/{score,source,energy,pathway,deposition}/grid
- GET /layers/known-deposits
- GET /layers/known-positive-cells

Verify these against the running local service. The complete map must use /layers/{layer}/grid. The /layers/{layer} point route is bounded and is not a replacement for the whole grid.

The Vite configuration already proxies /api to http://127.0.0.1:8000 and strips /api. Prefer this same-origin local route. A plain Python static server does not provide that proxy. The frontend CSP restricts connections to the same origin; an absolute API URL on another port is not an automatic solution. Do not relax CSP/CORS broadly to hide incorrect routing.

Provide and verify both:

1. A local integrated UI using the actual FastAPI backend.
2. The preserved offline snapshot preview.

Starting FastAPI next to the supplied snapshot build does not make that build use the API. Confirm real /api requests in the browser or equivalent runtime evidence and verify the visible mode. Keep API failures visible; never silently replace failed API responses with snapshot data.

Vite variables are baked into builds. Inspect active environment files and ensure an API-mode test does not accidentally replace the intended snapshot delivery. Use explicitly configured or separately staged builds where needed.

The existing Dockerfile runs the backend only. Preserve it unless a necessary integration adjustment is demonstrated. Do not claim a combined production server or Docker deployment unless actually implemented and run. Local backend plus Vite development mode is a valid clearly documented local workflow.

## 8. Preserve scientific values and capability boundaries

For the unchanged supplied dataset, verify:

- Selected ranking: E2 expanded geological baseline, model version phase-b3-v1.
- 30,380 cells; EPSG:3577 analysis grid; 5,000 m resolution; origin (0,0).
- 28,040 exact-zero score cells and 2,340 nonzero-score cells.
- 28 displayed actual IOCG records, 27 covered IOCG records, and 25 positive serving cells; these are different counts.
- Four components: source, energy, pathway, deposition.
- 20 saved snapshot candidates with 10 km exclusion and 20 km spacing.
- Distance provenance uses all 1,069 coordinate-valid workbook records across commodities, not just the 28 IOCG markers.

Do not alter model scores, components, percentile tie behavior, cell IDs, geometry, feature eligibility, model selection, or target rules during UI integration. Preserve zero, missing input, outside-support location, tiny positive value, and unassessed thin coverage as different states. Scores remain rankings, not discovery probabilities.

GA component/final prospectivity maps remain comparison-only. Known-deposit distances remain post-score target filters. Do not introduce either as predictive features.

Keep snapshot targets saved and API targets dynamic according to their actual adapters. Restoring the distance Parquet does not enable dynamic snapshot filters. Do not demand identical target narrative strings when the existing snapshot and API format explanations differently; compare IDs, order/rank, scores, coordinates, distances, and documented semantics.

The prepared Analyst remains an explicitly labelled demo with ten prepared scenarios and the exact selected-cell action. /ask and a live grounded LLM are not implemented. API mode does not create them. A snapshot-only Analyst example must report its limitation rather than quietly mixing sources.

Historical snapshot metadata says the distance file was missing at export time; later refresh documentation records its restoration. Preserve the original generation facts and explain the current situation in a new integration addendum. Do not flip old capability flags or edit historical hashes just to make tests pass.

If local scientific data or canonical code differs from the archive, investigate and document that mismatch. Preserve the current model and perform a valid compatibility assessment; do not fabricate archive parity or weaken validation.

## 9. Preserve the intended V3 interactions

Retain the existing visual identity and complete V3 behavior:

- Clear Inspect view with the overall score, explanation, component responses, input availability, and evidence.
- Bounded Input values dialog with functioning focus and close behavior.
- Copy a cell and paste it into Search to resolve that same cell.
- Exact-coordinate search, cell IDs, town/deposit search, outside-support handling, and conflicting-input validation.
- Explicit “Explain this cell” action bound to the selected cell and current data source.
- Analyst history retaining each answer's captured cell/source context.
- Prepared examples, candidate-to-map navigation, active-layer walkthrough, and correct cancellation/restoration.
- Map selection and view stability during ordinary panel, layer, or palette changes.
- One OpenLayers Canvas map, accurate selected polygon, local basemap assets, attribution, and responsive layouts.

Do not implement the previous V2 Section 14 scientific roadmap. The V3 Section 14 described its delivery requirements; the two sections have different meanings.

## 10. Verify with fresh local evidence

Record baseline failures before edits where practical. Reuse the existing tests and add focused integration tests only for actual wiring risks or regressions.

After preparing the necessary environment, run the appropriate commands from the real project:

    uv run python -m unittest discover -s tests -q
    uv run python -m pytest -q tests/test_snapshot.py
    uv run ruff format --check .
    uv run ruff check .

For changed Python/notebook files, follow the repository's Ruff formatting/check rules. Do not broadly rewrite unrelated code or notebooks to obscure pre-existing failures.

From frontend/:

    npm ci
    npm run typecheck
    npm test
    npm run build

Run the actual backend from the repository root:

    uv run uvicorn geomine_iocg_prospectivity.api:app --host 127.0.0.1 --port 8000

Run the UI in explicit API mode from frontend/ in another terminal:

    VITE_DATA_MODE=api npm run dev -- --host 127.0.0.1

Use the actual Vite URL and avoid occupying the same port with the separate static preview. After producing or preserving a verified snapshot-mode build, serve it from the repository root:

    python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist

Check the runtime behavior, not just exit codes:

- Full counts, all five scalar layers, overlays, cell explanations, and target semantics.
- Cloncurry lat=-20.70, lon=140.50 resolves to r-451_c175.
- Tennant Creek lat=-19.65, lon=134.19 resolves to r-422_c45.
- Both reference points retain their genuine zero-score explanation.
- A normal positive cell and a cell with a tiny positive component remain correctly formatted.
- Copy-to-search round trip, selected-cell explanation after context clearing, candidate navigation, modal focus, walkthrough restoration, and a compact/mobile layout.
- API unavailable, malformed input, outside-support coordinates, and missing-data errors remain understandable.
- Snapshot/assets work locally without network dependence.
- Protected hashes, canonical explanations, data/model identity, saved target fields, DVC status, and Git diff are checked after integration.

Use existing tests/test_snapshot.py for the complete grid and canonical explanation comparison. It also validates recorded input and code hashes. A mismatch against locally changed code is a provenance issue to investigate, not permission to edit the historical manifest or replace newer local code.

Capture representative actual before/after screenshots if browser tooling is available. State whether the baseline was an existing local UI or the supplied V3 preview. If browser testing is unavailable, mark it unverified and provide precise manual checks. Do not use inherited screenshots or old test totals as new evidence.

Do not rerun training, all notebooks, basemap downloads, or raw GIS processing merely to validate this UI merge. If tools/dependencies/data are unavailable, complete all independent work and report the precise blocked checks without pretending they passed.

## 11. Finish cleanup and documentation

After affected checks pass, perform only the confirmed reversible consolidations recorded in FILE_DECISIONS.csv. Leave unresolved candidates in place and list why.

Check Python imports, scripts, notebook references, Markdown links, image paths, manifests, frontend asset URLs, and startup paths affected by any move. Equal hashes alone do not prove a referenced path is removable.

The updated README must make these facts clear:

- Which directory is the single canonical application.
- The backend and frontend roles.
- Exact setup/run commands and working local URLs for API mode and snapshot preview.
- Where authoritative datasets live and how DVC is used.
- How the frontend is built, when export is necessary, and which outputs are generated.
- What the Analyst can currently do and what remains future work.
- Real test outcomes and any remaining limitations.

Keep historical reports intact. Write docs/integration-v3/INTEGRATION_REPORT.md with new environment, commands, results, screenshots, parity checks, configuration decisions, and blockers. Update current GOAL/WORK_LOG/DATA_LINEAGE sections with verified integration facts.

Retain a usable source tree, a verified local frontend build when tools permit, the original archives, and the external backup/quarantine restore manifest. No permanent deletion is needed to complete this integration.

## 12. Final handoff

Report concisely:

1. The actual repository and donor used.
2. What was imported, merged, reused, rebuilt, and quarantined.
3. Which apparent duplicates were intentionally retained and why.
4. The working commands/URLs for both runtime modes and evidence that API mode contacted the real backend.
5. Test/build/browser results labelled PASS, FAIL, BLOCKED, or NOT RUN.
6. Confirmation of unchanged scientific artifacts, or exact documented discrepancies.
7. Where the audit, decisions CSV, report, screenshots, and recovery manifest are.
8. Any remaining decisions or blockers.

Do not report success solely because the old prebuilt UI opens. Start with the local audit, then complete the authorized integration and verification.
