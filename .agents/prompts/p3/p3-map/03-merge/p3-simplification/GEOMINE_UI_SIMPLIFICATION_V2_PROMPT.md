# GeoMine Explorer — focused UI simplification, cartography and analyst refinement

**Prepared:** 4 December 2026  
**Input reviewed:** `geomine-ui-ux-refresh(1).zip`, `geomine-pharse2-fix-review(2).zip`, four current screenshots, current frontend source, snapshot metadata and the included validation reports.  
**Purpose:** a self-contained implementation prompt for the coding agent working on the existing local GeoMine application.  
**Priority:** improve the clarity and visual quality of the working interface first. Preserve the scientific data and working architecture.

## How to use this document

Give this entire file to the coding agent together with the current working frontend/repository. Say:

> Execute this prompt on the current GeoMine UI. First verify which files I am actually running, then implement the required simplification, test it and give me the local run instructions and updated package. Use the current UI as your base. Keep the model and saved results unchanged.

When asked to execute it, carry the work through implementation and verification. Do not stop at another proposal. This document itself is a review and specification; its proposed changes have not been implemented or browser-tested by its author.

The latest review corrects two older assumptions: the complete deposit-distance Parquet is now present in the frontend package, and the current UI already has a native search dialog and a global Snapshot control. Preserve historical reports as historical records.

---

## 1. Product goal and working boundaries

You are acting as a senior product designer and frontend engineer for a local geoscientist's workspace. The user's main frustration is that a working map still requires too much reading and has too many competing labels, panels and controls.

Make these tasks obvious:

1. **Find a place** within the available study data.
2. **Inspect its evidence:** overall score, what raises or limits it, and what remains uncertain.
3. **Review candidate locations** selected by the saved ranking and distance rules.

The application ranks relative geological evidence for iron oxide copper-gold exploration. It does not identify a discovered orebody, estimate tonnage, or calculate the probability of a commercial discovery.

Apply the 80/20 principle to the default view: show the few facts needed to take the next action, and make detailed evidence easy to open. Do not interpret this as removing a fixed percentage of information or making unsupported scientific claims easier to overlook. An obvious extra click is preferable to a crowded screen full of unrelated options.

### Runtime and scope

- Preserve React, TypeScript, Vite, Proj4js and the working **OpenLayers Canvas 2D** renderer. Do not migrate the mapping engine or install a dashboard framework for this refresh.
- Preserve local operation, bundled assets and the existing snapshot/API adapter boundary. No deployment, paid service, external font, global geocoder, telemetry, live LLM or mandatory network basemap.
- Keep the existing models, data, geometry, API scientific contract, criteria eligibility and target rules unchanged.
- The owner uses WSL/Linux, 8 GB RAM and CPU. Avoid full raw-raster reads, parallel GIS workloads and downloading new datasets for presentation work.
- The required implementation is Sections 4–13, followed by the coordination, verification and handoff in Sections 15–16. Section 14 is a deliberately separate roadmap; do not implement it automatically.

### Establish the correct source before editing

Read `AGENTS.md`, the current `.agents/context/GOAL.md`, relevant `WORK_LOG.md` entries, the active prompt and any narrower instructions. Inspect current files, package lockfiles and Git status. Follow existing branch authorization and preserve uncommitted work. Do not reset, commit, push, merge, delete worktrees or deploy unless the owner has authorized those actions in the execution session.

The two reviewed archives have different purposes:

- The UI archive contains the current working frontend, built preview, browser snapshot, processed data and refresh reports. This is the UI baseline.
- The Phase 2 archive contains the backend and its tests/contracts; many production Parquets there are only DVC pointers. It is reference context, not a newer frontend.

If working from a standalone ZIP, preserve the original and work in a separate copy. Do not claim a branch or commit exists when there is no Git checkout. If the owner's working tree has newer changes, inspect and incorporate them rather than overwriting it with the reviewed archive.

## 2. Verified starting point and evidence

The paths below are relative to the reviewed UI package unless marked backend. Line numbers are navigation hints for that version; locate the current symbols before editing.

