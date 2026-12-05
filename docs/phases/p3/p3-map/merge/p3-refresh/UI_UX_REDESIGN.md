# GeoMine UI and UX redesign

Date: 4 December 2026

This refresh makes the geographic workspace and its evidence easier to read, then adds a clearly labelled scripted Analyst demonstration. It uses the previously verified application as its starting point. The original package is preserved separately; the refresh does not replace the scoring model, the stored snapshot, the adapter contract or the working OpenLayers Canvas renderer.

This document records implementation decisions and source-defined dimensions. Actual browser measurements, production screenshots, test results and remaining verification limits belong in [UI_UX_VALIDATION.md](UI_UX_VALIDATION.md). The scripted examples and their exact source fields are documented in [ANALYST_DEMO.md](ANALYST_DEMO.md). The independently restored distance artifact has its own [review](DISTANCE_ARTIFACT_REVIEW.md); restoring it does not enable new target searches in snapshot mode.

## 1. A workspace with one contextual panel

The desktop application now fills the viewport with a compact header and a map-led workspace. Explore, Model & data and Help remain the main destinations. The source-mode badge is an actionable entry to model version, source revision and export details. The study name remains available without an additional introductory hero above the map.

The original stylesheet specified a 76 px header and 61 px layer toolbar. The refreshed values are 56 px and 44 px. The source-defined combined height falls from 137 px to 100 px, before considering the removal of surrounding introductory space. These are CSS measurements, not a claim about an independently measured productivity improvement.

Inspect, Targets and Analyst share one panel on the right. They use one selected cell and the same loaded project context. The tab strip does not create another map instance, change the active layer or request a camera fit. The Analyst remains mounted when hidden so its transcript survives tab changes. Inactive explanations stop optional emphasis.

The map toolbar contains the five quantitative layers, location search and an overlays menu. Deposit records and positive-cell centroids retain separate names and symbols. Actual record counts accompany the overlay controls. Long provenance and model descriptions move to an accessible dialog, a source note or the supporting page instead of occupying permanent map space.

### Responsive structure

| Element | CSS-defined behavior |
| --- | --- |
| Global header | 56 px high; one compact row; sticky on mobile |
| Layer toolbar | 44 px high |
| Desktop contextual panel | 400 px wide |
| Laptop panel at widths up to 1250 px | 344 px wide |
| Intermediate panel from 761–950 px | 326 px wide; layer buttons become a labelled select |
| Mobile layout at widths up to 760 px | Map, legend, map status and shared panel are stacked |
| Actual mobile map stage | 380 px high, separate from toolbar and legend |
| Mobile legend | An in-flow row below the canvas, never an overlay over the map |
| Map status row | 26 px high |
| Desktop legend | 236 px wide in the lower map corner; 210 px at intermediate widths |
| Target row | Minimum 72 px on desktop, 74 px on mobile; selected details expand separately |
| Mobile contextual panel | 690 px preferred height, constrained by viewport rules, with internal content scrolling |

The narrow-screen layer select has a visible selected value and an accessible “Map layer” label. The mobile map is not reduced to make room for the legend. Attribution stays inside the bottom of the actual map, while the legend and workspace attribution occupy their own rows.

## 2. A consistent, restrained visual system

The interface uses white working surfaces, a pale cool workspace, dark text and teal actions. Copper identifies deposit records. The quantitative map ramp remains separate from interface selection styling. A dark selection outline with a white halo and “Selected cell” label makes location visible against both neutral and positive cells.

| Token | Value | Role |
| --- | --- | --- |
| `--surface` | `#ffffff` | Panels, controls and reading surfaces |
| `--workspace` | `#f3f5f7` | Quiet surrounding surface |
| `--text` | `#182a35` | Primary text |
| `--text-secondary` | `#485d6a` | Supporting labels and provenance |
| `--border` | `#ccd5db` | Dividers and control boundaries |
| `--accent` | `#0d6f68` | Active controls, links and visible focus |
| `--accent-foreground` | `#ffffff` | Text on accent buttons |
| `--accent-soft` | `#e8f3f1` | Selected layer background |
| `--copper` | `#9e4f2e` | Deposit-related accents |
| `--radius` | `8px` | Standard control/surface radius |

The base font is 16 px. General explanatory paragraphs use 14 px with approximately 1.55 line height; compact evidence uses 13–14 px, and secondary labels use 12–13 px. The selected score is 32 px, with 24 px primary page headings. The font stack uses locally available UI fonts; no external font request is introduced.

Essential legend values, zero/missing labels, target reasons and distance units, source text, criterion labels and demo badges have a 12 px floor in the refreshed styles. Space is recovered through hierarchy, shorter copy, alignment and progressive disclosure. Important uncertainty remains adjacent to its result.

The reviewer calculated contrast from the design tokens: primary text on white 14.77:1, secondary text on white 6.89:1, secondary text on workspace 6.30:1, accent on white 6.02:1 and copper on workspace 5.32:1. These calculations concern those specific pairs; browser checks of actual elements and any remaining exceptions are recorded separately in the validation document. They are not a claim of complete WCAG conformance.

