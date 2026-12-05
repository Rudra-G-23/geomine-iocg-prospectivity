# GeoMine Phase 3 — local map website build prompt

**Prepared:** 4 December 2026  
**Owner:** Rudra Prasad Bhuyan  
**Repository:** https://github.com/Rudra-G-23/geomine-iocg-prospectivity  
**Reviewed base branch:** `feat/phase-2-api`  
**Reviewed source:** `geomine-pharse2-fix-review.zip`, archive commit marker `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58`  
**Planned implementation branch:** `feat/phase-3-map`  
**Status of this document:** implementation specification; the website has not yet been built or tested under this prompt.

## How Rudra should use this file

Keep this entire file with the project. It is both a build instruction and a portable record of the decisions. It must work without the coding agent reading the earlier conversation.

For a ChatGPT build, provide this file, the two actual Parquet files listed in Section 3, and access to the reviewed Phase 2 source ZIP. If those sources are already accessible in the current chat, reuse them. In a fresh chat, attach the source ZIP again if it cannot be retrieved. Then use the activation message at the end of this document.

For VS Code integration, place this file under `.agents/prompts/p3/`, supply the subsequently generated website ZIP/source directory, and use the separate integration activation message at the end. A request to prepare this prompt alone does not authorize starting the build before the data arrives. Once Rudra asks to execute it with the inputs available, complete the implementation and checks without asking him to approve routine design decisions.

---

## 1. Your role, task and end result

Act as a frontend engineer with geospatial experience, working with a careful data engineer and reviewer where parallel agents are available.

Build **GeoMine Explorer**, a polished local website for exploring the project's existing iron oxide copper-gold (IOCG) prospectivity results in the Tennant Creek–Mount Isa region of northern Australia. Make it useful to a geologist and understandable to an ML engineer who is new to GIS.

The application must answer:

1. Where are the modelled cells, and how do their prospectivity scores differ?
2. What do source, energy, pathway and deposition mean for a selected cell?
3. Which evidence supports its score, and which evidence limits it?
4. Where are the known IOCG deposits relative to the model grid?
5. Which saved or dynamically filtered targets should the user inspect next?
6. What does the model's validation establish, and what remains uncertain?

Deliver a complete, runnable local website ZIP with editable source, real exported data, setup instructions, validation results and a repository integration guide. Include a prebuilt snapshot preview when the build environment permits. The user should be able to open the app locally, explore it, and understand what it shows without configuring cloud services.

**Scope:** Phase 3 map and its supporting documentation, export adapter and local integration. Preserve the existing models and scoring rules. The tool-grounded LLM analyst is a later phase. There is no hosting or deployment task in this request.

### Owner's practical constraints

- WSL/Linux laptop, approximately 8 GB RAM, CPU-based data processing and limited disk.
- Existing Python project uses `uv`; prefer Polars for tabular work and PyProj for coordinate conversion.
- No paid map provider, API key, account system, external analytics or required cloud service.
- Local dependency installation may require internet. Normal snapshot use after installation must work without external requests.
- Prefer a small, understandable implementation that fits the existing repository.
- Preserve raw data, models, scientific decisions, user changes and current tests.

## 2. Ground truth and first inspection

Read the following, discovering their actual paths rather than assuming the owner's machine layout:

1. `AGENTS.md` and any narrower instructions applicable to files you will change.
2. `.agents/context/GOAL.md` and recent `.agents/context/WORK_LOG.md` entries.
3. This active prompt and the assignment brief if it is available locally.
4. `docs/phases/p2/PHASE3_HANDOFF.md`, `API_CONTRACT.md`, `EXPLANATION_ENGINE.md` and `PHASE2_REPORT.md`.
5. `src/geomine_iocg_prospectivity/api.py`, `explanation.py` and `serving_contract.py`.
6. `docs/phases/p1/phase-b3/feature_config_v1.json`, `results/manifest.json`, `results/metrics.csv` and `results/greenfield_targets.csv`.
7. Existing frontend files, package manifests, lockfiles, scripts, tests and processed-data lineage.

The reviewed `AGENTS.md` still describes Phase 2 authorization. When Rudra invokes this implementation prompt, that explicit user instruction advances the authorized work to Phase 3. Record that change in the living context; do not erase the old history or reinterpret unrelated permissions.

Inspect Git status and branch ancestry before editing a repository. In a source archive without `.git`, report the archive's commit marker as provenance; do not pretend it is a live checkout. The public branch could not be fetched during preparation of this prompt, so `ebf2b1b...` identifies the reviewed snapshot, not a claim about the latest remote head. If a later checkout is available, inspect its differences and adapt the integration to the actual code.

Current user instructions and the assignment requirements take precedence over an older phase restriction. Actual files and executable contracts take precedence over remembered summaries. Report material disagreements instead of inventing a resolution.

## 3. Inputs and capability boundaries

### Required for the first real-data website

| File | Role |
|---|---|
| `data/processed/phase-b3/phase_b3_cells.parquet` | Current serving cells, grid identifiers, locations, eight criteria, selected E2 scores, components, ranks and related flags. Inspect the actual schema. |
| `data/processed/phase-1b/phase1b_deposit_audit.parquet` | IOCG workbook records and their locations for the deposit overlay. Inspect the audit's inclusion fields and use the existing loader's selection rule. |
| Reviewed Phase 2 source ZIP or equivalent checkout | Canonical explanation logic, contracts, feature configuration, manifests, validation metrics and saved targets. |

