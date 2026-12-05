# GeoMine V3 UI review

**Verified locally on 4 December 2026. UI build: `inspect-v3`. Scientific serving model: `phase-b3-v1`.**

This delivery implements the focused V3 brief against the current V2 workspace from this conversation. It prioritizes Inspect readability, repairs the selected-cell Analyst and copy/search interactions, and completes the specified Analyst, map and active-layer walkthrough changes. The source, production frontend, local snapshot, basemap, tests and review evidence are packaged together. No deployment, live LLM connection, dataset export, retraining or raw-data processing was performed.

## 1. Verified baseline and delivered build

The preserved `geomine-ui-simplification-v2` directory matched **all 898 payload files** in its delivery manifest before work started. Its archive SHA-256 is `f878a149dbfbbb71efbc17c6660a5b482a2358369b8913e8a93933d3a6b6793f`. No newer workspace edits were found or overwritten. Implementation took place in a separate `geomine-ui-inspect-v3` copy; neither the V2 directory nor its ZIP was changed. This is a standalone package, not an existing Git checkout. No commit, push, merge or deployment is claimed.

The actual compiled V2 and V3 frontends were served in a local review harness, and the browser's loaded asset URLs and UI build marker were inspected. Screenshots show those running builds, not mockups. The harness is verification infrastructure and is not required by the packaged application.

| Identity | Verified value |
|---|---|
| UI build | `inspect-v3` |
| Production JavaScript | `assets/index-BYrtJZwF.js` |
| Production CSS | `assets/index-DxFTbhPZ.css` |
| Runtime files | 355 |
| Runtime tree SHA-256 | `82923eee855cea279f08d26f7b58805a1b15b2ffd173c7cfdc96cbe5c9b00d13` |
| Scientific model | `phase-b3-v1` |
| Scientific source revision | `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58` |
| Original snapshot export | `2026-12-04T10:40:30Z` — unchanged |
| Renderer | OpenLayers Canvas 2D; all 30,380 grid features observed |
| Dependency changes | None; package, lockfile and Node pin unchanged |

Evidence: [baseline](BASELINE.json), [source/data parity](SOURCE_PARITY.json), [complete change inventory](CHANGE_INVENTORY.md), [clean rebuild](clean-package-results.json), [browser observations](browser-observations.json).

## 2. Issues reproduced and what changed

| Area | Observed V2 behavior | V3 result |
|---|---|---|
| Inspect reading order | Long percentile and coverage explanations competed with the result; the Analyst action appeared below the score/components/status stack. | Identity → explanation action → dominant score → one reason and four component bars → compact status → optional detail rows. At 1440 × 900, the required identity/action/result/components/status are visible without scrolling. |
| Input values | Eight inputs expanded inside the narrow sidebar. | A bounded 640 px dialog shows one component and its two real inputs, their maximum and scale conversion. Its selector does not change the map layer. |
| Evidence details | Favorable/limiting prose, drivers, calculation, exact values, glossary and provenance formed one long expansion. | Short supporting/limiting summaries, optional calculation/exact values, sources/limitations and one optional canonical technical record. Full original evidence remains accessible. |
| Cleared Analyst context | Clear Analyst context → return to Inspect → “Ask about this cell” opened Analyst with **No cell context** instead of producing the requested answer. | “Explain this cell · Demo” submits a unique, explicit request for the inspected cell and its source identity. Browser verification after clearing context produced the actual `r-335_c41` answer. |
| Copy → Find location | Actual Copy succeeded; native browser paste into Find location flattened the report and returned **No matching named object or cell**. | Shared bounded serialization/parsing accepts the copied report, validates ID/coordinates/source, and resolves the same grid cell. Existing Copied feedback is preserved and reset; it is not described as a new V3 feature. |
| Analyst layout | Narrow panel; Examples above the transcript. | Analyst-only wider layout, one Examples control below the composer, bounded upward desktop picker and mobile dialog, readable user glyph plus “You”. |
| Selection visibility | The true selected polygon persisted, but its small outline was hard to spot at regional scale and on dark fills. **Deletion of selection geometry on zoom was not reproduced.** | Contrasting light/dark boundary plus a small open locator when the true cell is under 12 CSS px. No opaque fill or large banner. The locator disappears at closer zoom. |
| Map controls | North was grouped with the larger right-side controls; scale had more surrounding width. | North upper-left; compact zoom/reset upper-right; real dynamic scale lower-right; legend and attribution retained. |
| Legend help | Text-only expansion. | Optional three-step walkthrough for the active layer, using a real loaded cell and its value. Close restores owned temporary state; Keep retains it; manual interaction cancels restoration. |