## 3. Inspect: conclusion, evidence, then detail

The inspector begins with the selected location and cell ID, followed by the score and rank context. A short conclusion identifies an actual zero component or the weakest available component. Missing components take precedence over a zero or weakest-component explanation, so incomplete data cannot be presented as a complete explanation of the product.

Four aligned bars show Source, Energy, Pathway and Deposition on a common 0–1 scale. Their exact formatted values are printed beside the bars. These are component responses; the interface does not portray them as additive contributions or percentages of the final score. Criteria and tied winning inputs remain available in a disclosure below the summary.

Evidence availability and thin-coverage status follow the bars. Availability is a count of supplied criterion values, not a cell-coverage fraction or confidence estimate. Current null thin coverage is labelled **Not assessed**. The zero-score tie retains its explicit interpretation rather than presenting its average-rank percentile as moderate prospectivity.

The remainder of the panel contains canonical supporting and limiting evidence, raw criterion values and winners, rank/coverage context and the separate GA reference when available. A compact **Ask about this cell — Demo** action opens the shared Analyst tab without changing the geographic selection.

The coordinator reported that the desktop browser slice showed the score, all four bars and coverage in the first view. The final screenshots and exact measured bounds are assigned to the validation record; this design document does not substitute source inspection for browser verification.

## 4. Targets: compare rows, expand the selected result

Targets now use aligned rank, cell, score and distance columns. One short reason is derived from the actual strongest component responses. Selecting a row links that result to the existing map polygon and selection state, while keeping the Targets tab visible for comparison. The selected row exposes full coordinates, its faithful saved reason and an **Inspect evidence** action.

The snapshot header states the saved run's 10 km exclusion and 20 km spacing. The source note explains that distances refer to the source producer's full coordinate-valid workbook deposit set across commodities, not the IOCG markers currently visible on the map. Existing rank and distance values are retained. The snapshot wording is:

> This snapshot preserves the verified saved run. New target searches require a connected, validated API.

Filtering to the current view preserves the stored ranks. An empty subset is a valid state. The in-view footer distinguishes saved-run filtering from ranks returned by a connected API. Dynamic controls continue to depend on adapter capabilities; this refresh does not enable a new local target-ranking implementation.

The coordinator's desktop browser check reported eight complete unselected target rows visible in the refreshed panel. Final evidence, including selected-row expansion and laptop/mobile behavior, belongs in the validation record.

## 5. Model & data and Help

Model & data leads with the selected E2 model, its version and actual counts. The maximum-within-component rule and geometric-mean formula sit beside the actual zero/nonzero distribution. The east/west E2 development results follow early in the page, with AUC versus background and area capture clearly labelled.

The development-selection caveat stays adjacent to the metrics. Exploratory alternatives and the GA reference occupy a separate disclosure. Coverage assumptions, the unconfirmed workbook datum, source versions, full source inventory and limitations remain accessible below. Target-source wording follows the current serving capability; saved-run parameters are not presented as the parameters of every API request.

Help is a four-step route from selecting a location to reading limiting evidence, changing a layer and comparing a target. A shared glossary explains the four components and important terms. `frontend/src/data/glossary.ts` supplies the inspector, Help and prepared Analyst with the same labels, descriptions and criterion rules:

| Component | Shared criterion rule |
| --- | --- |
| Source | `max(S6, S2) / 1000` |
| Energy | `max(D3, D1a) / 1000` |
| Pathway | `max(P3, P4) / 1000` |
| Deposition | `max(T1b1, T1c4) / 1000` |

The glossary also distinguishes a cell from a deposit, unlabelled cells from confirmed negatives, valid zero from missing data, and a geological ranking from a probability or tonnage estimate.

## 6. Scripted Analyst and purposeful motion

The Analyst is introduced after the main workspace hierarchy. Its persistent disclosure says that it is a demo using prepared examples and saved project results, with no live AI connection. A typed registry owns ten example questions and explicit aliases. Unsupported text receives a fixed unsupported response; it does not trigger keyword-based guessing or a simulated model request.

Answers bind values to existing adapter responses, metadata or verified saved targets. Each response retains its original selection/version context when the user later selects another cell. Map actions are limited to selecting a verified location, showing supplied targets or opening model evidence. The panel never executes arbitrary map commands from text.

Small evidence visuals use fixed numerical values: component bars, the product rule, maximum-of-two criteria, labelled validation quantities and availability states. Replay invokes a finite emphasis sequence with a stop control. It does not count scores through values the model never produced. Unknown regional summaries, drilling counts, current prices, validated thin-coverage confidence and orebody probability remain explicit unavailable or unsupported states.

The map moves only for an explicit location action or one requested fit of the five saved targets. The target overlay is separate from the large cell source. Its small true-location dots retain exact coordinates; short leaders connect them to alternately offset numbered badges so neighbouring ranks remain readable. This offset changes the annotation only, never a target location. The OpenLayers path checks reduced motion and cancels camera animation on user interaction. CSS also respects reduced motion; explanatory sequences stop when the active panel or selected cell changes. General button transitions are approximately 140 ms, and the requested target fit uses a 360 ms duration when motion is permitted. There is no automatic tour or continuing decorative map animation.

