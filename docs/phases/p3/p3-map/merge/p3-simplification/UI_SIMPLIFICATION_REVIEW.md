# GeoMine Explorer — UI simplification V2 review

**Completed 4 December 2026. Status: VERIFIED_LOCAL.**

Required Sections 4–13 and the verification/handoff in Sections 15–16 of the supplied V2 prompt are implemented in this separate copy of the previous delivery. Section 14 remains a roadmap. The current E2 model, stored results, actual geometries and local OpenLayers Canvas architecture are preserved. This is an interface implementation and verification record, not a new geological validation or a live-analyst evaluation.

## 1. Which build was improved and tested

The owner clarified that the intended baseline was the GeoMine build already delivered in this conversation. The preserved `geomine-ui-ux-refresh.zip` has SHA-256 `5e8e24a05ad60598c54c2b9c71e340d98f473c0a2b442da09be4f79629097eee`. All 826 payload files in its delivery manifest matched the preserved folder before editing. There was no Git checkout or newer working-tree change to merge. The original ZIP and folder were retained.

The production applications were served through one local review harness at `http://127.0.0.1:4173/`, using real 1440×900, 1024×768 and 390×844 iframe browsing contexts. `/before/index.html` served the preserved compiled baseline; `/after/index.html` served the new production build. Browser inspection of the actual loaded script/style URLs identified:

| Build | JavaScript | CSS |
|---|---|---|
| Previous delivered UI | `index-CTgtobAc.js` | `index-D4Ey7NVc.css` |
| Final V2 | `index-DKVCdDeN.js` | `index-CqmPmip4.css` |

V2 exposes `data-ui-build="simplification-v2"` and shows **Interface: Simplification V2 · 4 December 2026** in the shared source dialog. The scientific version remains **E2 / phase-b3-v1** and the original snapshot export time remains **2026-12-04T10:40:30Z**. The interface date is not a new data-export date.

No unseen owner-local server was claimed as verified. The evidence establishes the preserved chat delivery and the production build actually served during this work. [ISSUE_PLAN.md](ISSUE_PLAN.md) records the initial source check and ownership plan; the [original delivery manifest](original-refresh-delivery-manifest.json) remains intact.

## 2. Implemented changes and the user tasks they support

| Area | Implemented behavior |
|---|---|
| Workspace | Neutral panels, navy actions and consistent typography. One region heading, icon/text navigation and a global Data snapshot or Local API control. Repeated map context and footer/status strips removed. First use offers search and candidate browsing without selecting an impressive result. |
| Map | Original 5 km polygons, a restrained 1.8 px selected outline with a modest halo, no selection fill or permanent banner. Explicit marker/annotation ordering keeps deposit records selectable. Boundaries respond to screen-space cell size. North-up is a static indicator. One attribution, scale and compact legend remain. |
| Map options | One form for known IOCG records, positive-cell validation centres, Blues/Cividis/Viridis and Light/Minimal local context. Outside click and Escape dismiss; internal choices stay open; search closes it. Escape returns focus to the trigger. |
| Quantitative colours | Canvas and legend share the same 256-bin scale definitions, fixed score/component domains and opaque colours. Zero and missing remain separate. Palette identity participates in caching. Appearance changes do not refit the view or rebuild geometry. Preferences persist locally with a tested storage-denial fallback. [Palette provenance and notices](PALETTE_SOURCES_AND_NOTICES.md) are included. |
| Search | Native modal retained and improved: autofocus, bounded local suggestions, object-type labels, Arrow/Enter behavior, ordinary text editing, explicit Tab/Shift+Tab focus wrapping, Escape/backdrop/close and useful focus return. Index uses the active adapter’s loaded grid, records and candidates, plus shared local towns. Exact review coordinates are distinct from town points. Raw coordinates sit under one disclosure. |
| Inspect | Recognisable location, copyable cell identity/centre, overall E2 score, a zero-tie treatment, one actual-data reason, four component bars and visible input/coverage status. Active component emphasis changes with the map layer while overall E2 remains explicit. Missing components take precedence over zero; tied minima are named. Three flat disclosures retain exact criteria, canonical evidence and GA’s separate units. |
| Candidates | Compact ranked rows with scores/distances, selected-row detail, stable list scroll and explicit inspection. The actual saved 10 km exclusion/20 km spacing and the 1,069-record all-commodity distance reference remain accessible. Fitting all candidates requires an explicit action. Existing API-only dynamic controls remain capability-gated. |
| Model & data | Four-component explanation and actual selected-cell example; separate 0–1 AUC and 0–100% capture charts; held-out positive-cell counts; concise limitations. Full metrics, alternate models, distribution, counts and provenance remain in disclosures. |
| Analyst | Compact prepared-demo header, one mode-aware disclosure, context chip, Examples (10), three starting actions, concise answer/visual/action hierarchy and Evidence & limitations. Resolver boundaries and immutable answer context are preserved. |
| Help and mobile | Task links and a searchable on-demand glossary. Mobile uses a readable two-row header with the full Data snapshot control. Inspect/Candidates use document scrolling; Analyst retains a bounded transcript and reachable composer. |