Two defects found during V3 integration were also corrected before the final build: the optional score visual could round exceptional tiny-positive values incorrectly, and the first mobile Examples layout lacked the final clear heading/body/Close arrangement. Focused regression tests cover numerical precedence; the corrected mobile picker was then exercised in the browser, including its tenth question.

## 3. Presentation and interaction decisions

### Inspect

The existing type family, palette, map shell and 400 px desktop Inspect/Candidates panels are retained. A 32 px score and stronger section headings establish importance through typography. The selected cell's active map component and its lowest component are distinct states. E2 remains labelled out of 100; component bars share a 0–1 scale.

Score/percentile and coverage definitions use click/keyboard information popovers with Escape and outside dismissal. A visible relative-ranking cue, zero/unavailable state and unassessed-coverage status remain in the main panel. Availability is computed from configured eligible criteria, coverage flags, missing-list membership and finite values; the observed 8/8 is not hardcoded.

The Input values dialog initially selects the active map component, otherwise the limiting component with deterministic tie handling. All tied maxima remain labelled. The presentation explains maximum/division by 1,000 and preserves exact values and provenance behind a technical disclosure. Native modal behavior provides background inertness, bounded scrolling, visible Close, focus containment and focus return. Shared criterion styles are separated from Analyst layout styles.

GA expert reference shows the selected cell's actual value and separate-unit cue while collapsed. For `r-335_c41`, that value is **0.1185 GA units**. The brief's illustrative 0.2267 was not substituted. GA values are not multiplied into E2 units or used to invent a component explanation of a score difference.

### Analyst and copy/search

The new selected-cell path resolves the requested ID through the existing adapter and freezes the canonical answer and full source identity. It is separate from the ten original prepared scenarios. Later cell changes do not rewrite older replies. A concise context-mismatch cue explains a different answered cell, and map actions reject incompatible source identities. A typed presentation model supplies the result, scenario-specific limits and evidence groups; warnings do not depend on paragraph positions or sentence slicing.

Each answer presents its heading, relevant result/visual, interpretation, material cue, action and optional evidence. Evidence detail separates **Evidence used**, **Limits for this answer** and **Source record**, with original canonical text and exact records available one level deeper. The interface continues to say prepared/demo, including the fixed unsupported-question response; there is no general-purpose chatbot or runtime AI request.

The shared copied-cell contract preserves the legacy three-line report and adds explicit source identity fields. Raw `text/plain` is read during paste before a single-line input can discard newlines. Exact flattened forms are supported. Conflicting IDs/coordinates and malformed reports are rejected. A different or unverifiable supplied source requires an explicit **Locate in current model** decision; Enter cannot silently bypass it. Bare cell IDs and separate latitude/longitude entry remain available.

### Map and walkthrough

The existing map instance, ResizeObserver/updateSize behavior, true EPSG:3577 cell geometry and intentional overlay ordering are preserved. The selected outline has no fill and remains below deposit/target markers. Ordinary tab, layer and palette changes do not request a camera move.

Analyst's explicit single-cell **Show on map** derives local view resolution using OpenLayers point resolution and the answered coordinates. The native scale was **50 km** at all three reviewed desktop widths. This describes the scale bar, not a 50 km radius or viewport width. **Show all targets** continues its separate extent-fitting behavior; the observed five-target fit showed **100 km**. A camera-intent counter prevents a pending focus from overriding a later deliberate map action.