These must be actual Parquet bytes. A `.parquet.dvc` file is a pointer and cannot supply table rows. Check schema, row counts, uniqueness, finite values, model version and provenance before using an upload. Record SHA-256 hashes. Reuse the existing validators where possible.

The reviewed B3 manifest records `phase_b3_cells.parquet` as 1,169,014 bytes with SHA-256 `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a`. This is a version check for that snapshot, not permission to discard a newer valid dataset. If uploads differ, identify the matching manifest/version and reconcile them before combining results.

### Additional inputs for dynamic distance filtering

- `data/processed/phase-b3/phase_b3_deposit_distances.parquet`.
- Its accompanying `data/processed/phase-b3/phase2_distance_manifest.json`.
- Alternatively, the matching original workbook can regenerate the small distance table with the existing producer. It does not require reading the raw raster stack.

The reviewed distance rule uses all **1,069 coordinate-valid workbook deposits**, across commodities. The approximately 28 IOCG overlay records are a different subset. Computing distance only to the visible IOCG markers would change the scientific rule and is prohibited.

For the full existing API, retain its required B3 config/manifest/metrics, Phase 1B deposit audit manifest and distance manifest. Two uploaded Parquets alone do not satisfy every FastAPI startup dependency. Diagnose missing paths specifically; do not disable startup validation to force the service to launch.

### Saved targets when the distance table is unavailable

The reviewed ZIP already includes `docs/phases/p1/phase-b3/results/greenfield_targets.csv`. It has 20 saved targets and its SHA-256 matches the B3 manifest:

`72af0c528206383effb6a70da5b29ea6445af92f5d185fb234920d4d04068fb4`.

It contains `rank`, `cell_id`, `longitude`, `latitude`, `selected_score`, `selected_percentile`, `nearest_coordinate_valid_workbook_deposit_m` and `drivers`.

After matching each target's ID, location, score and percentile against the uploaded serving cells, use this list in snapshot mode. Label it **Saved targets — 10 km exclusion, 20 km spacing** and show the actual number loaded. Preserve its saved ranks. Selecting a target must pan to its real cell and open the current explanation.

Without a complete matching distance table, disable changing the exclusion distance, target spacing or regional reranking. Filtering the saved list to the current view is permissible only if labelled as filtering saved targets. It is not a search over every model cell.

Saved deposit distances inherit the verified producer's provenance; do not claim to have independently recomputed distances to all workbook deposits from the two uploads. The CSV's old `drivers` text only describes strong components: use the reviewed `explain_cell` implementation for current favorable and limiting evidence. Saved-target tie ordering differs from the newer API's `cell_id` tie ordering; do not promise identical target membership under tied scores.

If a required input is unavailable, complete the independent work and identify the exact missing file. Do not fabricate data, silently use an earlier Phase 1A table, or request the entire 5 GB raw dataset to draw this map.

## 4. Scientific context that the website must preserve

The task is to rank areas by evidence relevant to IOCG mineral systems. The selected serving product is **E2, the expanded geological baseline**, version `phase-b3-v1`. It is not the exploratory logistic or bagged-logistic model.

| Component shown in the UI | Existing criterion columns | Plain-language question |
|---|---|---|
| Source | `source_s6`, `source_s2` | Is there evidence consistent with a source of the mineral system? |
| Energy | `driver_d3`, `driver_d1a` | Is there evidence consistent with the energy or driving processes? |
| Pathway | `pathway_p3`, `pathway_p4` | Is there evidence consistent with routes through which mineralising fluids could move? |
| Deposition | `trap_t1b1`, `trap_t1c4` | Is there evidence consistent with conditions where minerals could accumulate? |

These are geological proxy criteria, not direct proof of the processes or ore. Preserve the detailed criterion names and explanations from the repository.

The selected formula is:

```text
component = maximum of its available two criterion values / 1000
E2 score = 100 × (source × energy × pathway × deposition)^(1/4)
```

Components are on a 0–1 scale. The displayed E2 score is on a 0–100 scale. Criterion values use their documented normalized units. The website must display stored, validated scores; it must not invent another normalization or retrain a model. Reconstructing the formula for validation is appropriate. Replacing the selected score with a different browser-side calculation is not.

Rules for scientific wording:

- A score is relative geological evidence, not a probability of discovering an orebody, a reserve estimate, grade, tonnage or drilling recommendation.
- A zero component makes the multiplicative E2 score zero. Show the limiting component even if other components are strong.
- A valid zero is not missing data and does not establish that minerals are absent.
- `thin_coverage: null` means **not assessed / unknown**. It does not mean adequate coverage.
- Boolean criterion availability is not a percentage of the cell covered and is not a confidence score.
- If one criterion is missing and the other supplies the component, preserve that missing flag. If no valid component is available, do not silently replace it with zero.
- Known IOCG cells are positives. Other cells are unlabelled, not confirmed negative deposits.
- GA final/component prospectivity outputs remain comparison-only. Do not add them as predictors or labels.
- Deposit distances are post-score target filters. They must not alter E2 scores.
- The broader input-raster footprint was explicitly approved by Abhirup. Do not revert to clipping the map to the TISA polygon or reopen the already resolved permission discussion.
- The workbook datum remains a disclosed GDA94 assumption. Retain the documented coordinate transformation and sensitivity caveat; do not silently relabel it as independently confirmed WGS84.
- Model selection used inspected validation results. Present performance as development evidence, not an untouched final test.