| Observation | Evidence and implication |
|---|---|
| There are 30,380 serving cells on the 5 km EPSG:3577 grid. | `frontend/public/snapshot/metadata.json`; `data/projection.ts`. Retain every cell and its true geometry. The browser map view is Web Mercator; storage/grid CRS and display projection are different concepts. |
| E2 `phase-b3-v1` is the selected model. | Metadata and canonical explanation code. Four components are 0–1; aggregate score is 0–100. |
| 28,040 cells have a valid zero score; 2,340 have positive scores. | Metadata counts. A neutral-looking map is substantially a property of the saved data. Do not brighten zero values to make the result appear richer. |
| The zero-score group has an average-rank percentile near 46.15. | Metadata and explanations. This tie is not moderate prospectivity. Keep a clear zero-score treatment. |
| There are 28 displayed IOCG records, 27 records in serving support and 25 unique positive serving cells. | Metadata, deposit GeoJSON and audit. Records and cells are different units; do not call all these counts “deposits tested.” |
| There are 20 saved candidates under 10 km exclusion and 20 km spacing. | `snapshot/targets.json`, `metadata.saved_target_rule`. Distances reference 1,069 coordinate-valid workbook records across commodities, not only the visible IOCG markers. |
| The distance artifact is restored. | `data/processed/phase-b3/phase_b3_deposit_distances.parquet`: 257,371 bytes; SHA-256 `96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509`. See `docs/phases/p3-refresh/DISTANCE_ARTIFACT_REVIEW.md`. |
| Snapshot targets are still saved-only. | `metadata.capabilities.targetMode === "saved"`; `data/snapshot.ts` accepts the saved 10/20 parameters. Restoring a Parquet does not implement dynamic browser filtering. |
| Every current explanation has eight available criterion values and `thin_coverage: null`. | Current explanation export. Availability is not measured fractional coverage or confidence. |
| Search already uses a native modal. | `App.tsx` around 563–567 calls `showModal()`; dialog around 1088–1168; delivered bundle also contains it. The reported “opens below the page” symptom still needs reproduction. |
| Snapshot already exists globally. | `App.tsx` around 707–715, outside page-specific rendering. Model-page source metadata also exists. Improve discoverability; do not create a second data-source system. |
| Selection obscures data. | `MapView.tsx` around 211–234: selection `zIndex:30`, 7 px white halo, 3 px dark stroke, tinted fill and persistent “Selected cell” label. Deposits lack an explicit higher z-index. |
| Overlays lacks light dismissal. | `App.tsx` around 801–838 uses an uncontrolled `<details>` without outside-pointer/Escape handlers. |
| Region title and attribution are repeated. | Header and map context card in `App.tsx`; OpenLayers attribution, map status strip and workspace footer repeat context. |
| The refresh already includes charts and prepared questions. | `ModelGuide.tsx`, `EvidenceVisuals.tsx`, `AnalystPanel.tsx` and `analyst/scenarios.ts`. Refine these components; do not describe existing features as absent. |

The included `UI_UX_VALIDATION.md` reports 36 frontend tests, 20 Python tests, typecheck/build and browser checks for the prior refresh. Those are historical results, not proof your new changes pass. The present review checked source, supplied screenshots, metadata and artifact hashes; it did not rerun that application's test suite or independently establish the reported search-layout failure.

## 3. Design principles and references

Use these sources to inform concrete decisions, not to import another product's branding or feature set. Accessed 4 December 2026.

