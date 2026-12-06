# Run and review GeoMine UI simplification V2 locally

This is the current run guide for `geomine-ui-simplification-v2`. Its existing `p3-refresh/LOCAL_RUN.md` path is retained for link continuity; earlier validation reports remain historical. The default build is a local snapshot application and needs no API key, account, live LLM, backend or external asset server.

## Open the prebuilt application

Extract `geomine-ui-simplification-v2.zip`, change into its `geomine-ui-simplification-v2` folder, and run:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist
```

Open <http://127.0.0.1:5173>. Keep the complete `frontend/dist` directory together. Opening `index.html` as a filesystem URL does not reliably support its JavaScript modules and local data requests. Stop the server with Ctrl+C when finished.

## A short review walkthrough

1. Open the base URL without a cell/coordinate query. **No cell is initially selected.** Use **Find a location**, the map, or **Candidates** to choose one.
2. Search **Tennant Creek** and choose the explicitly labelled **review point** for the exact acceptance coordinates. Its containing cell is `r-422_c45`; read the stored zero score, deposition response, four component bars and **Thin coverage: Not assessed**. The town label is a separate sourced point.
3. Search **Cloncurry review point** or enter latitude `−20.70`, longitude `140.50`; the containing cell is `r-451_c175`, also scoring zero. Cell-ID searches and named deposit records use the currently active dataset. **Starra** remains an original deposit point outside serving support and has no score.
4. Switch among Prospectivity, Source, Energy, Pathway and Deposition. The active map units/legend change while the inspector's overall E2 score remains fixed. Explore palette/background options without changing values, ranks or geometry.
5. Open **Candidates**, choose rank 01, then **Inspect evidence**. Cell `r-332_c101` displays the stored score rounded to **85.0 / 100**. The saved run keeps 10 km deposit exclusion and 20 km spacing. It is not a new search.
6. Open **Analyst · Prepared demo**. Try **Show five candidates**, then **Show all 5 on map**. Use **Examples (10)** for every prepared scenario. **Clear** removes question context without clearing the map selection; **Use selection** restores it.
7. Try **Explain Cloncurry** and **Explain visually**. Printed values remain unchanged during optional finite Replay; Stop ends the emphasis. The implementation respects reduced motion, with actual browser-preference verification reported separately in the V2 review.
8. Try **Model checks**, reliability and GA comparison. Availability is separate from fractional coverage, and GA uses separate original raster units. Regional, drilling, price and orebody-probability questions explain their actual limits. Unsupported text receives the existing fixed scope response; selecting a new map cell does not rewrite old answers.

The shared data-snapshot dialog, **Model & data** and each answer's **Evidence & limitations** disclosure show relevant provenance. These steps describe intended review actions, not a claim that every final check has already passed. Consult the [V2 review](../p3-simplification/UI_SIMPLIFICATION_REVIEW.md) for actual results. No live AI conversation or adversarial-robustness claim is implied by scripted examples.

## Edit and rebuild

Use Node **24.x**, with the exact recorded version in `.nvmrc`. From the package root:

```bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Use the local URL printed by Vite. To rebuild from the package root without starting the development server:

```bash
cd frontend
npm ci
npm run build
```

If already inside `frontend`, omit the first line. To run verification there:

```bash
npm run typecheck
npm test
```

The build writes `frontend/dist`. Run the Python static-server command from the package root after rebuilding. The lockfile is unchanged from the baseline package. `npm ci` needs package-registry access unless dependencies are cached; the prebuilt snapshot runs offline using localhost. A failed check should be resolved before treating a locally modified build as verified.

## Scientific regression checks

No Python implementation or snapshot export changed in V2. From the package root, the existing suite can be run with the exact export pins:

```bash
uv venv .venv-export --python 3.12
uv pip install --python .venv-export/bin/python -r requirements-export.txt
.venv-export/bin/python -m pytest -q tests/test_snapshot.py
uv run --no-project --python .venv-export/bin/python ruff format --check .
uv run --no-project --python .venv-export/bin/python ruff check .
```

This suite validates the existing data and canonical explanations. It does not retrain a model or reprocess the raw raster collection.

## API integration boundary

The existing API adapter and Vite proxy are retained. API failure stays in API mode and displays an unavailable-service error; no snapshot fallback is implemented. Mocked contract tests and previous unavailable-service checks do not establish that a live service is running. Final V2 checks are reported separately.

For a future integration, use the matching corrected Phase 2 checkout and its existing API instructions. The restored distance Parquet matches its producer manifest, but V2 does not start the service or deliver dynamic target integration. Do not enable arbitrary filters in the static snapshot based only on the file's presence.

An API-mode development frontend uses:

```bash
VITE_DATA_MODE=api VITE_API_BASE=/api npm run dev -- --host 127.0.0.1
```

The existing same-origin `/api` proxy forwards to `http://127.0.0.1:8000`. The static Python server does not provide that proxy or a backend. No `/ask` route, LLM client or live Analyst adapter is included.

## Reproduce layout inspection

The bundled `frontend/e2e/browser-harness.html` opens the real production app in an iframe at 1440×900, 1024×768 or 390×844 CSS pixels and reports resource origins and rendered feature count. Native top-level browser captures are distinct from iframe captures; the [V2 review](../p3-simplification/UI_SIMPLIFICATION_REVIEW.md) identifies the actual method and outcomes. The comparison baseline is the earlier package delivered in this chat; no separately running user instance is required. The harness is a test tool, not product navigation.

## Data scope and roadmap

Read [DATA_USAGE.md](../../../../../data/DATA_USAGE.md) for the full processed-archive inventory and current consumption: the browser uses JSON/GeoJSON; two Parquets produced the original snapshot, and the third packaged distance table remains a separate validated artifact. No data replacement or snapshot re-export was performed for this simplification.

Section 14 remains documentation-only future work. No live LLM, deployment, new GA/criterion map, subtype filter, arbitrary-cell distance export, regional aggregation or dynamic saved-candidate search is added by V2. Current unsupported questions must stay visibly unsupported.