## 3. Reproduced issues and findings

| Issue or hypothesis | Observation | Resolution |
|---|---|---|
| Search opens below the page / pushes page height | **Not reproduced** in the preserved production build. `dialog.open` and `:modal` were true; document height stayed unchanged at desktop and mobile sizes. | Retained the native modal. Improved search content, input focus, keyboard behavior and recovery without claiming a nonexistent modal was added. |
| Old search focus | **Reproduced.** Initial focus went to Close location search, not the coordinate/name field. | V2 focuses the named search field; selection, close, Escape and backdrop return focus to a useful trigger. |
| Overlays does not dismiss | **Reproduced.** Clicking Inspect outside the open details and pressing Escape both left it open. | Controlled Map options form closes correctly; internal radio/checkbox actions remain usable. |
| Selected cell competes with deposit markers | **Reproduced visually** in the baseline zoomed Tennant Creek view: permanent banner, fill and heavy halo/stroke. | True polygon retained; quiet outline and explicit z-order. A real TC8 marker click returns its original coordinates and containing cell. |
| Duplicate region, attribution and strips | **Reproduced visually/source-confirmed.** | Consolidated context. Desktop map height increased from 746 to 800 px at the same 1440×900 viewport. |
| Deposit hover remains after moving elsewhere | **Found during V2 browser QA.** A TC8 hover label survived subsequent search/selection. | Cleared on leaving/losing focus, selection/focus changes, overlay changes and map movement/reset. Final browser reproduction showed TC8 before leaving and zero tooltip elements after searching for Starra. |
| Mobile horizontal overflow | **Found during V2 browser QA.** The header reached x=410.83 in a 375 px document; a stale tooltip extended total width to 532 px. | Header reflow and hover cleanup. Final Explore, Candidates, Model and Help all have `scrollWidth === clientWidth === 375`. No horizontal-overflow hiding was used to conceal oversized controls. |
| A positive response printed as 0.000 | **Found using a real saved cell.** `r-409_c154` has E2 `2.1489831374325887` and deposition `0.000021080734208226204`. | Displays **2.1/100** and **<0.001**, preserving exact values in details. Small positive criteria use **<0.1**. True zero remains 0.000. Original rounded canonical prose is retained with an explanatory note. |
| Tab leaves the Search modal | **Found in final keyboard QA**, first in the iframe and then reproduced directly in the top-level app: Tab at the last control moved focus out of the dialog. | Explicit forward/backward wrapping excludes closed coordinate fields. Direct desktop and mobile checks now keep focus inside; expanded coordinates and Escape return were also verified. The earlier false result is preserved. |
| Stale baseline dist | **Not established.** The supplied baseline folder and its manifest agreed. | New source was compiled, the served asset names were inspected, and a clean extraction reproduced every byte of the new dist. |

The mobile, hover and modal-focus defects were caught and corrected during implementation; they are not being attributed to an unseen user browser.

## 4. Actual before/after screenshots

These are actual browser captures, not mockups or generated imagery. The comparison pairs use **Prospectivity**, selected **Tennant Creek review cell `r-422_c45`**, the same viewport, and an explicit full-study reset unless marked zoomed. V2’s distinct no-selection first-use screen is provided separately. The screenshot manifest records native pixel dimensions. [screenshot-states.json](screenshot-states.json) records served URLs, loaded assets, selected IDs, viewport sizes, camera bounds and modal rectangles for the primary comparison captures. All ten matched after-images, the first-use image and Analyst answer were refreshed after the final keyboard-only fix. The other supplementary V2 images predate that fix; their CSS, layout, map and data are unchanged.