### Reference counts — verify from current artifacts

| Reference value | Meaning |
|---:|---|
| 30,380 | Serving grid cells |
| 28,040 | E2 zero-score cells |
| 28 | Actual IOCG audit records shown by the existing deposit route |
| 27 | Covered IOCG records contributing to the serving grid |
| 25 | Unique positive serving cells |
| 1,069 | Coordinate-valid workbook records used for target exclusion distance |

The 28 audit records occupy 26 audited cell IDs, one of which is outside the model's valid-cell support. This explains why record and serving-positive counts differ. The zero-score cells share an average-rank percentile of approximately 46.15; that number is not evidence of moderate prospectivity. Calculate displayed counts and distributions from actual data; these reference values are checks, not hardcoded UI content.

## 5. Architecture: one frontend, two explicit data adapters

Build the same interface against a small typed adapter. Do not create separate snapshot and API applications.

| Mode | Data flow | Purpose |
|---|---|---|
| Snapshot | Reviewed Python exporter → real local JSON/GeoJSON files → frontend | Runnable downloadable demonstration and learning tool without a Python service at viewing time. |
| API | Frontend → localhost proxy → existing FastAPI routes | Repository integration and live filtering through the established contract. |

The adapter should cover metadata, grid layers, deposits, cell lookup, explanation and targets. Include explicit capabilities such as `targetMode: saved | dynamic | unavailable`, `hasDepositSubtypes`, `hasGaGrid`, and `hasMeasuredThinCoverage`. Derive capabilities from verified inputs, not whether a UI widget was drawn.

Show a quiet but clear **Snapshot** or **Local API** indicator and model/data version. Snapshot generation time is a snapshot timestamp, not a live update feed. An API error must remain visible; never silently switch to a snapshot while claiming the API is connected.

### Snapshot exporter

Add a small script, for example `scripts/export_phase3_snapshot.py`, that:

1. Reads the two uploaded Parquets with Polars and validates the current serving artifact.
2. Reuses the canonical component and explanation functions without importing an API module that unnecessarily triggers full service startup.
3. Writes compact cell/grid values, geographic geometry as appropriate, actual deposit points, metadata and a checksum manifest.
4. Exports cell explanation data in bounded chunks, such as by spatial block, and loads details on selection. Avoid repeating every long explanation in the initial JavaScript bundle or storing the whole dataset repeatedly in React state.
5. Imports verified metrics and saved targets from their reviewed files. Uses the actual distance table only when present and matching.
6. Records input hashes, source revision, model/config version, counts, CRS, origin, resolution, export command, dependencies and capability limitations.
7. Rejects inconsistent scores, duplicate IDs, unsupported versions and malformed data rather than silently repairing the science.

Use a documented new output directory such as `data/processed/phase-3/` and a generated frontend snapshot directory. Reuse project conventions if an equivalent already exists. Keep derived data handling consistent with DVC and `.gitignore`. Include the small real-data export in the downloadable ZIP, but do not commit generated datasets to Git by default or duplicate raw data.

Make exporter dependencies explicit. If the ZIP claims standalone snapshot regeneration, include the canonical Python modules/configuration it imports and reproducible dependencies, and test regeneration from a clean extraction. Otherwise label the exporter as requiring the matching GeoMine checkout and document the exact repository command and output destination. A lone script that imports absent project modules is not a standalone exporter. The already-built snapshot must remain independently viewable either way; repository integration should reuse its canonical modules rather than maintain a divergent copy.

## 6. Current API contract

Inspect the actual Pydantic models and generated OpenAPI; this table reflects the reviewed Phase 2 snapshot.

| Route | Contract the UI must respect |
|---|---|
| `GET /health` | Service/dataset status, loaded cell count, selected model version and API version. |
| `GET /meta` | Grid/model/feature definitions, equation, validation metrics and limitations. |
| `GET /layers/{layer}/grid` | Full compact grid. `layer` is exactly `score`, `source`, `energy`, `pathway` or `deposition`. Returns triples `[grid_row, grid_col, value]`, CRS, origin, resolution, count and version. Optional `bbox`; no `limit`. |
| `GET /layers/{layer}` | Bounded GeoJSON **points**, not polygons. Default `limit=5000`, maximum 10000. Too many matches produce 422. Do not use this route as the complete regional grid. |
| `GET /layers/known-deposits` | Actual IOCG workbook points. Current properties: `cell_id`, `deposit_name`, `record_type`. |
| `GET /layers/known-positive-cells` | Centroids of positive serving cells. This is a distinct optional overlay. |
| `GET /cell?lat=...&lon=...` | Containing cell ID, E2 score, percentile, four components and model version. |
| `GET /explain?lat=...&lon=...` | Criteria, winning criteria, favorable and limiting evidence, zero-score explanation, coverage, missing fields, GA comparison and limitations. |
| `GET /targets` | Plain array. `n` is 1–500, `min_km_from_known >= 0`, `spacing_km > 0`, optional `bbox`. Defaults: 20 targets, 10 km exclusion, 20 km target spacing. Empty/short results are valid. |