The walkthrough is launched only from the legend. It uses a valid current selection, otherwise the first real cell in the loaded grid. The first-cell example observed from the default empty state was `r-473_c184`, with an actual zero score. The tutorial does not choose a favorable example or manufacture missingness. It captures selection, layer, panel, view, highlights and full source identity, and uses a dedicated request/ownership guard for asynchronous work.

## 4. Scientific and data preservation

**All 382 protected files in all 11 inherited groups remain byte-identical.** No group was narrowed. These groups include scientific Python, existing adapters, all **345 snapshot files**, basemap assets/notices, processed tables/manifests, metrics, saved targets, exporter scripts, feature configuration, dependency pins and existing scientific regressions. All **344 declared snapshot outputs** also match their original manifest. The complete projection module and `makeGeometry` implementation are unchanged.

| Real review cell | Stored E2 / display | Verified interpretation |
|---|---|---|
| `r-335_c41` | 33.07001586302319 / **33.1** | 94.8 displayed percentile; Source 0.333, Energy 0.382, Pathway 0.333, Deposition 0.28234869384765626. Deposition is limiting. |
| `r-422_c45` | 0 / **0.0** | **Zero-score tie**, with zero Deposition; the zero group's average percentile is not presented as moderate prospectivity. |
| `r-409_c154` | 2.1489831374325887 / **2.1** | Deposition 0.000021080734208226204 displays as **<0.001** in both Inspect and selected-cell Analyst. |

Missing, ineligible, nonfinite and tied cases absent from the complete real snapshot are tested with explicitly synthetic fixtures. No fixture was inserted into production data. Coverage remains **Not assessed**, not an invented confidence value. Candidate order, scores, coordinates, reasons and the saved 10 km exclusion/20 km spacing policy remain unchanged.

[DATA_USAGE.md](../../../../../data/DATA_USAGE.md) now records V3 consumption while preserving the earlier full processed-archive audit. The browser still consumes local JSON/GeoJSON. The B3 cell table and Phase 1B deposit audit were original snapshot inputs; the included distance Parquet remains a validated provenance artifact and is not loaded by the browser. The extra historical and GA-comparison tables remain documented future sources. No new dataset was selected or reprocessed for V3. Prior **V2 Section 14 remains a scientific roadmap**; V3 Section 14 is this delivery specification.

## 5. Checks actually run

### Automated and clean-package checks

| Check | Current result | Evidence |
|---|---|---|
| `npm run typecheck` | Pass | Clean extraction report |
| `npm test` | **167/167 pass, 10 test files** | [Frontend result](frontend-test-results.json), clean extraction report |
| `npm run build` | Pass | Production assets listed above |
| Fresh locked install | **73 packages**, Node 24.22.3 / npm 11.19.1 | `npm ci --ignore-scripts --prefer-offline` in fresh extraction |
| Rebuilt runtime comparison | **355/355 files byte-identical** to candidate ZIP and reviewed working build | [Clean report](clean-package-results.json) |
| Canonical snapshot Python tests | **20/20 pass** | `python -m pytest -q tests/test_snapshot.py` using the existing export environment |
| Ruff format/check | Pass; 7 files already formatted | Existing export environment's Ruff, through `uv run --no-project`, for `format --check .` and `check .` |
| Protected artifacts and snapshot manifest | **382 protected files; 344 declared outputs unchanged** | [Parity record](SOURCE_PARITY.json) |
| Exact prebuilt local startup | **18/18 representative resources HTTP 200; response bytes match extraction** | [Startup result](prebuilt-startup-results.json) |

The final successful clean gate used `geomine-ui-inspect-v3-candidate-2.zip`, SHA-256 `61de2ca51246ba14ae4c1fb5a9c4d70dc7893ee32c58c0499679977ef6ac751e`. An earlier successful candidate remains recorded separately; a second fresh extraction was used after updating the required data-use document. Both produced exactly the same 51-file frontend source inventory and 355-file runtime. `--prefer-offline` is a cache preference, not a claim that the build was network-isolated.