| View | Before | After |
|---|---|---|
| Desktop workspace / Inspect — 1440×900 | [Before](screenshots/before-desktop.jpg) | [After](screenshots/after-desktop.jpg) |
| Tennant Creek selection — zoom 9 | [Before](screenshots/before-selection-zoom.jpg) | [After](screenshots/after-selection-zoom.jpg) |
| Search — desktop | [Before](screenshots/before-search-desktop.jpg) | [After](screenshots/after-search-desktop.jpg) |
| Overlay / Map options | [Before](screenshots/before-options.jpg) | [After](screenshots/after-options.jpg) |
| Targets / Candidates | [Before](screenshots/before-candidates.jpg) | [After](screenshots/after-candidates.jpg) |
| Analyst initial panel | [Before](screenshots/before-analyst.jpg) | [After](screenshots/after-analyst.jpg) |
| Model & data | [Before](screenshots/before-model.jpg) | [After](screenshots/after-model.jpg) |
| Laptop — 1024×768 | [Before](screenshots/before-laptop.jpg) | [After](screenshots/after-laptop.jpg) |
| Mobile — 390×844 | [Before](screenshots/before-mobile.jpg) | [After](screenshots/after-mobile.jpg) |
| Search — mobile | [Before](screenshots/before-search-mobile.jpg) | [After](screenshots/after-search-mobile.jpg) |

Additional final-state captures: [first use](screenshots/after-desktop-first-use.jpg), [Cloncurry Inspector](screenshots/after-inspector-cloncurry.jpg), [deposit record](screenshots/after-deposit-inspector.jpg), [Starra/no score](screenshots/after-starra-no-score.jpg), [small positive](screenshots/after-low-positive.jpg), [Analyst answer](screenshots/after-analyst-answer.jpg), [mobile Analyst](screenshots/after-analyst-mobile.jpg), [mobile options](screenshots/after-options-mobile.jpg), [mobile Model](screenshots/after-model-mobile.jpg), [Help](screenshots/after-help.jpg) and [API unavailable](screenshots/after-api-unavailable.jpg).

### Geographic bounds and layout

Bounds are west, south, east, north in degrees. Layout changes alter the full-study fit; they do not alter geometry.

| View | Before | After |
|---|---|---|
| Desktop map size | 1040×746 | 1040×800 |
| Desktop full-study bounds | 130.349391, −22.640017, 143.959644, −13.367584 | 130.907866, −22.562680, 143.401168, −13.434448 |
| Laptop map size | 680×614 | 680×668 |
| Laptop full-study bounds | 131.460658, −22.903235, 142.848376, −13.139592 | 132.045199, −22.779651, 142.263836, −13.246719 |
| Mobile map size | 375×380 | 375×380 |
| Mobile full-study bounds | 130.927298, −24.081043, 143.381736, −12.111316 | Identical |

The two zoomed images use centre `134.177772, −19.653348` and zoom 9. Their west/east bounds are identical (`132.749549, 135.605994`); the additional desktop map height changes north/south bounds. The selected polygon itself is unchanged. A classic 15 px scrollbar explains the 375 px document inside the requested 390 px mobile viewport.

## 5. Browser verification

The continuous [after-evidence.json](after-evidence.json) retains initial integration checks, a `finalBuild` section from the completed visual build and a `finalKeyboardBuild` follow-up for the delivered assets. [baseline-evidence.json](baseline-evidence.json) records initial reproduction. [browser-checks.json](browser-checks.json) summarizes 23 assertions over recorded observations. The initial failed modal focus observation remains visible; [direct](modal-focus-final.json) and [mobile](modal-focus-mobile-final.json) follow-up records establish the fix.