All query coordinates are WGS84 degrees; GeoJSON coordinate order is `[longitude, latitude]`. Bboxes are `west,south,east,north`, and filtering selects cell centroids rather than testing every polygon for intersection.

Handle 404 outside the modelled area, 422 invalid input, service errors, timeouts and empty collections separately. Clear stale selection details on a failed or out-of-area request. Use cancellation or request identity so rapid selections cannot display another cell's explanation.

The current deposit route does not expose subtype. Omit subtype filtering unless you add a small, justified, tested contract extension. A GA comparison score is available in a cell explanation, but a GA grid endpoint does not exist. Do not invent `/layers/ga/grid`. `POST /ask` is also absent: no chatbot control or analyst request belongs in this build.

## 7. Chosen technical stack and research basis

Use **React + TypeScript + Vite + MapLibre GL JS** unless the current repository already has a suitable implemented frontend or actual testing establishes a concrete incompatibility. Use MapLibre's native API inside a well-contained React component. Add Proj4js only where browser-side projection is needed. Use CSS variables with ordinary CSS or CSS Modules for the design.

This is an engineering choice for a modest local geospatial application, not an unmeasured claim about frame rate or laptop memory. MapLibre provides browser vector-map rendering and data-driven styling [S1]. Vite provides the local development and build workflow [S2]. Proj4js provides coordinate transformation in JavaScript [S3].

If there is no frontend, the official scaffold is:

```bash
npm create vite@latest frontend -- --template react-ts
```

Run it only after verifying the destination is safe and does not contain useful existing work. This is an agent setup command; the final user should run the finished app, not scaffold it again.

Resolve supported stable dependencies at implementation time and keep the exact lockfile. Record one compatible Node version in an engine constraint and version file. The Vite guide checked while preparing this document lists Node 20.19+ or 22.12+ as its minimum families, with possible higher template requirements [S2]; use a currently supported compatible Node release and verify the installed package's actual requirement. Do not pin a version solely from a cached search snippet.

Check the installed MapLibre version's ESM import and worker setup. Use its official Vite example if needed; older snippets may not match its current module format. Bundle JavaScript, CSS, workers, fonts/glyphs and map assets locally. Do not leave demo-tile URLs or CDN imports in a supposedly offline app.

OpenLayers is a reasonable fallback if actual rendering/projection testing requires it. Leaflet is also viable with a carefully tested renderer, but a large DOM/React element per cell is inappropriate. Do not combine several map engines or add deck.gl, a database, a tile server or an SSR framework without a demonstrated need.

## 8. Correct map geometry and efficient rendering

The analysis grid is **EPSG:3577**, origin `(0, 0)`, resolution **5,000 metres** in the reviewed version. Read these from metadata and validate them.

For a row `r`, column `c`, origin `(ox, oy)` and resolution `d`:

```text
x0 = ox + c × d
y0 = oy + r × d
square corners = (x0,y0), (x0+d,y0), (x0+d,y0+d), (x0,y0+d), (x0,y0)
centroid = (x0+d/2, y0+d/2)
```

Construct real squares in projected metres, then transform corners to WGS84 for the browser. Reuse transformed shared vertices to prevent rounding seams. Verify ring order, containment and edge accuracy; densify if the display approximation requires it. Do not simplify the model cell grid into a different geometry.

Use the project’s PyProj transformation as the reference. Snapshot geometry can be prepared in Python. API-mode geometry can be constructed once with Proj4js from a verified projection definition and checked against Python fixtures. Do not invent an EPSG definition or rely on experimental custom-CRS renderer features. Standard browser Mercator display does not change the underlying analysis grid.

Important details:

- Negative grid rows require `floor`, not truncation toward zero.
- An arbitrary fixed-width degree box or screen-pixel square is not a 5 km model cell.
- Grid cells define the modelled support. They are not a guarantee that every underlying raster pixel within every square is valid.
- Fit the view to actual modelled cells and relevant deposit markers. Do not crop to the historical TISA polygon.
- Use one shared grid geometry source; switch scalar styling for the five score/component views. Keep only the selected quantitative layer visible by default.
- Add a separate small deposit point source and a selected-cell highlight. Distinguish point markers from cell centroids.
- Cache geometry and loaded numeric layers. Avoid reprojecting the whole grid on hover, duplicating five polygon collections, or rerendering thousands of React components.
- Load details on selection, and load later scalar layers as needed. Do not silently downsample or omit cells in the delivered website.
- Keep geometry properties compact and data separate from source code, following MapLibre's large-data guidance [S4]. Escalate to workers or tiling only for a measured remaining problem.

In API mode, a map click must agree with the service's containing-cell lookup. When opening a selected polygon by ID, querying its verified centroid avoids boundary ambiguity; verify that the returned ID matches the selection. Coordinate search must use the supplied coordinate and the authoritative containing-cell rule, not a nearest-neighbour substitute.

## 9. Basemap and local operation

Provide a simple real regional basemap: land/coastline, appropriate state/territory boundaries and a few sourced town labels. Use a bounded regional subset from Natural Earth or another documented suitable source. Natural Earth publishes public-domain map data [S5]. Record the downloaded layer, revision or date, transformations and attribution. Do not download an entire large cartographic repository when a few source layers suffice.