The 167 tests include the original 23 Analyst binding/acceptance tests and new selected-cell/source-identity, copied-report validation, view-action, tutorial ownership and presentation regressions. Unit/helper tests are not described as browser or live-service coverage. Historical V2 totals are not counted as this run's results.

### Browser checks

Actual interaction used the compiled snapshot build in Chromium, with app viewports of **1440 × 900**, **1280 × 800**, **1024 × 768** and **390 × 844**. [Browser checks](browser-checks.json) summarize observed actions; [observations](browser-observations.json) retain dimensions, map/camera diagnostics, scenario text and loaded resources.

- Inspect hierarchy, real positive/zero/tiny cells, grouped details and actual GA previews were inspected. Input dialog initial focus, Shift+Tab wrap, Escape/focus return, independent component switching and mobile body scrolling worked. Score information opened by click; coverage information opened by keyboard and dismissed outside.
- Actual Copy → native browser paste resolved the same cell. Flattened report, conflicting fields and model mismatch were exercised. The first automation attempt used an unrelated virtual clipboard; native browser Control+V then completed the real round trip. That automation detail is not an application limitation.
- Clearing Analyst context then using the Inspect action produced the requested real-cell explanation. A frozen zero-cell reply remained zero after selecting the tiny-positive cell; its map action targeted the older answered cell. Opening Analyst preserved map instance, centre and resolution.
- Analyst/map widths were **576/864 px**, **512/768 px** and **440/584 px** at the three desktop sizes. Inspect and Candidates retained 400 px desktop panels. Each local cell focus produced a genuine native 50 km scale. No horizontal overflow was observed; the mobile document measured 375 px client/scroll width within its 390 px viewport, accounting for its vertical scrollbar.
- Exactly one Examples control remained below the composer. All ten examples were reachable; mobile Tab/Shift+Tab wrapped between Close and the tenth item, Escape returned focus, and choosing the final probability question produced the correct refusal.
- All three palettes retained selection without camera movement. At regional extent the true selected cell was about **3.96 CSS px**, with its separate locator visible. At closer zoom it was **33.746 CSS px**, with the locator removed and the real boundary visible. The native scale changed to 20 km with zoom; it was not forced to a fixed label.
- All five walkthrough domains and actual values were verified on `r-409_c154`: E2 2.1/100; Source 0.333/1; Energy 0.123/1; Pathway 0.247/1; Deposition <0.001/1. Close restored prior centre/resolution; starting from an empty selection restored empty state. Keep retained the actual example. Manual layer change and keyboard map pan cancelled the tour. Explicit exit returned focus to the legend control.
- All ten original Analyst behaviors were exercised through their accepted prepared aliases: Cloncurry, five saved targets, validation, regional comparison, Tennant Creek, drilling, copper price, reliability, GA comparison and orebody probability. Unavailable/refusal cases remained honest. Saved-target fit, the fixed unsupported response, Candidates, Model & data and Help were checked.
- A recorded runtime observation contained 14 same-origin resources, with no external or failed requests, and rendered all 30,380 cells through OpenLayers Canvas. Browser-console sampling showed extension metadata errors from a `chrome-extension://` URL; these are not classified as application failures. This is not a complete console-history or physical-laptop performance audit.

## 6. Actual before/after screenshots

All images below are unedited browser captures of the compiled application. The review harness toolbar is excluded by the capture rectangle. Desktop images use 1440 × 900 unless the filename states another size or mobile. These are different UI states where appropriate, not pixel-identical camera assertions. Inspect, input and evidence comparisons use the same real `r-335_c41` cell.

### Inspect — V2 before / V3 after

![V2 Inspect before](screenshots/before-inspect.jpg)

![V3 Inspect after](screenshots/after-inspect.jpg)

### Input values — V2 inline expansion / V3 focused dialog

![V2 input values before](screenshots/before-input-values.jpg)

![V3 input values dialog](screenshots/after-input-values.jpg)

### Evidence details — V2 paragraph stack / V3 grouped evidence