- **Search and focus:** exact review points, candidate rank, exact cell ID, deposit, no-match text, malformed syntax, latitude 91, valid `(0,0)` outside support and Starra were exercised. Keyboard Arrow/Enter selected the intended review point. Explicit modal Tab/Shift+Tab containment passed in both direct and mobile checks, including expanded coordinates; close, Escape, backdrop and focus return were checked. Copying the low-positive cell produced its actual cell ID, centre and model version.
- **Modal geometry:** desktop V2 rectangle was x=440, y=99.22, 560×701.56; mobile x=6.5, y=96.22, 362×651.56. Desktop document height remained 900 before/after opening; mobile remained 1537. The corresponding baseline heights remained 900 and 1399. No search-induced document growth was observed.
- **Map state:** all five layers retained candidate `r-332_c101`, overall **85.0/100**, centre `136.697965, −15.515470` and zoom 8. Legend/component emphasis changed appropriately. Palette/background and overlay checks retained values, selection and camera. Feature count stayed **30,380**. Preferences survived reload.
- **Records:** a canvas click on TC8 produced original record coordinates `−19.62711, 134.15001` and containing cell `r-421_c44`. Starra retained `−21.681813, 140.482138` and no modelled-cell score; the prior score was removed.
- **Candidates:** selecting row 20 agreed with `r-435_c173`. Panel scroll stayed **997 px** across Inspect and back. Opening the tab did not fit; explicit Show 20 on map changed the fit request from 0 to 1. Saved order/rules/data remained unchanged.
- **Source and Help:** Explore and Model opened identical source-dialog content. Help’s glossary filtered “coverage” to the one relevant term, and task/review-point links worked.
- **Scripted Analyst:** all ten examples were clicked and their rendered answers recorded. Cloncurry, saved candidates, E2 metrics, Tennant evidence, reliability and GA reference bound real values. Regions, drilling, price and orebody probability/tonnage returned their explicit unsupported boundaries. A reliability reply remained unchanged after selecting another cell. Clearing Analyst context retained map selection. An unrecognised typed question returned the fixed unsupported-question response.
- **Motion:** [Final motion evidence](motion-follow-up-final.json) records Replay making Stop emphasis visible, explicit Stop removing it, and identical printed explanation text before replay and after stopping. A separate replay also finished automatically. Static explanations remain complete. The active browser reported reduced motion false; the CSS/JavaScript reduced-motion branches remain in source, but this browser tool did not expose preference emulation. No true-preference device execution is claimed.
- **Responsive:** no horizontal page overflow remained at 1440×900, 1024×768 or 390×844. Mobile Map options was 310×566 at x=53/y=142.5, inside the viewport. The focused composer was 48 px high at y=759.41 in an 844 px viewport. A physical mobile keyboard/device was not exercised.

### Contrast and accessibility boundary

[contrast-audit.json](contrast-audit.json) covers **12 observed states and 285 grouped rendered-text combinations**, including search, options, Inspector, Candidates, supporting pages and the Send hover state. Foreground colours were compared with ancestor-composited backgrounds using 4.5:1 for ordinary text and 3:1 for qualifying large text. **Zero failures; minimum observed ratio 4.951:1.** Disabled controls were excluded. Canvas labels, small selected outlines and marker visibility were visually reviewed separately.

This is focused keyboard, layout and text-contrast verification. It is not a full WCAG conformance audit, screen-reader study, colour-vision simulation or user study.

### Local operation and performance observations

The snapshot session recorded **14 local resources, zero external resource origins and zero failed resource responses** at the sampled checkpoint. No font, tile, geocoder, telemetry or LLM request was added by the application. The sampled browser console contained repeated browser-extension metadata errors; those `chrome-extension://` entries are retained in the raw record and are not application errors.

A separate temporary API-mode production build displayed **Local API is unavailable**, kept API source identity and loaded no snapshot data. It did not fall back to snapshot mode. This tests unavailable-service behavior, not a running API or dynamic-target integration. The temporary API build is not the delivered preview.

One warm observation recorded map-ready times of **2,599 ms before** and **3,075 ms after**. These are browser/environment-specific observations, with differing initial-selection behavior; no speed improvement, controlled benchmark or 8 GB WSL performance guarantee is claimed. All real geometries rendered and remained interactive.

## 6. Automated and packaging checks