Bundle the necessary geography locally. Use verified coordinates for town labels; never hand-draw geographic outlines. The basemap is context and is not a geological predictor. It may be visibly generalized at close zoom; say so in data notes rather than pretending it contains street-level detail.

Default operation must require no external tile, geocoding, style, glyph, font or analytics request. Use local font assets with suitable notices or system fonts. Coordinate search and named bookmarks are enough; a commercial address search is outside scope.

CSS/system fonts and MapLibre symbol glyphs are different resources. System fonts alone do not fix a remote `glyphs` URL in a map style. Bundle licensed glyph assets, use a supported and verified local text-rendering path, or use a few accessible local labels outside the symbol layer. Check both town labels and ordinary interface text with external requests blocked.

Serve through `localhost`; do not promise double-clicking an HTML file works with ES modules and local data fetches. Bind local services to `127.0.0.1` by default. A LAN/mobile access mode can be documented as optional and must not be enabled automatically.

In API development mode, use a Vite `/api` proxy to the existing FastAPI service. Do not add permissive wildcard CORS as a substitute for a clear local integration. A preview/build command must document whether it serves snapshot data or proxies an API; Vite development proxy behavior must not be assumed to exist in a static production preview.

## 10. Visual direction and information architecture

Build a restrained cartographic workspace: spacious map, readable type, a compact toolbar and a carefully organized detail panel. The product should feel like a useful exploration instrument.

Use a light neutral surface, dark readable text and one restrained copper/teal accent for interactive emphasis. Use a separate accessible sequential colour scale for quantitative map values. Keep spacing, borders, corner radii and control sizes consistent. Use familiar labels and purposeful icons. System fonts are acceptable; local bundled fonts are optional.

Prioritize the map over decorative elements. Avoid oversized hero copy, neon gradients, glass panels, emoji decoration, fake activity feeds, invented confidence badges and unnecessary metric cards. Every visible button must work or clearly explain the specific unavailable capability. Do not draw a nonfunctional chatbot or deployment controls.

Organize the app into three useful views sharing a compact header:

### A. Explore — the default view

- Dominant map with score selected initially, pan/zoom, reset extent and a scale indicator.
- A compact selector for Prospectivity, Source, Energy, Pathway and Deposition. These are alternative scalar views, not five opaque maps stacked together.
- Known IOCG deposit overlay, optional positive-cell-centroid overlay, and clear symbols/labels for each.
- Legend that updates with the selected layer and its units. Represent exact zero separately from positive values; missing values have a separate state. The absence of a model cell is outside support, not a zero prediction.
- Selectable cell explanation panel showing score, sensible precision, component values, favorable evidence, limiting evidence and coverage limitations.
- Coordinate input with explicit latitude/longitude labels, validation and named bookmarks for the two acceptance locations.
- Target list accessible beside or below the map; selecting a row pans/selects the cell without losing the active layer.
- A small mode/version indicator, and a link to the data/model view.

Keep the default view usable without opening a tutorial. Layer changes must preserve map position and cell selection. At mobile widths, use a compact bottom sheet or stacked detail section; do not squeeze permanent left and right sidebars onto a narrow screen.

### B. Model and data

- Identify E2 `phase-b3-v1`, the four components and the rule of taking the maximum of two criteria, followed by the geometric mean, in plain language.
- Show actual modelled-cell and positive-cell counts with their distinct definitions.
- Show the actual zero/nonzero score distribution. Explain why many cells are neutral on the score map.
- Present imported spatial-validation metrics by model and east/west fold with clear labels. AUC versus background is not accuracy. Keep the exploratory ML comparisons and GA reference separate from E2.
- State that model selection followed inspection of development results. Include dataset version/provenance, datum assumption and coverage limitations.
- Use a small chart or table only when it improves understanding; do not invent a large analytics dashboard.

### C. How to read this map

Use short explanations with examples linked to actual selected cells where possible. Cover cell, cell ID, grid, raster, tabular data, coordinate system, known deposit, unlabelled cell, geological proxy, source/energy/pathway/deposition, score, percentile, target and coverage.

Explain the concrete workflow: raw geological maps were aligned into a cell table; the existing model scored each row; the website puts those rows back onto their locations. Explain that the frontend is not running fresh ML predictions while the user pans.

Provide a short walkthrough: inspect a known-location cell, identify its limiting component, switch a component layer, select a saved/dynamic target, then inspect its supporting evidence and limitations. Avoid a giant glossary wall; use short expandable entries and plain English. Do not add an unrequested language selector.

### Detailed selected-cell content

Display the score as, for example, `Prospectivity score 0.0 / 100`; never append a probability percent sign. Components can use four aligned 0–1 bars with values. Name the winning criteria and show both favorable and limiting evidence from the existing explanation contract.

For a zero-score cell, lead with the actual zero component and its multiplicative effect. Show `zero-score tie` rather than presenting the approximately 46th percentile as a positive badge. For missing fields use an explicit missing label. For thin coverage use `Not assessed` when null. A GA comparison value, when available, must be labelled as a separate expert reference and use its documented scale; do not subtract unlike scores as if they were calibrated equivalents.

## 11. Target behaviour

