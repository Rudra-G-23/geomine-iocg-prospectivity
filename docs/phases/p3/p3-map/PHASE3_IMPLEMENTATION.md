# Phase 3 implementation and maintainer guide

## Scope and provenance

GeoMine Explorer is a local frontend for the existing **E2 expanded geological baseline**, version `phase-b3-v1`. It displays the supplied serving artifact and canonical explanations. It does not retrain a model, change criteria, alter scores or implement the later grounded analyst.

This package was created in CHAT_BUILD mode from the supplied source archive and two actual Parquet files. The source archive comment identifies `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58`. It contained no `.git` directory, so this is archive provenance rather than a claim about a current remote branch. No branch, commit, push or deployment was performed for this build.

The active Phase 3 specification supersedes the historical Phase 2-only scope for this requested map work. The original project objectives and scientific rules remain in force. See the preserved prompt and context records for the authorization history.

## Architecture

One React interface uses a typed `DataAdapter`. The selected adapter supplies metadata, grid values, deposit overlays, containing-cell lookup, explanations and targets.

| Mode | Data path | What it enables |
| --- | --- | --- |
| Snapshot | Included Parquets and reviewed artifacts → Python exporter → local JSON → React | Complete local exploration without a Python API running |
| Local API | React → Vite `/api` proxy → existing FastAPI service | Live calls and established dynamic target filtering when the service has all validated inputs |

The Python HTTP server used for the prebuilt preview is only a static-file server. It has no `/api` proxy and does not calculate predictions. The API frontend must run through the documented Vite development proxy unless another explicit local proxy is implemented.

### Map renderer decision

The original brief selected MapLibre with a tested-compatibility exception. The first actual browser run raised MapLibre's `GPUInitializationError`; the test browser had WebGL2 disabled. That observed failure justified the brief's OpenLayers fallback.

The delivered renderer uses **one OpenLayers Canvas implementation**, while retaining React, TypeScript, Vite, Proj4js, the shared adapters and the same scientific data. It does not keep two active map engines or silently replace missing geological data. Ordinary Canvas rendering avoids requiring WebGL2 for the map. The final browser checks and performance observations are recorded in [PHASE3_VALIDATION.md](PHASE3_VALIDATION.md); this design choice alone is not a performance guarantee for the owner's laptop.

OpenLayers 10.11.0 uses `ol/layer/Vector` with one grid `VectorSource`. The complete 30,380 polygons are transformed once from the adapters' WGS84 geometry into the renderer's EPSG:3857 display space. Switching layers selects stored scalar arrays and cached styles on that same source. The style cache has 256 positive-colour buckets plus separate exact-zero and missing states; colour discretization does not change numerical scores. The selected-cell layer references only the selected geometry. Town labels use local Canvas `Text` styles and system fonts, with no glyph download.

The map sources, fonts and context labels are local. There is no external tile service, commercial geocoder, glyph endpoint, account system, analytics call or paid provider. The local Natural Earth context is generalized and must not be interpreted as survey or detailed geological mapping.

## Data contract and export

`scripts/export_phase3_snapshot.py` imports the original canonical explanation and serving-validation functions without starting the FastAPI app. The packaged canonical modules are byte-identical to the reviewed archive. Their import dependencies are explicitly pinned in `requirements-export.txt`; raw rasters are never opened by this exporter.

The exporter checks input hashes, model family/version, schema, row counts, unique IDs, grid-index consistency, geographic and projected coordinates, finite normalized values, missing/availability flags, component maxima, stored E2 reconstruction and average-rank percentiles. It rejects contradictions rather than repairing the scientific data silently.

The 20 saved targets are checked against the reviewed CSV checksum and matched to the serving grid by identifier, location, score and percentile. Their original ranks and measured distances are retained. Concise geological reasons are created from the current canonical explanation, rather than the CSV's older favorable-only driver text.

