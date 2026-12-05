# Phase 3 validation

This report records checks executed for the current build, with clear separation between data validation, mocked API contract tests, actual browser checks and unverified integration.

## Current verified results

- Input Parquet hashes match the reviewed manifests.
- All 30,380 grid rows and all 30,380 canonical explanations compare exactly.
- 20 Python tests pass; 13 TypeScript/Vitest tests pass; TypeScript and production build pass.
- Ruff format/check passes for all 7 Python files under the original focused rule set.
- Actual browser rendered all 30,380 polygons using OpenLayers Canvas 2D.
- Five layers, both exact acceptance cells, a real positive-score target, coordinate validation and stale-result clearing were exercised.
- Layout was observed at 1440, 1024 and 390 px iframe viewports using the real production app; no whole-document horizontal overflow occurred. The mobile legend was moved below the map after visual review.
- External resources are prohibited by the app Content Security Policy. Final static-browser observations show no external resource requests.

## Clean package and static preview

A candidate delivery ZIP was extracted into a separate directory. Its own source, canonical modules, manifests and data were used for the checks; the original reviewed checkout was not on the import path. The final delivery retains the same tested application/runtime files and adds the completed reports, screenshots and provenance records.

| Check from the extracted package | Result |
|---|---|
| Fresh `npm ci --no-audit --no-fund` | Passed; 73 packages, 2.327 s |
| `npm run typecheck` | Passed; 0.672 s |
| `npm test` | 13 passed; command 2.518 s |
| `npm run build` | Passed; command 1.485 s |
| Python snapshot suite | 20 passed in 4.08 s |
| Production build parity | All 355 files and 73,732,225 bytes identical before/after rebuilding and to the delivered reference build |
| Exact README static-server command | Started successfully; index, both compiled assets, snapshot inputs, an explanation chunk and all four basemap layers returned HTTP 200 |

The exact server command was `python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist`, run from the extracted root. The grid served by that command contained all 30,380 cells. The temporary verification server was then stopped. Browser testing used the same byte-identical static production files through the managed loopback preview.

Evidence: [clean frontend results](clean_build_results.json), [clean data results](clean-data-results.json), [static-server results](static_server_results.json), and [browser results](browser_results.json). Build versions: Node 24.22.3, npm 11.19.1, React 19.3.1, Vite 8.4.1, TypeScript 7.0.2, Vitest 5.1.2, OpenLayers 10.11.0 and Proj4js 2.23.0. The snapshot build uses relative local asset paths; it needs no history-route rewrite server.

## Actual browser observations

Chrome 156 on Linux reported nine logical processors and 8 GB device memory. These are browser-reported environment values, not a dedicated laptop specification. Each table entry is one observed run through the available browser automation surface; cache and host conditions were not controlled as a formal benchmark.

| App viewport | Document client / scroll width | App mount to full map ready | Initial layer render | Grid features | External resources |
|---|---:|---:|---:|---:|---:|
| 1440 × 1000 | 1440 / 1440 px | 3.079 s | 596 ms | 30,380 | 0 |
| 1024 × 900 | 1024 / 1024 px | 2.871 s | 484 ms | 30,380 | 0 |
| 390 × 844 | 375 / 375 px | 4.000 s | 749 ms | 30,380 | 0 |

The 15 px difference on mobile is the browser's classic vertical scrollbar. The application document does not overflow horizontally; the five-layer control has intentional local horizontal scrolling. Screenshots show the actual production app, cropped to its iframe viewport without scaling or fabricated UI: [desktop](screenshots/desktop.jpg), [laptop](screenshots/laptop.jpg), [mobile](screenshots/mobile.jpg), and [mobile target list](screenshots/mobile-targets.jpg).

The browser exercised all five quantitative layers, deposit/positive-centroid toggles, coordinate and keyboard submission, both acceptance bookmarks, invalid/outside-support inputs, target selection, reset extent, pan/zoom, component detail, the model/data view and the guide. Layer changes preserved selection and extent. Direct polygon clicking selected `r-403_c68` with score zero and the actual Source/Deposition zero explanation. A drag changed the view centre from longitude 137.154517 to 135.338463 while latitude stayed −18.096320. Saved-target viewport filtering showed a legitimate 0-of-20 empty state with disabled CSV export; clearing the filter restored all 20 entries.