Dynamic mode must follow the established algorithm and semantics:

- Candidate scores must be strictly positive.
- Apply distance to the full coordinate-valid workbook deposit set after scoring.
- Apply optional bbox to cell centroids as the API does.
- Enforce centre-to-centre spacing in the projected analysis CRS.
- Sort with the established tie rule and return fewer targets when there are insufficient candidates.
- Show rank, cell ID/location, score, available known-deposit distance and a concise faithful geological reason.
- Show the requested filter settings and actual result count. An empty list is a legitimate result, not an excuse to invent targets or relax constraints silently.
- Debounce requests or use an explicit Apply button. Avoid recomputing a regional target search on every pointer movement.

For snapshot mode, use the verified saved list by default. If a complete matching distance table is also provided, dynamic snapshot filtering may be implemented through the adapter, with parity tests against the API's algorithm. Reuse its projected coordinates and tie rules; do not create a second scientific selection policy.

## 12. Accessibility, resilience and performance

Use semantic HTML, visible focus indicators, labelled native controls, keyboard access and clear contrast. Do not make meaning depend only on colour or hover. Allow coordinate lookup, target selection and reading cell details without precise mouse interaction. Respect reduced-motion preferences.

Verify desktop, a moderate laptop window, and narrow mobile layouts. Use loading, empty, missing-data, malformed-input, service-offline and WebGL-unavailable states. Detect a rendering failure and explain it; keep accessible data/target information available rather than showing a blank panel.

Use ordinary browser graphics rendering; no CUDA or GPU model-training environment is required. Measure browser load and interaction performance in the actual test environment. Aim for a responsive 30,380-cell map on a modest machine, but report measured hardware/browser results instead of promising unsupported frame rates or timings. Cap test concurrency and avoid simultaneous heavy Python/GIS jobs.

## 13. Repository layout and documentation

Adapt to an existing suitable layout. Otherwise use a small structure such as:

```text
frontend/
  package.json
  package-lock.json
  .env.example
  src/
    app/
    map/
    components/
    data/             # typed adapter, API and snapshot implementations
    styles/
    tests/
  public/
    basemap/
    snapshot/         # generated data, handled according to repository policy
  e2e/
  dist/               # included in delivery ZIP after a verified build
scripts/
  export_phase3_snapshot.py
docs/phases/p3/
  PHASE3_IMPLEMENTATION.md
  PHASE3_VALIDATION.md
  LOCAL_RUN.md
  USER_GUIDE.md
  INTEGRATION.md
  sources-and-licenses.md
  screenshots/
.agents/prompts/p3/
  GEOMINE_PHASE3_BUILD_PROMPT.md
```

Do not create empty scaffolding folders merely to match the illustration. Keep names understandable and files reasonably focused.

Document which library solves which problem, how data moves from Parquet to map, where to change styles, how to change data sources, how to update a snapshot, and how to inspect a failed request. Add a short change map so Rudra can connect each feature to its implementation file.

Update the living-state section of `.agents/context/GOAL.md` and append to `WORK_LOG.md` with actual evidence. Preserve original objectives and prior records. Update lineage for generated snapshots and record AI/tool assistance where the project requires it. Do not declare the later analyst or final submission complete.

## 14. Execution modes and Git workflow

### CHAT_BUILD

Use this when building from chat uploads. Work in an isolated copy, validate inputs, produce the snapshot adapter, the reusable API adapter, the real website and the ZIP. If there is no Git checkout, do not claim to have created a branch or committed anything.

Provide an in-chat map preview or screenshots when the available rendering environment supports them. A simplified chat preview must disclose any reduced extent or missing interaction. It does not replace a runnable ZIP or browser verification of the actual application.

### VS_CODE_INTEGRATE

Use this when Rudra asks to integrate the supplied code into his repository. This activation authorizes a new local branch and reversible implementation changes.

1. Read instructions, inspect `git status`, identify the current commit and check the intended base.
2. Use the corrected `feat/phase-2-api` branch or its explicitly selected successor. Fetch read-only remote metadata if needed and available; do not claim an inaccessible remote was checked.
3. Create `feat/phase-3-map` from the verified base if it does not already exist. If it exists, inspect it and continue safely or use a clearly named unique branch. Never reset it to force a clean start.
4. Preserve unrelated changes. If isolation is necessary, use a worktree; remember that ignored DVC data may be absent there. Reuse verified local artifacts through documented paths or safe links without duplicating the raw raster collection.
5. Compare the delivered source with current files and port the feature deliberately. Do not overwrite the entire repository with the ZIP.
6. Start the existing API and integrate through the adapter and development proxy. Add only small justified API changes with tests; preserve existing clients.
7. Verify both snapshot use and live API use when their actual inputs are present. Update documentation and report any untested capability precisely.
8. Report the branch, changed files, commands, results and remaining work. Do not commit, push, merge, delete worktrees or deploy unless Rudra separately requests those actions.

## 15. Parallel-agent plan

Where agents are available, use bounded, nonoverlapping tasks:

| Role | Ownership |
|---|---|
| Coordinator | Confirm inputs/contract, settle design, own shared types and package changes, integrate and report. |
| Data/contract agent | Validate uploaded tables, implement snapshot export and provenance, verify geometry/reference fixtures and saved-target compatibility. |
| Frontend agent | Implement map, controls, selection, targets and responsive design using agreed types. |
| Reviewer | Independently inspect scientific display, numerical parity, real browser states, accessibility and package reproducibility. |