![V2 evidence details](screenshots/before-evidence-details.jpg)

![V3 grouped evidence](screenshots/after-evidence-details.jpg)

### Analyst — cleared-context failure / explicit selected-cell answer

![V2 cleared Analyst context](screenshots/before-analyst-cleared-context.jpg)

![V3 selected-cell Analyst answer](screenshots/after-analyst-selected-cell.jpg)

### Copy and map interactions

| View | Actual capture |
|---|---|
| V2 copied report rejected | [Before Copy → Search](screenshots/before-copy-search.jpg) |
| V3 copied report accepted | [After Copy → Search](screenshots/after-copy-search.jpg) |
| Regional selected-cell locator | [Regional view](screenshots/after-regional-selection.jpg) |
| Close zoom, true boundary and no locator | [Close view](screenshots/after-close-selection.jpg) |
| Three palette checks | [Blues](screenshots/after-palette-blues.jpg), [Cividis](screenshots/after-palette-cividis.jpg), [Viridis](screenshots/after-palette-viridis.jpg) |
| Zero / tiny positive | [Zero](screenshots/after-zero-cell.jpg), [tiny Inspect](screenshots/after-tiny-positive.jpg), [tiny Analyst](screenshots/after-tiny-analyst.jpg) |
| Walkthrough | [Overall layer](screenshots/after-walkthrough.jpg), [component layer](screenshots/after-component-walkthrough.jpg) |
| Analyst responsive layouts | [1440](screenshots/after-analyst-1440.jpg), [1280](screenshots/after-analyst-1280.jpg), [1024](screenshots/after-analyst-1024.jpg) |
| Mobile | [Inspect](screenshots/after-mobile-inspect.jpg), [input dialog](screenshots/after-mobile-input-values.jpg), [Examples](screenshots/after-mobile-examples.jpg) |
| Other retained interactions | [Examples desktop](screenshots/after-examples.jpg), [saved targets](screenshots/after-saved-targets.jpg) |

## 7. Run the delivered build locally

Extract `geomine-ui-inspect-v3.zip`, open a terminal in the extracted `geomine-ui-inspect-v3` directory, then run:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist
```

Open **http://127.0.0.1:5173/**. The bundled production app needs Python for this local static server; it does not need Node, API credentials, a remote basemap or a live backend. Do not open `index.html` using a `file://` URL. The Source dialog identifies **Inspect V3** separately from the unchanged model/export metadata.

For source development/rebuilding, use Node 24.x (the pinned build used 24.22.3):

```bash
cd frontend
npm ci
npm run typecheck
npm test
npm run build
```

Return to the package root before using the static-server command. The existing API adapter contract remains available in source; a live API service is not required or claimed verified for this snapshot delivery. The final archive's external verification receipt records its SHA-256 and fresh extraction independently, avoiding a self-referential ZIP hash.

## 8. Remaining verification limits

No unresolved blocker was observed in the scoped snapshot workflow. The following are explicit limits, not claimed passes:

- No physical touch device, screen-reader/full accessibility audit, owner hardware benchmark or actual OS reduced-motion preference run. Focus/keyboard and responsive layouts were exercised; reduced-motion code paths were inspected and remain present.
- Forced clipboard-permission denial was not reproduced in the browser. The implementation only announces success after the write resolves, handles rejection, and resets feedback on cell/source change; normal copy success and paste were observed.
- Slow-network/source-switch race scenarios were covered by typed identity/ownership tests and source review, not by an end-to-end delayed live-service experiment. Existing API contract tests passed, but live API startup, Docker and API availability were not newly browser-verified.
- Missing/assessed-thin/ineligible/tied exceptional states use identified test fixtures where absent from this snapshot. They are not claims about measured conditions in the real grid.
- No scientific generalization claim follows from these UI checks. Existing datum, provenance, development/model-selection and reference-scale limitations remain accessible.

The V3 source and runtime are frozen. The final review package preserves the working V2 identity, local operation and scientific contracts while completing the requested UI scope.