| Generated item | Purpose |
| --- | --- |
| `frontend/public/snapshot/metadata.json` | Model/config/version, counts, imported metrics, capabilities and limitations |
| `frontend/public/snapshot/grid.json` | Compact rows with identity, coordinates, all five stored scalar layers, labels and explanation-chunk index |
| `frontend/public/snapshot/deposits.geojson` | Actual selected IOCG workbook records |
| `frontend/public/snapshot/positive-cells.geojson` | Positive serving-cell centroid export, distinct from deposit records |
| `frontend/public/snapshot/targets.json` | Verified saved targets with original ranks and current geological reasons |
| `frontend/public/snapshot/explanations/` | Exact canonical explanations in 50 km spatial-block chunks |
| `frontend/public/snapshot/geometry-fixtures.json` | PyProj centre/corner and coordinate-lookup references for browser tests |
| `frontend/public/snapshot/manifest.json` | Input/code hashes, output hashes, dependencies, CRS, origin, counts and geometry checks |
| `data/processed/phase-3/snapshot_manifest.json` | Project-side copy of snapshot provenance |
| `data/processed/phase-3/validation_results.json` | Actual exporter and data-test evidence |

The current `grid.json` is 3,891,868 bytes. Explanations are split into 338 chunks, each at most 234,289 bytes. The browser fetches an explanation chunk only when a cell is selected and retains at most eight chunks in its cache. The 72,861,535-byte full snapshot payload is an uncompressed export size, not the initial browser transfer. The complete set is intentionally included for local use; it is not all placed in React state.

The saved preview build includes a copy of `public/` inside `frontend/dist`. Regenerating the snapshot requires rebuilding the frontend to synchronize that copy. The final package verification checks that the source data and built preview correspond.

## Geometry and location lookup

The analysis grid uses EPSG:3577 with origin `(0, 0)` and 5,000 metre resolution. A cell's row and column define its projected square:

```text
x0 = origin_x + grid_col × 5000
y0 = origin_y + grid_row × 5000
corners = (x0,y0), (x0+5000,y0), (x0+5000,y0+5000), (x0,y0+5000)
```

`frontend/src/data/projection.ts` transforms the shared corners with the verified Proj4js definition. Adjacent cells reuse the same transformed vertex objects. The coordinate fixture tests compare browser results with independent PyProj output. The exporter checks the straight browser edge approximation against the projected geometry; its recorded maximum midpoint deviation is about 0.239 metres, within the documented 1 metre display tolerance. This is a rendering tolerance, not a statement of source data accuracy.

Lookup uses `floor` for both projected axes. Truncation would misassign negative grid rows. Coordinate search returns the containing cell or an out-of-support error; it does not choose the nearest cell. Selecting a displayed polygon uses its verified centroid to avoid ambiguity at floating-point boundaries. API mode checks the returned identifier against that polygon.

The adapters share one regional geometry collection across the five scalar layers. Snapshot initial requests are coalesced to avoid duplicate raw-grid loads and geometry construction. API mode retrieves complete `/layers/{layer}/grid` responses, checks their count and alignment, and caches the scalar arrays. The point route's 5,000/10,000 limits do not truncate the map.

The renderer changes scalar styling while preserving the view and selected cell. Actual deposit points and positive cell centres use separate overlay sources. The broader approved raster support remains the map footprint; no historical TISA-polygon clipping is introduced.

## UI behavior

The Explore view contains the map, five-layer selector, overlay toggles, coordinate dialog, cell inspector and targets. Model and data contains the equation, observed distribution, distinct counts, development metrics and provenance. How to read this map provides the short workflow, a linked walkthrough and expandable explanations of GIS and model terms.

`CellDetails.tsx` renders stored score/components, winning criteria, favorable evidence, limiting evidence, missing values, coverage and the separate GA reference. A zero-score cell receives explicit zero-veto language and a `Zero-score tie` label. Criterion availability is a count of valid aggregates, not fractional raster coverage or confidence. Null thin coverage displays as `Not assessed`.

`App.tsx` cancels obsolete selection requests and uses a request identity so a slower result cannot replace a later selection. A new or failed lookup clears prior details. The selected cell ID, explanation ID, model versions and score values must agree before details are displayed. HTTP status, malformed input, timeout, offline service and empty results are handled separately. API failure does not silently activate the snapshot.

Snapshot mode preserves the 20 saved targets at 10 km exclusion and 20 km spacing. Filter settings are disabled with an explanation of the missing full distance artifact. View filtering applies only to the saved list and preserves its rank numbers. API mode sends its parameters to the existing service and accepts fewer or zero targets without relaxing the filters.

Controls use semantic buttons, labelled fields, native disclosure sections and visible keyboard focus. Coordinate lookup and target selection provide alternatives to precise map clicking. Layouts adapt from a wide map with side inspector to a stacked narrow-screen view. Reduced-motion preferences are respected. The actual keyboard, narrow-screen and rendering checks belong in the validation report.

## Where to make changes