Use available concurrency rather than spawning an artificial hierarchy. Agree file ownership before simultaneous edits. Keep memory-heavy work sequential. If delegation is unavailable, carry out the same responsibilities yourself and do not pretend additional agents ran.

## 16. Implementation order

1. **Inspect and reconcile:** inventory sources, verify version and actual schema, record capabilities and any exact missing inputs.
2. **Define the contract:** agree adapter methods/types, snapshot manifest, geometry conversion and target modes.
3. **Export a real vertical slice:** produce the full cell geometry/value set and a few checked explanations, then render the real study area with sourced basemap and deposit markers.
4. **Complete the map:** five quantitative views, correct legends, cell lookup/explanation, saved/dynamic targets, mobile layout and error states.
5. **Add understanding:** model/data view and short user guide using actual results and existing metric files.
6. **Integrate API mode:** correct endpoint calls, proxy, errors, cancellation and version checks; test against the real service when runtime artifacts are present.
7. **Verify and refine:** fix geometry, numerical, responsiveness and visual defects. Stop optional tuning once the concrete acceptance risks are resolved.
8. **Package and hand off:** build the real local preview, include source/data/docs, test the ZIP from a clean extraction and report the precise result.

Do not stop after writing a plan or presenting a mockup once execution has been requested and the required inputs are available.

## 17. Acceptance checks

Use focused tests that can catch real failures. Synthetic edge-case fixtures are allowed in tests and must never be displayed as project results.

### Data and spatial correctness

- Full map cell count equals the validated current serving table; no silent 5,000/10,000-point limit or sample substitution.
- Cell IDs are unique; displayed scores/components/percentiles agree with the serving artifact and model version.
- Geometry comes from the fixed projected grid; centre, corner, shared-edge and negative-index tests agree with PyProj within a documented display tolerance.
- All five layers have the expected IDs and correct units, and switching preserves extent/selection.
- Deposits use actual selected audit locations; positive-cell centroids are separately labelled.
- Every displayed saved target matches the uploaded cell, its saved artifact matches its manifest, and its explanation uses the corrected explanation code.
- If dynamic targets are enabled, verify all-workbook distance values, score positivity, projected spacing, bbox semantics, tie handling, short results and empty results.

### Exact acceptance locations from the reviewed version

| Query | Expected reference cell |
|---|---|
| `lat=-20.70, lon=140.50` near Cloncurry | `r-451_c175` |
| `lat=-19.65, lon=134.19` near Tennant Creek | `r-422_c45` |

Both reference cells have score zero because the deposition component is zero. The UI must explain this rather than implying the layer failed to load. Recheck with current artifacts and investigate a mismatch; do not hardcode the expected result into the UI.

Also check a real positive-score cell. The reviewed saved first target is `r-332_c101`, with score approximately `84.97128837263645`. Confirm its current values before using it as a test fixture. Test an out-of-support coordinate, malformed input and a selection near a cell edge.

### Interaction and product checks

- Pan/zoom, selection, coordinate search, reset extent, layer changes and overlay controls work.
- Target selection moves to and selects the correct polygon.
- Rapid selection cannot show a stale explanation, and a failed request cannot leave a misleading old result.
- Zero, missing, unknown coverage and out-of-support states remain distinct.
- Percentile wording, metric labels and the selected model are scientifically faithful.
- API-offline and snapshot modes are explicit. No automatic switch hides a failure.
- View the actual app at approximately 1440 px, 1024 px and 390 px widths; fix clipping and overlapping controls.
- Test keyboard/touch-relevant interactions and reduced motion.
- Verify local snapshot operation with external network requests blocked, including basemap, worker and font/glyph loading.
- Check browser console and failed requests. A screenshot alone is insufficient proof of interaction.

### Build and regression checks

- Run frontend type checking, focused unit tests, production build and a small browser smoke suite. Playwright is suitable if available [S6]. Record the actual commands and outcomes.
- For Python changes, follow the repository's Ruff format/check requirements and run affected tests. Do not rerun raw raster extraction or all notebooks merely because frontend files changed.
- The reviewed archive reports 43 earlier tests passing. Treat that as historical evidence until rerun; never report them as executed in the current environment without doing so.
- Preserve Docker configuration. A local image/Compose check can be useful where the runtime is available, but lack of Docker must not prevent a verified snapshot preview. Existing Docker validation was historically incomplete; do not claim it became verified incidentally.
- Classify API adapter integration as tested against a real service or contract-tested only. Do not equate mocked transport with end-to-end API verification.

## 18. Deliverable ZIP and local run experience

Create **`geomine-phase3-map.zip`** with a single sensible root folder. Include:

- Frontend source, exact dependency lockfile, `.env.example` and required configuration.
- A prebuilt snapshot `frontend/dist/` after a successful real build.
- Real snapshot data, bounded basemap assets, version/checksum manifest and source/licence notices.
- Reproducible snapshot exporter and its minimal dependency/run instructions.
- This build prompt, local quickstart, user guide, integration/change guide and validation report.
- A few actual application screenshots from the tested desktop/mobile states when browser tooling is available.