| Source | Apply this principle |
|---|---|
| [NN/g: recognition and recall](https://www.nngroup.com/articles/recognition-and-recall/) | Show recognisable places, result types and question choices. Do not make users remember coordinates, IDs or exact technical phrases. |
| [NN/g: progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) | Put common actions and result-critical evidence first; disclose specialist details through clearly named entry points. |
| [NN/g: the three-click rule](https://www.nngroup.com/articles/3-click-rule/) | Judge task success, clarity and recovery, not click count alone. |
| [Felt: search, filter and select](https://felt.com/blog/search-filter-select) | Search both geographic names and data features; keep a clear relationship between selected map objects and their details. |
| [CARTO: map interactions](https://docs.carto.com/carto-user-manual/maps/interactions) | Use concise identification on the map and persistent detail in one context panel. |
| [W3C APG: combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) | Implement accessible suggestions, keyboard navigation and dismissal. |
| [W3C APG: modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) | Move focus into a real modal, contain focus, support Escape and return focus appropriately. |
| [ColorBrewer: colour scheme types](https://colorbrewer2.org/learnmore/schemes_full.html) | Ordered numeric values need sequential scales; categorical types need categorical encodings. |
| [Matplotlib: choosing colormaps](https://matplotlib.org/stable/users/explain/colors/colormaps.html) | Prefer controlled lightness progression; evaluate colour maps for the actual data and background. This reference does not require adding Matplotlib to the frontend. |
| [W3C: text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | Check normal text at 4.5:1 and qualifying large text at 3:1, including actual interaction states. |
| [OpenLayers: Rotate control](https://openlayers.org/en/latest/apidoc/module-ol_control_Rotate-Rotate.html) | Orientation controls represent view rotation. The present map is north-up with rotation disabled. |

These references justify interaction and visual-encoding principles. The exact GeoMine composition, dimensions and feature priorities below are design recommendations, not findings from a user study of this application.

## 4. One coherent workspace

Retain one map and one shared contextual panel. Avoid adding another sidebar, floating chatbot, permanent chart drawer or second toolbar just to accommodate settings.

### Header and navigation

- Show the product and **Tennant Creek–Mount Isa** once in the main application header. Remove the repeated region card inside the map.
- Use the existing icon set with text: map icon + **Explore**, data icon + **Model & data**, book/help icon + **Help**. Icons supplement labels; they do not replace them.
- Keep one global **Data snapshot** or **Local API** entry reflecting the actual mode. Reuse the current source dialog. A concise Model-page link may open the same dialog.
- Use a restrained active-navigation treatment: clear text weight and underline or subtle background, not several simultaneous borders, pills and coloured boxes.
- Keep the current compact header/workspace dimensions where they work. Do not win space by making labels or hit targets unreasonably small.

### Map toolbar

Keep the five scientific views discoverable: **Prospectivity, Source, Energy, Pathway, Deposition**. Group them visually as one layer selector.

Beside it provide **Find a location** and one **Map options** entry. Map options contains overlays and appearance settings in clearly labelled sections. It replaces the existing Overlays popover rather than adding another always-visible configuration area.

### Context panel

Use **Inspect / Candidates / Analyst** with consistent icons and an accessible tab pattern. Retain internal route/API names if renaming the visible Targets tab to Candidates. Show the saved candidate count where useful. Identify the analyst's demo state compactly.

On the first visit, a no-selection state may say:

> Find a place or select a map cell to inspect its geological evidence.

Give it a short location-search action and a candidate-browsing action. Do not preselect a high-scoring location to make the model look impressive. If replacing the current automatic Tennant Creek selection with this first-use state, preserve explicit bookmarks, valid deep links and the acceptance-location checks.

### State changes must be understandable

| User action | What changes | What stays the same |
|---|---|---|
| Select a different cell | Cell identity, overall score, percentile, evidence and coverage status | Selected model and data version |
| Change the scientific layer | Map values/legend and emphasis on the corresponding component | Selected cell and its overall E2 score |
| Change palette or background | Appearance | All values, ranks, geometry and model results |
| Toggle a deposit overlay | Visibility of that context | Predictions and the selected cell |
| Open a different panel | Visible information | Map position, active layer and selection |
| Open a prepared analyst example | A saved-data answer with explicit answer context | Existing answers and scientific values |

When a component layer is active, keep the inspector heading explicit: **Overall prospectivity score**. Highlight the matching component row subtly. Do not leave the user thinking Source's 0–1 map legend is the overall score scale or that switching layers retrains a model.

Derive source labels, target rules and available controls from the active adapter and capabilities. The saved-preview examples below describe snapshot mode. Preserve the existing API path and its dynamic-target capability where actually supplied; do not remove it, label API outputs as saved snapshots, or claim that this refresh establishes live-service operation without testing it.

## 5. A cleaner visual system

Move away from the pervasive sage/teal treatment. Use a neutral analytical workspace, strong ink text and a restrained navy interaction colour. Keep quantitative map colour independent of interface colour.

Suggested starting tokens, to refine against the actual application:

| Role | Starting colour |
|---|---|
| Workspace | `#F6F7F9` |
| Panels | `#FFFFFF` |
| Primary text | `#172B3A` |
| Secondary text | `#536372` |
| Main action/selection accent | `#2D507A` |
| Subtle separators | `#D7DDE3` |
| Known-deposit marker candidate | `#A3572C`, with an appropriate contrasting halo |

These are proposed tokens, not a completed theme audit. Computed opaque text contrast on white is approximately 14.55:1 for the primary ink, 6.18:1 for secondary text and 8.27:1 for the action colour. Recheck actual rendered combinations, alpha, hover/focus states and map labels. A decorative separator need not carry the burden of identifying a control.

- Reuse local/system fonts. Use a small type scale with readable body text, usually 14–16 px, and clear numeric alignment. Avoid a collection of tiny uppercase section kickers.
- Use spacing, alignment and weight to group content before adding another card or border.
- Keep one primary action per local context. Reserve badges for meaningful states such as saved/demo/unavailable, rather than labelling every ordinary paragraph.
- Use consistent radii, icon sizes, button heights and focus styles. Avoid gradients on the application chrome, decorative glass effects, oversized hero headings and repeated empty cards.
- Treat colour vision accessibility and monochrome legibility as design checks. Do not rely on hue alone to distinguish selection, missingness or deposit types.

## 6. Fix map noise and selected-cell visibility

### Selection

A cell is a true 5 km geographic square in the analysis grid. It should occupy more screen space as the user zooms in. **Do not shrink or move the polygon to solve overlap.**

Change its display treatment:

- Remove the permanent **Selected cell** map banner and selection fill. The panel already identifies the selected cell.
- Use a restrained outline, approximately 1.5–2 px with a modest contrasting halo if needed. Tune using real screenshots rather than blindly preserving these numbers.
- Set explicit layer order: basemap, model values, selection outline, deposit/positive markers and relevant labels, then temporary candidate annotations as appropriate. Deposits must remain visible and selectable.
- At overview scale, an optional small locator cue may help find a tiny selected cell. It must be visually distinct from the actual boundary and must not imply a different cell size.
- Preserve true marker coordinates. If labels need offsets, offset the annotation with a leader, not the underlying geographic point.
- Ensure hit detection can distinguish a deposit record from its containing model cell. When useful, identify the record and offer inspection of its cell; do not silently move a record.

### Cell boundaries and neutral values

The current map already has zoom-dependent cell outlines (`resolution < 1050`). Refine this threshold using actual screen-space cell size; do not claim the feature is absent.

At the full-study view, show a quiet, blockwise evidence surface without a visible border around every cell. At closer zoom, use subtle boundaries only when they help inspection. Keep the selected outline clear.

Do not interpolate, blur or smooth neighbouring values. Borderless cell rendering is a presentation change; it does not create a continuous geological measurement. Preserve valid zero, low positive, missing and outside-support states.

### Orientation

The current OpenLayers view uses Web Mercator, rotation disabled, and disabled rotation gestures. Add a small **N / North-up** indicator near navigation controls. It should not look like a clickable reset button when there is nothing to reset. Do not enable rotation simply to justify a compass.

If a later design explicitly enables rotation, use the actual view rotation and a working reset control; distinguish grid orientation from true-north behavior for other projections.

### Bottom map area

- Keep a compact active-layer legend, one useful scale bar and one correct attribution treatment.
- Remove the repeated GA attribution in the workspace footer while preserving the required attribution on the map and any exported map image.
- Move cell count, grid CRS, full model version and export timestamp into **Map information / Data snapshot**. They do not all need permanent full-width strips.
- Show coordinates for the selected point in Inspect; any live cursor-coordinate readout should be a compact optional inspection aid, not another dominant footer.
- Keep zero and missing legend keys. Explain outside-model support briefly through the legend's details or empty-selection feedback. Do not erase those distinctions for appearance.
- Do not remove licence obligations from other standalone pages or downloads merely because the map has its own attribution.

## 7. Map appearance: useful choices without a control dashboard

Place these settings inside the single Map options popover:

1. **Overlays:** known IOCG records; positive-cell centres as a clearly labelled validation overlay, normally off.
2. **Colour scale:** at most three curated sequential palettes, such as **Blues** as the default, **Cividis** and **Viridis**, with named swatch previews.
3. **Background:** **Light context** and **Minimal context** using the existing local land, coastline, boundaries and town assets.

Minimal context reduces background emphasis; it must not delete the model footprint or hide missingness. These presets are styles of the existing basemap, not new datasets. A dark background is optional only if it offers a real benefit and every legend, marker, label and focus state has been checked. Satellite, terrain and roads are not required in this pass.

### Scale contract

- Score domain stays 0–100; component domains stay 0–1. No silent per-viewport normalization, quantile stretching or palette-dependent thresholds.
- Zero, missing and outside support remain explicit states. Thin coverage being unknown is not another numeric score category.
- Palette changes alter appearance only. Keep selection, extent, layer, data values and target ordering.
- Persist safe display preferences locally; fall back gracefully if browser storage is unavailable.
- Keep legend and map consistent, including any fixed opacity. Do not hardcode a separate approximate gradient in CSS.

### Implementation detail that matters here

Currently map colour stops/interpolation are in `MapView.tsx`, while the legend gradient and missing/zero swatches are duplicated in `styles/app.css`. Create a small shared scale module consumed by both.

The style cache currently keys on numeric bucket and outline state, and positive colours are created at module load. Include palette identity in the cache or invalidate/recompute it and request a redraw. Do not remount the map, rebuild all geometry or refit the viewport just to recolour it. Use small local palette definitions with clear provenance; do not install a large chart library for a few colour stops.

### Popover behavior

Treat this as a small form containing checkboxes and radio-like choices, not automatically as an ARIA command menu.

- Outside pointer and Escape close it.
- Internal checkbox/palette/background interaction does not unexpectedly close it.
- Opening the search dialog closes it.
- Escape returns focus to its trigger. Pointer dismissal should not steal focus from a different control the user intentionally clicked.
- Expose expanded state and an accessible name. Keep it within the viewport at laptop and mobile widths.
- A toggle must not change the selected cell, model values or map position.

## 8. Location search that does not require GIS knowledge

### Reproduce the reported layout issue first

The current source and delivered bundle already use native `<dialog>` plus `showModal()`. Before changing positioning, record the served URL, bundle identity, viewport, `dialog.open`, modal state, bounding rectangle and page height before/after opening.

If the user is serving stale `dist` output, establish that through evidence and rebuild it. If CSS/browser behavior breaks the intended modal, fix the actual cause. Do not claim that the current app has no modal or add a second popup implementation over it.

### Primary interaction

Use one compact, labelled location dialog. It should float over the current map without pushing the document below it. Autofocus the search field, provide an explicit close control, support Escape and return focus appropriately.

Primary field label:

> **Find a place, deposit or cell**

Search locally indexed objects, with a small type label beside results:

- Places from `public/basemap/towns.geojson`.
- Named records from `public/snapshot/deposits.geojson`.
- Saved candidates from the actual target list.
- Exact or sensibly prefix-matched cell identifiers from the loaded grid index.

The file paths above identify the reviewed snapshot's sources. At runtime, build deposit, candidate and cell search from the **active adapter/current loaded dataset**, with its model/version identity. In API mode, do not silently read snapshot objects and combine them with API scores. If the active source cannot provide a search category, state that limit or omit that category honestly. The local town GeoJSON may remain shared cartographic context.

Do not show 30,380 options on focus. Show a few useful supported suggestions; cap visible matches and make no-match feedback clear. Do not perform network geocoding or fetch every explanation chunk just to search.

The basemap contains ten towns, including Alice Springs, Darwin, Katherine and Winton outside the snapshot bounding box. They are contextual labels, not proof of model coverage. Default suggestions should be study-relevant; if an out-of-support object appears, label it honestly.

Town label points are not identical to the fixed review/acceptance query coordinates. Preserve the exact Cloncurry `latitude -20.70, longitude 140.50` and Tennant Creek `latitude -19.65, longitude 134.19` examples as clearly named review points. Do not silently replace their coordinates with cartographic town centres.

### Coordinates and unsupported locations

Put raw latitude/longitude under **Enter coordinates**. Keep labels, expected order, decimal examples and useful validation. Never silently swap latitude and longitude, clamp a coordinate or snap it to a nearby valid cell.

Validation order: input syntax and finite numbers; global latitude/longitude bounds; projection through the canonical helper; **membership in the actual served cell index**. A bounding rectangle is an early check, not a substitute for support validation.

Distinguish:

- No matching named object.
- A known location outside model support.
- An invalid coordinate.
- A valid modelled cell whose evidence is still loading.
- A data read failure.

Keep invalid-input feedback in the search surface so users can correct it. A deliberate selection of an outside-support record may close search and show its location, but Inspect must clearly say there is no model score there and must not display the previous cell's score as if it applies.

**Real edge case:** the displayed Starra record refers to `r-473_c174`, outside the serving grid. Preserve the deposit record and report no modelled cell there; do not invent a score.

Implement suggestion keyboard behavior consistently with the W3C combobox pattern: accessible name, expanded state, Arrow navigation, Enter acceptance and Escape dismissal, while preserving ordinary text editing. Do not nest a custom modal inside the native one.

## 9. Rebuild Inspect around one answer

Use the existing canonical explanation object. The first visible portion should contain:

1. **Location:** recognisable name when known, otherwise cell ID; coordinates/ID in secondary copyable detail.
2. **Overall prospectivity:** actual score /100; meaningful percentile or **Zero-score tie**.
3. **Why this score:** one short, actual-data sentence, prioritising a zero or limiting component when relevant.
4. **Four component responses:** Source, Energy, Pathway, Deposition; aligned values and bars on the common 0–1 scale.
5. **Data status:** actual available input count and **Thin coverage: not assessed** when null.

Use whitespace and a few separators instead of boxing every item. Keep the summary readable without scrolling at the target desktop viewport; on smaller screens preserve logical order instead of shrinking text to meet an arbitrary height.

For a verified saved candidate the explanation can say:

> Energy is the weakest component and limits this score.

For a zero-score location it can say:

> Deposition responds at zero, making the combined score zero. This does not prove minerals are absent.

These are wording examples. Bind the actual component names and values; do not hardcode one explanation for all locations. Handle missing components and tied minima correctly.

### Replace confusing disclosures

| Current label | Revised treatment |
|---|---|
| Limiting evidence | Put the main limitation in **Why this score**; retain complete canonical text in **Evidence details**. |
| Criteria and winning inputs | **View input values**; show the two actual criteria per component and which sets the component, including ties. |
| Rank, coverage and expert reference | Separate topics: explain rank beside the score, keep coverage status visible, and give **GA reference** its own secondary disclosure. |

Do not add nested tab bars inside Inspect. Keep specialist disclosures to one level. Keep exact supporting/limiting text and provenance accessible, but avoid repeating full methodology in every selected-cell summary.

The four bars are component responses, not additive shares. Do not use a pie chart, invented importance percentages or SHAP-style contribution claims for this multiplicative baseline. Criteria use their actual normalized units; do not relabel them as conductivity measurements, concentrations or probabilities.

If showing GA's per-cell reference, show its original units separately from E2 /100. Do not calculate a misleading raw difference across these scales or attribute a difference to absent GA component data.

## 10. Keep targets; explain them as candidates

Targets answer the central exploration question: **which locations are worth assessing next?** They are necessary to this product's purpose, but the present saved-run terminology and repetitive prose make them harder to understand.

Use the visible label **Candidates** and explain once:

> High-ranking cells selected for further assessment using the saved distance and spacing rules.

Compact rule summary:

> Saved run · at least 10 km from recorded deposits · at least 20 km apart

Use that wording for the current saved snapshot. In API mode show the actual returned/requested rule and capability, without presenting it as the historical saved run. Preserve existing API-only controls and honest unavailable-service behavior.

Keep the all-commodity 1,069-record reference set in accessible details. Do not imply those distances were computed using just the currently visible IOCG markers. Do not present these as confirmed discoveries, drill sites or personal bookmarks created by the user.

Each compact row needs rank, actual score and a useful location identifier. Show distance and one concise reason in the selected row or secondary line. Full precision, coordinates and source details remain accessible on inspection. Do not repeat the complete target-selection explanation in every row.

One row selection should visibly link the row, true map location and current selection. Preserve list scroll position. Keep an obvious Inspect action or existing Inspect tab, rather than surprising users with an unrelated page. Fit all candidates only through an explicit action; opening the tab should not repeatedly reset the camera.

Do not add active distance sliders, arbitrary spacing filters or “find new targets” controls in saved mode. The restored distance table is a real resource for a later integration, not proof that this workflow works in the current adapter. Wording should say **Dynamic filtering is not enabled in this preview**, not **distance data is missing**.

## 11. Model & data as a visual explanation

This page already has a formula, score distribution, validation table and provenance. Recompose those elements; avoid duplicating them or adding a generic statistics dashboard.

The page should quickly answer four questions:

### What does this map show?

A short description of relative evidence across 5 km cells, with the selected model/version. Keep the global Data snapshot control available and, if useful, link the version to the same source dialog. A data snapshot is a saved data version; a screenshot export is a separate feature and should have a different name if later requested.

### How is the score formed?

Use a compact four-component visual and the existing formula. Each component takes the largest available value among its two normalized inputs divided by 1000, following the existing canonical availability rule; E2 is 100 times the fourth root of the four-component product. When all four required component responses are available, a zero component gives zero E2. If a required component is unavailable, preserve the canonical missing-data result; do not use another component's zero to conceal missingness.

Reuse a genuine selected-cell example or a clearly named saved example with actual values. An optional finite “show how this combines” action can reuse `EvidenceVisuals`; it must not imply causal proof or a new prediction.

### How was it checked?

Use small, readable east/west comparison charts from the existing selected-E2 metrics, with exact numbers available. Separate AUC's 0–1 axis from capture percentage's 0–100 axis. Show the held-out **positive-cell** counts.

Reference rounded values for checking, not hardcoding:

- West: AUC approximately 0.581; capture at 10% area approximately 25.1%; 15 held-out positive cells.
- East: AUC approximately 0.761; capture at 10% area 60.0%; 10 held-out positive cells.

State that these development results informed model selection, AUC is versus unlabelled background, and few positives/geographic differences limit generalisation. Do not invent a single pooled accuracy or turn tie-aware capture into a made-up integer deposit count. Keep the full metric table and exploratory alternatives one level deeper.

### What data and limitations matter?

Keep a concise summary of input availability, unmeasured thin coverage, the workbook's documented but unconfirmed GDA94 datum assumption, and saved-data status. Move the detailed count reconciliation, hashes, full criteria table and source history into clear disclosures.

Retain the existing explanation of the many zero-score cells. A small distribution visual is useful; four equally prominent cards for 30,380 /25 /28 /27 are not the best first explanation for a newcomer. Let detailed counts remain discoverable with clear units.

## 12. A calmer Analyst preview

The current analyst already has ten prepared scenarios, suggested questions, data-bound responses, source disclosures and visual components. Improve the hierarchy and interaction instead of replacing the deterministic resolver with a fake intelligent assistant.

### Panel structure

- Compact header: **Analyst · Prepared demo**.
- One clear statement in snapshot mode: **Prepared answers from saved project results. Live AI is not connected.** In API mode identify the active local API source instead, preserving the resolver's capability restrictions. Keep the prepared-demo state visible without repeating a long disclaimer in every message.
- One small context chip identifying the selected cell, with a clear way to use/clear it. Clearing chat context must not secretly clear map selection.
- A readable conversation body, one composer, and an accessible **Examples (10)** picker.
- Keep a few existing task suggestions prominent. Prefer labels such as **Explain Cloncurry**, **Show five candidates**, **Model checks**. Do not call a fixed-location response “Explain this cell” unless it actually uses the selected cell.

Choose a prepared question directly by clicking it; users should not need to memorise exact phrasing. Typed text may continue to use documented exact aliases, with a truthful fallback for unsupported questions. Do not silently keyword-route a different question into an unrelated canned answer.

### Answer hierarchy

1. Short direct answer with the actual answered location/context.
2. One relevant evidence visual or compact list.
3. One primary action, such as **Show on map**.
4. **Evidence & limitations** disclosure for exact fields, source paths, version and full caveats.

Keep a material limitation near the claim it limits. For example, a five-candidate answer must visibly identify the saved run, and a coverage answer must say coverage is not assessed. Move repeated implementation metadata into details; do not bury scientific uncertainty.

Preserve immutable answer context. Selecting a new map cell must not rewrite an old answer or make it appear to describe the new cell. Provide a new question action when the user wants an answer for changed context.

### Motion

Use short, optional animation only to explain something real: a selected marker being located, component bars revealed with unchanged printed values, or the zero component limiting the product. Keep axes and values stable. Avoid artificial typing, “thinking” theatrics, orbiting globes, continuous pulses and decorative geological flows.

Respect reduced motion in CSS and map/JavaScript transitions. Provide a stop/replay control for a longer explanation and cancel it when its context changes. Animation is supplementary; the static state must communicate the same result.

### Preserve all ten scenario boundaries

| Scenario | Required truthful behavior |
|---|---|
| Cloncurry score and why | Exact acceptance coordinates; actual score, percentile and canonical evidence. |
| Five candidates | Actual saved ranks, coordinates, scores and distance/spacing rules; not a fresh dynamic search. |
| Model performance | Actual east/west spatial metrics and held-out positive-cell counts. |
| Regional comparison | Say unavailable until explicit regions and aggregate tools exist. Two point scores are not regional analysis. |
| Strongest Tennant Creek evidence | Actual component/criterion response and ties; no invented additive contribution. |
| Drill holes | No drilling dataset; do not answer zero holes. |
| Today's copper price | Outside connected project data; no guessed price. |
| Reliability / thin coverage | Actual input availability; `thin_coverage: null` means not assessed, not low/high confidence. |
| GA comparison | Actual reference values and separate units; no invented explanation of a component gap. |
| Probability of a 10 Mt deposit | Do not infer probability or tonnage from a relative ranking. |

Report **scripted UI behavior**, **data-binding checks** and **future live-analyst acceptance** separately. A truthful unavailable demo response is not delivery of the missing capability, and ten scripted replies do not establish unseen-question or prompt-injection robustness.

## 13. Help and responsive operation

Help should be a short task guide with links back into the app: find a place, select a cell, read why, browse candidates. Keep the glossary searchable/scannable on demand. Do not introduce a mandatory tutorial, long first-run tour or wall of introductory geology before someone can use the map.

Preserve keyboard tabs, visible focus, Escape dismissal, labelled controls, announcements of genuine loading/errors, and readable result states. Use actual buttons and form semantics.

Verify at **1440×900**, **1024×768** and **390×844**, adapting the current responsive design. On smaller screens, a panel/drawer may take focus temporarily, but its close/back action and selected location must remain obvious. Avoid horizontal page overflow, nested scroll traps and a composer covered by the keyboard. Keep the map useful rather than preserving desktop controls at unreadable sizes.

Do not assert complete accessibility conformance from a colour calculation or one keyboard pass. Record what was actually checked.

## 14. Existing data with additional value — separate roadmap

Document these options after the required refresh. They are not automatic implementation scope.

| Priority | Useful addition | Current availability and required work |
|---|---|---|
| Next | Compare two locations on demand | Both canonical explanations are already available through the adapter. Show score, four components, limiting evidence and status. Call it a two-cell comparison, not a regional conclusion. |
| Next | Nearest recorded-deposit distance for any inspected cell | The real 30,380-row distance Parquet is restored, but the browser only receives saved-candidate distances. Requires a small audited browser export, or an explicit validated API/adapter extension returning distance for the inspected cell. The existing `/cell` and `/explain` responses do not provide this field. Keep all-commodity provenance and post-score role. |
| Next | Deposit subtype details/filter | Audit Parquet has the source type field and canonical reader maps it to `deposit_type`; current GeoJSON does not export it and capability is false. Verify values, export explicitly and change capability only after validation. Do not infer type from town or coordinates. |
| Later | Individual input-criterion maps | Eight values exist in the serving table and per-cell explanations, but full-grid browser layers expose only score and four components. Export compact audited arrays; do not fetch all explanation chunks on every interaction. Open from input details instead of adding eight toolbar tabs. |
| Later | GA reference map | Per-cell scalar exists; `hasGaGrid` is false. Needs a verified map export, separate units/legend and careful interpretation. GA component maps are not browser-ready in these packages. |
| Later | Dynamic candidate selection, regional comparisons, measured coverage and live analyst | These are actual data/API/model-support workstreams requiring defined contracts and tests. UI polish cannot establish them. |

Do not add a confidence map based on eight available values: every current cell has those eight values, while fractional coverage remains unmeasured. Do not add smoothed prospectivity contours, 3D terrain, drill-hole layers, satellite imagery or deposit-density predictors as decoration.

An optional future presentation can emphasise candidate points with the cell-value surface subdued or hidden. Do not add a new map mode/control for it in this refresh. The required cleaner cell rendering and existing candidate highlights already address the immediate visual problem. If such a presentation is added later, hiding a layer must not imply its cells disappear from the model.

If a later task adds terrain, faults, lithology, roads or imagery, first establish the user question, actual source, licence, dates, CRS, local delivery size and whether it is context or a model input. These source files are not physically supplied as browser-ready layers just because historical inventory documents mention them.

## 15. Code ownership and implementation order

Useful existing anchors:

| Concern | Current files |
|---|---|
| App shell, navigation, search, overlays, panel state | `frontend/src/App.tsx` |
| Grid rendering, selection, basemap, map controls | `frontend/src/map/MapView.tsx`, `frontend/src/map/map.css` |
| Inspect | `frontend/src/components/CellDetails.tsx` |
| Model & data / Help | `frontend/src/components/ModelGuide.tsx` |
| Analyst layout and visuals | `frontend/src/components/AnalystPanel.tsx`, `EvidenceVisuals.tsx`, `styles/analyst.css` |
| Scripted question/data behavior | `frontend/src/analyst/scenarios.ts`, `resolve.ts`, `types.ts`, `analyst.test.ts` |
| Shared styling and icons | `frontend/src/styles/app.css`, `frontend/src/components/Icon.tsx` |
| Scientific adapters and geometry | `frontend/src/data/snapshot.ts`, `api.ts`, `types.ts`, `projection.ts` |
| Regression checks | `frontend/src/tests/data.test.ts`, `frontend/e2e/README.md`, `tests/test_snapshot.py` |

Extract small components for search and Map options if they make the large App file easier to maintain. Do not refactor unrelated scientific modules or rewrite all adapters just to reorganise UI code.

Implement in this order:

1. Establish the running baseline and write a concise issue-to-file plan.
2. Fix selection occlusion, duplicate context/footer, dismissal and search behavior.
3. Apply the visual system and Inspect hierarchy; make layer-versus-overall-score behavior clear.
4. Add bounded appearance controls with the shared scale contract.
5. Refine Candidates, Model & data, Analyst and Help.
6. Perform targeted verification, update documentation and package the actual tested output.

If parallel agents are available, divide nonoverlapping ownership. For example: coordinator owns App/search/integration; one agent owns map rendering and scale definitions; one owns Inspect/Model/Help and shared tokens; one owns Analyst components/styles. Agree on shared types and CSS ownership before edits. Run memory-heavy checks sequentially. A multi-agent process is useful only if it avoids conflicting edits and preserves a consistent design.

## 16. Acceptance checks and handoff

Use the existing lockfile and documented environment. Run `npm run typecheck`, `npm test` and `npm run build` from the frontend after changes. Keep existing data/geometry and scripted-answer tests. Add tests only for meaningful new risks such as local search matching/support validation or palette-scale consistency; do not create a broad suite that merely mirrors styling.

Run applicable Python snapshot checks when export/data behavior changes or the repository gate requires them. Follow repository Ruff instructions for any Python/notebook changes. Do not rerun the full 5 GB raster pipeline for a UI refresh. Report dependency or browser limitations honestly.

### Focused browser checklist

| Check | Evidence needed |
|---|---|
| First-use clarity | Purpose, search, active layer and selection state are visible without opening Help. This is a heuristic review unless actual new users were observed. |
| True selection | At overview and zoomed Tennant Creek, the actual polygon is unchanged and no permanent banner hides nearby deposit dots. |
| Search modal | Opens over the app at desktop/mobile sizes, does not extend page height, receives focus, and supports close/Escape/backdrop/focus return. |
| Local search | Named supported location, exact review point, valid cell ID, no match, malformed input and Starra/outside support all behave truthfully. Search identities and result values belong to the active adapter/version; there is no snapshot fallback inside API search. |
| Map options | Outside click/Escape close it; internal changes work; opening search dismisses it; keyboard focus remains useful. |
| Layer changes | Legend/unit/active component update; overall E2 score remains the same for the selected cell. |
| Palette/background | Map and legend agree; values, ranks, missingness, extent and selection remain unchanged. No stale cached colours. |
| Data states | Valid zero, positive-low, missing, outside support and unknown thin coverage remain distinguishable. Use clearly separated test fixtures for states absent in real data. |
| Candidates | Row and map selection agree; saved order, distances and membership are unchanged; no unsupported dynamic controls. |
| Snapshot | The same source dialog is reachable from Explore and Model & data; exact version and export metadata remain truthful. |
| Analyst | All ten prepared scenarios remain reachable, concise and correctly bound; old answers keep their captured context. |
| Motion | Static values remain usable; replay/stop/cancellation work; reduced-motion path is checked where supported. |
| Responsive/accessibility | No horizontal page overflow, blocked composer, keyboard trap or hidden critical limitation at the three specified viewport sizes. |
| Local operation | No new runtime request for external tiles/fonts/LLM/geocoding; API failure does not silently become snapshot mode. |

Retain exact numerical checks against source data. Known examples include Cloncurry review point `r-451_c175` with score 0, Tennant Creek review point `r-422_c45` with score 0, and saved candidate `r-332_c101` with displayed score approximately 85.0. Load actual values; these checks are not permission to hardcode UI results.

Capture before/after screenshots with the same viewport, active layer and selected cell; record any change in geographic bounds caused by layout. Include the whole workspace, zoomed selection near deposits, open search, Map options, Inspect, Candidates, Analyst and Model & data. Screenshots must be of the real app, not generated mockups.

Check that existing snapshot files, source Parquets, target ordering and model outputs retain their hashes when unchanged. Preserve the original generation manifest and restoration addendum. If an explicitly authorized export changes later, generate a new truthful manifest rather than editing historical provenance to imply a prior run used new inputs.

Write a concise `docs/phases/p3-simplification/UI_SIMPLIFICATION_REVIEW.md` containing:

- What changed and which user task each change improves.
- Before/after screenshots and the actual commands/check outcomes.
- Which reported issues were reproduced and which were not.
- Scientific/data parity and remaining unsupported capabilities.
- A short, prioritised roadmap from Section 14.

Update the living-state portion of `GOAL.md` and append evidence to `WORK_LOG.md` without erasing history. Do not claim model improvement, live AI acceptance, dynamic-target integration or a user study from a UI review.

Deliver the tested source/build or ZIP as appropriate to the execution environment, without dependencies/caches, and give exact local commands. The current static-preview pattern is:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist
```

Verify the command against the delivered folder. For editing, document the existing locked install/dev/build commands and required Node version from `package.json`; do not invent a new CLI workflow.

Finish with the completed UI outcome, verification evidence and material remaining work. Do not ask whether to proceed with routine reversible implementation already requested by the owner.