| Check | Result / evidence |
|---|---|
| Working-source TypeScript | Passed `npm run typecheck` |
| Frontend regression tests | **84 passed across 6 files**, including all original data/Analyst tests; bounded search/support, fixed scale/palette, denied storage, missing/tied evidence and the real small-positive cell are covered |
| Production build | Passed; 313 modules; final JS 795.20 kB (240.85 kB gzip), CSS 78.56 kB (14.43 kB gzip) |
| Python snapshot checks | **20 passed** with the existing pinned Python 3.12.16 environment |
| Ruff | `format --check .`: **7 files already formatted**; `check .`: **all checks passed** |
| Fresh extraction | `npm ci` installed 73 locked packages; typecheck, all 84 tests and build passed again |
| Build reproducibility | **All 355 rebuilt dist files byte-identical** to the browser-tested output |
| Exact local startup command | **18 HTTP 200 responses** from the extracted build; every response matched its extracted file bytes, including assets, metadata, grid, records, targets, basemap and three explanation chunks; server stopped afterward |

Exact outputs are in [frontend-checks.json](frontend-checks.json), [python-checks.json](python-checks.json), [clean-package-results.json](clean-package-results.json) and [static-server-results.json](static-server-results.json). The environment used Node 24.22.3 and the unchanged package lock. npm’s host `http-proxy` configuration warning was non-fatal; no dependency update was made. Python gates used the existing environment; a fresh Python installation, full raster pipeline, notebook execution, model fit, Docker run or live API acceptance is not claimed.

The final archive includes source, production build, unchanged data, tests, reports and screenshots; dependency folders and caches are excluded. `DELIVERY_MANIFEST.json` inventories payload hashes. A delivery receipt beside the ZIP records the final archive hash and final extraction identity against the clean tested source/runtime.

## 7. Scientific parity and the uploaded datasets

[SOURCE_PARITY.md](SOURCE_PARITY.md) and its JSON record **382 protected files across 11 groups, all byte-identical** to the preserved baseline. This includes every one of the 345 snapshot files, all local basemap assets/notices, canonical Python, six scientific data modules, Parquets, model/target/metric inputs, export scripts, dependency locks and original scientific tests. The entire projection module and exact `makeGeometry` source also match.

The map retains 30,380 cells, 28,040 valid zero scores, 2,340 positive scores, 28 display records, 27 covered records, 25 unique positive cells and 20 saved candidates. Target distance is still a post-score rule based on 1,069 workbook records across commodities. Thin coverage is still not assessed. The original generation manifest and the later distance restoration addendum retain their historical meaning.

The maintained [DATA_USAGE.md](../../../../../data/DATA_USAGE.md) and [DATA_USAGE_AUDIT.json](../../../../../data/DATA_USAGE_AUDIT.json) inspect the complete newly supplied `processed.zip`: **37 files, 14 Parquet entries, 12 distinct Parquet payloads**, with schemas, rows, hashes, DVC-pointer matches and phase comparisons.

- **Used to generate the current snapshot:** B3 serving cells and the Phase 1B deposit audit, plus the existing configuration, metrics and saved-candidate CSV.
- **Included and validated, not browser-loaded:** the full 30,380-row distance Parquet. It matches the upload and previous restoration exactly.
- **Actually read by the browser:** existing local snapshot JSON/GeoJSON and the local Natural Earth context. No new export was needed.
- **Useful for future work:** regional GA comparison outputs, deposit subtype source fields, full-grid criteria and all-cell distances. Historical Phase 1A/1B tables are not interchangeable replacements. Phase 1A has real criterion differences despite overlapping IDs, and two root-level Parquets are exact duplicate payloads.

No scientific dataset bytes, eligibility rule, model value, target membership or geometry was changed to improve appearance.

## 8. Local run and later roadmap

From the extracted **geomine-ui-simplification-v2** folder:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist
```

Open `http://127.0.0.1:5173`. The prebuilt snapshot needs Python 3 and a browser; it does not need Node, a backend, an account or internet access. For editing, use Node 24.x and the locked commands documented in [README](../../../../../../README.md) and the [local-run guide](../p3-refresh/LOCAL_RUN.md).

Section 14 priorities remain explicitly unimplemented:

1. A two-cell evidence comparison, followed by a validated per-cell distance export/API field and verified deposit subtype details.
2. Audited individual-criterion and GA reference layers with their own units and provenance.
3. Defined regional aggregates, dynamic candidate workflows, measured coverage and a separately evaluated live Analyst.

No live LLM, invented result, model retraining, external data service, deployment, commit or push was performed.