Exclude `.git`, `.venv`, `node_modules`, caches, raw GIS collections, credentials, absolute machine-specific paths and personal hiring documents. Do not include all historical source material merely because it was present in the input ZIP.

The simplest preview should work after unzip with an already installed Python 3, for example:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist
```

Then open `http://127.0.0.1:5173`. Make the built app compatible with this path, local data URLs and static serving; use appropriate navigation rather than requiring an undocumented route-rewrite server. This is a local preview command, not a deployment.

For editing, document the finished package's commands, for example:

```bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

These commands are requirements to implement and verify, not assertions that the code exists already. Keep the final quickstart to at most five primary commands once prerequisites are installed. Provide separate exact API-mode instructions, including:

```bash
uv run uvicorn geomine_iocg_prospectivity.api:app --host 127.0.0.1 --port 8000
```

Test from a clean extraction of the delivery ZIP. Verify that `dist` matches the included source/export version and does not refer to files outside the package. If a build or browser runtime is blocked, finish all reachable work, clearly identify what remains unverified, and do not manufacture compiled assets or test results.

## 19. Completion report

When the implementation is finished, give Rudra:

1. The downloadable ZIP and the exact simplest local launch command.
2. A short explanation of the website's views and a practical three-to-five-minute walkthrough.
3. The actual data/model version, inputs used and counts found.
4. A capability summary: snapshot map, saved targets, dynamic targets, API integration and coverage assessment — each with its real status.
5. Tests and browser checks actually run, including any blocked checks and measured performance context.
6. The branch and changed-file summary when integration was performed.
7. The exact next project step, without claiming the later LLM analyst or whole take-home is complete.

Keep routine implementation detail in the documentation and keep the user-facing explanation clear. Make sensible reversible choices without repeatedly asking for confirmation. Ask only for an inaccessible essential input or a material conflict that the files and current instructions cannot resolve.

## 20. Sources and research notes

### Reviewed project evidence

These files were inspected in the `ebf2b1b...` source ZIP while preparing the prompt:

- `AGENTS.md` and `.agents/context/GOAL.md`.
- `docs/phases/p2/PHASE3_HANDOFF.md` and `API_CONTRACT.md`.
- `src/geomine_iocg_prospectivity/api.py`, `explanation.py` and `serving_contract.py`.
- `scripts/build_phase2_distances.py`.
- `docs/phases/p1/phase-b3/feature_config_v1.json` and the result manifest/metrics/saved targets.

The saved-target CSV checksum was independently checked against its manifest during prompt preparation. The current serving Parquet rows were not available in that source ZIP. Dataset checks and final website validation must occur after the actual Parquets are supplied.

### Primary open-source references, checked 4 December 2026

| ID | Source | Purpose |
|---|---|---|
| S1 | https://github.com/maplibre/maplibre-gl-js and https://maplibre.org/maplibre-gl-js/docs/ | Map renderer, official examples, package/worker instructions and BSD-3-Clause licence. |
| S2 | https://vite.dev/guide/ and https://github.com/vitejs/vite | Official scaffold, local development, compatible runtime and production build. |
| S3 | https://github.com/proj4js/proj4js | Browser coordinate transformations; verify against project PyProj output. |
| S4 | https://maplibre.org/maplibre-gl-js/docs/guides/large-data/ | Compact data, simple styles and measured performance improvements. |
| S5 | https://github.com/nvkelso/natural-earth-vector and https://www.naturalearthdata.com/about/terms-of-use/ | Sourced local basemap and public-domain terms. |
| S6 | https://playwright.dev/docs/intro | Real browser smoke tests and responsive interaction checks. |

Use official packages and small documented examples as building blocks. Do not import an unrelated full dashboard starter merely for appearance. Record third-party code/data attribution and actual installed versions. Recheck documentation for the selected package versions during implementation.

Keep this GA attribution visible in the app's attribution area and data notes:

> Contains data from Geoscience Australia, licensed under CC BY 4.0.

---

## Activation message A — build the website after uploading the data

```text
Follow GEOMINE_PHASE3_BUILD_PROMPT.md in CHAT_BUILD mode. I am supplying the real phase_b3_cells.parquet and phase1b_deposit_audit.parquet. Use the Phase 2 fix source ZIP already available here; if this is a new chat, use the attached source ZIP. Build the complete local website with the real data, verify it, and deliver geomine-phase3-map.zip with source, a prebuilt preview and clear local-run instructions. Reuse the verified saved target CSV if the full distance table is unavailable. Do not deploy or change the selected model. Continue through implementation and testing; ask only for a genuinely missing essential input.
```

## Activation message B — integrate the delivered code in VS Code

```text
Read GEOMINE_PHASE3_BUILD_PROMPT.md and the supplied geomine-phase3-map source. Execute VS_CODE_INTEGRATE mode. Inspect my current repository and preserve my changes. Create a new local feat/phase-3-map branch from the verified corrected feat/phase-2-api base, or safely continue an existing appropriate branch. Integrate the delivered frontend and exporter into the current codebase, connect the API adapter to the existing FastAPI service, run the documented checks, and update the project context and work log. Do not overwrite the whole repository, retrain models, commit, push, merge or deploy. Finish by giving me the exact local commands and a concise verified result.
```