Initial static loads requested 11 local bundle/data/basemap resources. Selecting another spatial block fetched its local explanation chunk on demand. No external tile, glyph, font, geocoding or analytics URL was requested. The final `/dist` application produced no captured application warnings or errors. Earlier development-server hot-reload errors, the initial MapLibre incompatibility, and browser-extension metadata messages were reviewed separately; they are not claimed to be production application errors.

An API-mode build served without a backend visibly displayed **Local API is unavailable**, retained the API indicator and offered retry. It did not silently change to snapshot mode. This proves the unavailable-service UI only; it does not establish a working live API connection. [API-unavailable screenshot](screenshots/api-offline.jpg).

## Exact acceptance results

| Location / action | Verified result |
|---|---|
| Tennant Creek query lat −19.65, lon 134.19 | `r-422_c45`; score 0.0; components 1.000/0.738/0.327/0.000; explicit zero deposition explanation |
| Cloncurry query lat −20.70, lon 140.50 | `r-451_c175`; score 0.0; components 1.000/0.336/1.000/0.000; explicit zero deposition explanation |
| First saved target | `r-332_c101`; stored 84.97128837263645, displayed 85.0/100; component values 1.000/0.561/1.000/0.929 |
| Outside-support coordinate (0, 0) | Clear outside-support error; no previous cell ID or score remains displayed |
| Invalid latitude −91 | Input error before a lookup; dialog remains open |
| Source layer after target selection | Cell remains selected; centre 136.697965, −15.515470 and zoom 8.0000 remained unchanged |

## Numerical and geometry checks

The exporter validates scores with the existing canonical functions; the browser uses stored scores. All saved target IDs, locations, scores and percentiles match the current serving artifact. Distances retain their source provenance and were not independently recomputed.

The grid originates at (0, 0) in EPSG:3577 with 5000 m cells. Tests cover unique IDs, centres, corners, shared vertices, ring order and negative-row floor semantics. PyProj is the reference. The maximum straight-Mercator-edge midpoint approximation error is 0.238643 m across 61,122 unique edges, below the documented 1 m display tolerance. Coordinate-conversion tolerance is 0.01 m.

The four bundled canonical Python files remain byte-identical to the reviewed archive. A separate clean package copy regenerated all 344 snapshot output files and the complete manifest identically with the same explicit timestamp. Export measurement: 4.554 s whole process and 411,348 KiB peak RSS in this container, not a laptop guarantee.

## Renderer decision

The original MapLibre 6 implementation was tried in the actual browser. It threw `GPUInitializationError` because WebGL2 was disabled (`GL_VENDOR=Disabled`, `GL_RENDERER=Disabled`). The supplied brief permits OpenLayers when actual compatibility testing establishes a need. The final app uses one OpenLayers 10.11.0 Canvas 2D renderer and removes MapLibre from runtime dependencies. It preserves the complete projected geometry and all scientific values. Its positive colour ramp uses 256 style buckets; zero and missing values are separate states. Numeric values are never rounded or rescaled for scoring.

## Honest verification limits

- The original archive’s historical 43-test claim was not rerun and is not included in the current 33-test total.
- API adapter tests use mocked transport. No live API startup or dynamic target filtering was verified because `data/processed/phase-b3/phase_b3_deposit_distances.parquet` was not supplied. The app does not invent or relax that contract.
- Thin/fractional coverage is not assessed. The UI displays unknown rather than confidence.
- Docker was not built or tested. Existing original Docker configuration was not edited.
- No remote Git branch, repository integration, push, merge or deployment was performed.
- Reduced-motion CSS and animation preference branches were source-reviewed; the browser control surface did not offer preference emulation. Actual touch-device performance and the owner’s laptop remain unmeasured.

## Commands

From `frontend`:

```bash
npm ci --no-audit --no-fund
npm run typecheck
npm test
npm run build
```

From the package root, after creating the pinned exporter environment as documented in README:

```bash
.venv-export/bin/python -m pytest -q tests/test_snapshot.py
uv run --no-project --python .venv-export/bin/python ruff format --check .
uv run --no-project --python .venv-export/bin/python ruff check .
```

The execution environment kept the pinned interpreter outside the clean copy while all imported project modules resolved inside it. The commands above use the documented package-local interpreter path for reproduction. No raw GIS pipeline or notebook was rerun. Abort/request-identity protection and timeout/cancellation are covered by focused transport tests and source review; this report does not claim a separately instrumented browser race-stress benchmark.
