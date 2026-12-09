# Browser smoke verification

The V2 production application was exercised through the available browser automation surface. Current observations, actual before/after screenshots and limits are recorded in `docs/phases/p3/merge/p3-simplification/UI_SIMPLIFICATION_REVIEW.md` at the package root. The prior `docs/phases/p3/merge/p3-refresh/UI_UX_VALIDATION.md` and original `docs/phases/p3/PHASE3_VALIDATION.md` remain historical reports.

`browser-harness.html` opens the actual production app in a real iframe at 1440×900, 1024×768 or 390×844 CSS pixels. It reports that browsing context’s viewport and document width, actual rendered vector-source count, selected ID and viewport, app-measured ready time, rendering time, local/external resource origins and browser-reported environment. It does not substitute a simplified screenshot or a separate app. With a classic 15 px scrollbar, 390 px outer viewport gives 375 px document client width.

To reproduce the responsive check, serve the frontend folder:

```bash
python3 -m http.server 5174 --bind 127.0.0.1 --directory frontend
```

Open `http://127.0.0.1:5174/e2e/browser-harness.html?width=390&height=844`. Use the header links to change viewport size. The harness is only a test tool; it is not linked from the application.

Check the following:

1. Wait for the full regional map. Verify `features` is `30380` and `externalResources` is an empty array.
2. Verify the first-use no-selection state, then use Find a location to select the exact Tennant Creek review point. Switch all five layers and check selection/extent stay constant.
3. Select saved target 1, confirm `r-332_c101` and 85.0/100, then reset the extent without losing selection.
4. Toggle deposit/positive-centroid overlays; pan and zoom; select a visible polygon.
5. Search both exact review points, a town, a named deposit, a candidate rank and a cell ID. Test no matches, malformed coordinates, latitude −91, (0, 0), and the Starra record outside serving support. Inspect must never retain the previous score for an unsupported location. Verify autofocus, Arrow/Enter, Escape, backdrop and focus return without document-height changes.
6. Check the saved-list map-view filter and its legitimate empty state; expand the saved-run distance source explanation.
7. Check Model & data, Help, the searchable glossary, flat inspector disclosures and mobile layout. Verify Map options closes on outside pointer/Escape and opening search; internal changes keep it open. Palette/background changes must preserve values, selected ID, extent and all 30,380 geometries; the legend uses the same scale.
8. Open Analyst, verify its persistent demo disclosure, and exercise all ten exact questions or documented aliases. Compare rendered numbers with the unchanged snapshot fields.
9. Use Show cell, Show all 5 on map, Explain visually, Replay and Stop emphasis. Verify the five true point locations and numbered badge leaders; switch layers/tabs and confirm no repeated fit.
10. Change the map selection and verify older replies keep their original context. Clear analyst context without clearing map selection. Unknown text must produce the specified fixed unsupported response; an empty submission must give a clear validation message.
11. Verify the composer remains visible when the transcript scrolls. On mobile, verify the legend occupies a separate row below the canvas. Check reduced motion where the browser exposes preference emulation, recording any actual limitation.

The app’s Content Security Policy disallows external assets and external fetches. Dev-server HMR requests may appear when the harness is opened through Vite; the final static-server check must have only the production bundle and local data/basemap requests.

API-offline UI is checked with a separate temporary API-mode build while no backend is available. Mocked adapter contract tests separately cover 404/422/500, malformed JSON, timeout and cancellation. Real-API end-to-end and dynamic candidate checks are separate acceptance gates below. No LLM or `/ask` request is made by the scripted Analyst.

## Current release: real-map acceptance

Install Playwright in a separate QA environment with Chromium. Run against an already running
real-data app; use one port per instance. The app's Content Security Policy is not changed.

```bash
python frontend/e2e/verify_map_workflows.py --stage p12 --url http://127.0.0.1:8000/ --out /tmp/geomine-real-p12
python frontend/e2e/verify_map_workflows.py --stage p34 --url http://127.0.0.1:8000/ --out /tmp/geomine-real-p34
```

The main script uses Playwright `bypass_csp=True` for QA-only in-page predicate evaluation; it does
not add `unsafe-eval` to the application. It checks real OpenLayers, 30,380 cells, linked camera,
pan/zoom, range, category counts, selection, settings/search/help, reduced-motion guide, pins and
1440x900 / 1024x768 / 390x844 layout. A failed check is a blocker; investigate rather than suppress.
See `docs/product-next/p12/RELEASE.md` and `docs/product-next/p34/RELEASE.md`.

P34 additional interactions (one synthetic aborted canonical-detail request is retry testing, not a
data substitution):

```bash
python frontend/e2e/verify_p34_interactions.py --url http://127.0.0.1:8000/ --out /tmp/geomine-p34-interactions
```

Local real-artifact results and limits:
`docs/product-next/local-verification/20261206-p34/README.md`.