## 7. Renderer, data and accessibility boundaries

The refresh retains OpenLayers Canvas and the shared geometry for all 30,380 real 5 km cells. It does not install a second renderer or reprocess rasters. Basemap land, boundaries and town labels remain local. Layer changes reuse geometry and update scalar styling while preserving selection and view. The local quantitative ramp and separate zero/missing states remain intact.

Existing snapshot and API adapters retain their roles. Canonical lookup/explanation consistency checks and cancellation protect selection from stale requests. An API failure remains visible in API mode; there is no silent switch to snapshot data. Numerical formatting is presentation-only.

Keyboard support includes a skip link, labelled form controls, visible focus outlines, native dialogs/disclosures and an arrow-key/Home/End tab strip with linked tab panels. Exact values and text summaries accompany bars, colour and map highlights. Zoom and reset controls use 44 px hit heights; some compact desktop controls are smaller. This design target is not a blanket touch-target or accessibility conformance claim. Browser keyboard, focus, clipping, reduced-motion and offline checks are reported in the validation document.

No external fonts, model requests, telemetry or remote basemap requests are added by the refresh. No new package dependency was introduced for the presentation work.

## 8. Source map and records

| File or directory | Responsibility |
| --- | --- |
| `frontend/src/App.tsx` | Workspace shell, shared state, layers, target list, dialogs, mode-aware copy and panel integration |
| `frontend/src/styles/app.css` | Tokens, layout, typography, responsive behavior and focus/motion rules |
| `frontend/src/components/CellDetails.tsx` | Readable cell summary, component evidence, coverage and progressive detail |
| `frontend/src/components/ModelGuide.tsx` | Compact Model & data and Help pages |
| `frontend/src/components/Icon.tsx` | Local SVG interface icons and brand mark |
| `frontend/src/data/glossary.ts` | Shared component descriptions, criterion rules and terms |
| `frontend/src/components/AnalystPanel.tsx` | Persistent transcript, context, examples, composer and typed action callbacks |
| `frontend/src/components/EvidenceVisuals.tsx` | Fixed-value evidence visuals and optional replay |
| `frontend/src/analyst/` | Scenario registry, resolver, typed replies and focused regression tests |
| `frontend/src/styles/analyst.css` | Analyst surfaces, scrolling and reduced-motion treatment |
| `frontend/src/map/MapView.tsx` and `map.css` | Existing Canvas map with clearer controls, selection and explicit target highlights |
| `docs/phases/p3-refresh/UI_UX_VALIDATION.md` | Final observed acceptance evidence, screenshots, commands and limits |

Before/after production captures are recorded under `screenshots/`, including `before-desktop.jpg` and `after-desktop.jpg`, with laptop/mobile and task-specific captures listed by the validation report. These are actual application captures, not generated mockups.

The UI workstream ran `npm run typecheck` and `npm run build` successfully. The production build transformed 306 modules at this handoff. The final full test run, source parity, clean-package build and browser acceptance are owned by the coordinator and recorded in the corresponding validation documents. This document makes no claim that a live API, Docker service, live model or user study was exercised.

## 9. Design references

The following primary references were inspected on 4 December 2026. They informed interaction patterns and visual hierarchy; they are not evidence of model quality or geological validity. No product branding, proprietary map asset or copied dashboard template was imported.

| Reference | Decision informed |
| --- | --- |
| [Felt: tour the interface](https://help.felt.com/getting-started/tour-the-interface) | Keep the map prominent, make layers discoverable and use contextual information surfaces |
| [Felt: AI assistant](https://help.felt.com/felt-ai/ai-assistant) | Place conversational help alongside map context; this project independently labels its scripted capability boundary |
| [CARTO: map interactions](https://docs.carto.com/carto-user-manual/maps/interactions) | Make selection, inspection and map actions explicit and related |
| [CARTO: AI agents](https://docs.carto.com/carto-user-manual/ai-agents) | Keep data context and supported actions visible in the analyst workflow |
| [Seequent Central: visualisation](https://help.seequent.com/Central/en-GB/Content/guides/visualisation.htm) | Prioritise the geological working view and nearby evidence controls |
| [Carbon: typography style strategies](https://www.carbondesignsystem.com/building-blocks/foundations/typography/style-strategies) | Use distinct type roles and efficient but readable information density |
| [Carbon: motion](https://www.carbondesignsystem.com/building-blocks/foundations/motion/overview) | Use restrained functional motion that confirms actions and explains relationships |

OpenLayers methods were checked against the installed package while implementing fit, selection and cancellation. The project brief also points to the [OpenLayers View API](https://openlayers.org/en/latest/apidoc/module-ol_View-View.html), [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [W3C interaction-animation guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html). The implemented reduced-motion requirement is useful independently of the Level AAA criterion; it does not establish complete conformance.