| Desired change | Primary file or folder | Constraints to preserve |
| --- | --- | --- |
| Layout, colours, spacing and responsive styles | `frontend/src/styles/app.css` | Readable contrast, focus visibility, narrow-screen usability |
| App navigation, loading/selection state, search or target controls | `frontend/src/App.tsx` | Request cancellation, explicit mode, saved versus dynamic semantics |
| Selected-cell explanation layout | `frontend/src/components/CellDetails.tsx` | Canonical evidence, missing/zero distinction, unknown coverage |
| Model guide, metrics or learning content | `frontend/src/components/ModelGuide.tsx` | Actual imported values; development evaluation caveat |
| Icons and logo | `frontend/src/components/Icon.tsx` | Accessible names belong on the controls, decorative SVGs stay hidden |
| Map layers, controls, hover, fit extent or renderer behavior | `frontend/src/map/MapView.tsx`, `map.css` | One geometry source, true cell squares, actual deposit locations |
| Projection or containing-cell behavior | `frontend/src/data/projection.ts` | Must continue matching PyProj and negative-index tests |
| Adapter interfaces | `frontend/src/data/types.ts` | Keep one interface for snapshot and API |
| Snapshot file reading and caching | `frontend/src/data/snapshot.ts` | On-demand chunks, bounded cache, validated version and counts |
| API route usage and response checks | `frontend/src/data/api.ts` | Existing routes/parameters only; no silent snapshot fallback |
| HTTP errors, cancellation or timeout | `frontend/src/data/http.ts` | Distinguish invalid input, outside support, timeout and service errors |
| Development API forwarding or relative build paths | `frontend/vite.config.ts` | Loopback service, explicit proxy, relative static assets |
| Export schema/provenance | `scripts/export_phase3_snapshot.py` | Reuse original science; update tests and rebuild snapshot and frontend |
| Regional context map | `scripts/build_phase3_basemap.py`, `frontend/public/basemap/` | Official source geometry, pinned hashes and attribution |

For a new serving model version, update the scientific contract intentionally in the original project and regenerate its artifacts. Do not simply remove the frontend's version check or replace a checksum to accept an inconsistent file.

## Lineage summary

| Output | Inputs and producer | Evidence status |
| --- | --- | --- |
| Snapshot cell/grid/explanation export | Supplied B3 Parquet, reviewed B3 config and manifest; canonical validators and `explain_cell` through the new exporter | VERIFIED_LOCAL: input hashes, values and canonical explanation parity checked |
| IOCG overlay | Supplied Phase 1B audit and manifest; original `load_known_deposits` inclusion rule | VERIFIED_LOCAL: 28 selected records; original datum caveat retained |
| Saved targets | Reviewed B3 target CSV and manifest, matched serving cells and current explanations | VERIFIED_LOCAL for saved membership/values; source-producer provenance for full-workbook distances |
| Validation tables | Reviewed `docs/phases/p1/phase-b3/results/metrics.csv` | VERIFIED_LOCAL import; inspected development evidence |
| Local basemap | Pinned Natural Earth land/admin-1/town sources through `build_phase3_basemap.py` | VERIFIED_SOURCE_AND_LOCAL: hashes, bounded geometry and town selection checked |
| Prebuilt preview | Current frontend source, lockfile and generated `public/` assets through Vite | See final build and clean-extraction evidence in `PHASE3_VALIDATION.md` |

Generated data belongs under the project's existing DVC/ignore policy when integrated. Including it in the downloadable ZIP makes the local preview self-contained; it does not imply it should be committed to Git. No DVC remote or pipeline stage is claimed to have been configured by this delivery.

## Verification boundary and next step

The data and geometry tests exercise the real inputs and canonical output parity. API adapter tests use mocked transport because the supplied inputs omit `data/processed/phase-b3/phase_b3_deposit_distances.parquet`. The original service must receive that complete matching artifact before a real end-to-end API integration can be claimed. Do not substitute distance to the visible IOCG subset.

The canonical distance manifest and regeneration instructions are preserved in [INTEGRATION.md](INTEGRATION.md). Docker status and actual browser results are reported separately in [PHASE3_VALIDATION.md](PHASE3_VALIDATION.md). Neither this frontend nor its unit tests complete the later `/ask` analyst or final take-home submission.

The next concrete project step is to integrate the frontend/exporter into the current corrected repository, retrieve the matching distance Parquet, run the real local API and verify its map interactions. The tool-grounded analyst follows that checkpoint.
