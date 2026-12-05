GeoMine V3 — Inspect clarity, Analyst polish, and map usability
How to use this prompt
Give this entire file to the coding agent in the current GeoMine workspace. Use the supplied geomine-ui-simplification-v2(1).zip as the reviewed baseline if there is no newer local implementation. This is a focused implementation brief. Complete the changes, run the relevant checks, and deliver a locally runnable result with a concise review report.

The user is satisfied with the overall V2 design. The highest priority is making Inspect easier to understand at a glance. Preserve the current visual identity and working application. Improve Analyst only where specified below, plus the related map controls, selection visibility, copy/search interaction, and active-layer tutorial.

This brief was prepared on 4 December 2026 from the supplied V2 source, bundled documentation, snapshot data, and screenshots, with primary-source UX research. It is a source and screenshot review, not a claim that a fresh browser run or test suite was executed during preparation. Reproduce the interaction problems locally before and after your implementation.

1. Outcome and scope
A first-time user selecting a cell should be able to answer these questions without reading a wall of text:

Which cell am I looking at?
What is its overall score, and what does that number represent?
Which component limits the score?
What information is available, and what remains unassessed?
Where can I inspect the inputs or ask for a prepared explanation?
Preserve Explore navigation, Model & data, Help, Candidates, the existing palette options, basemaps, snapshot/API adapter contract, and scientific calculations. Do not redesign those areas, add new datasets, retrain anything, introduce a live LLM, or deploy the app. Keep the existing offline/local workflow.

The permitted changes are:

Inspect layout, text hierarchy, information controls, and detail surfaces.
A deterministic explanation shortcut for the currently inspected cell.
Analyst presentation, its example picker, user marker, and panel width while active.
Copy-to-search interoperability.
Selected-cell visibility, map-control arrangement, and Analyst map focusing.
A short, explicitly launched tutorial for the active map layer.
Tests, documentation, and narrowly necessary shared helpers for these changes.
Do not turn this into a general design-system migration. Reuse the current React, TypeScript, OpenLayers, icon, numeric-formatting, and data-adapter infrastructure. Research references below are patterns to learn from, not an instruction to install multiple UI libraries.

2. Read the implementation before editing
Read repository instructions and the current goal/work log. Inspect the following files; paths refer to the reviewed V2 root:

Area	Starting points	What to establish
Inspect	frontend/src/components/CellDetails.tsx, evidence-format.ts	Current hierarchy, availability rules, safe value formatting, copy payload, optional details.
Existing visual explanations	frontend/src/components/EvidenceVisuals.tsx	Reuse component/criterion visuals without inheriting scenario-specific wording.
Analyst	frontend/src/components/AnalystPanel.tsx, frontend/src/analyst/resolve.ts, scenarios.ts, types.ts	Prepared-question contract, context freezing, actions, evidence payloads.
App state	frontend/src/App.tsx	Selected cell, active layer, data identity, panel changes, one-shot map actions.
Search	frontend/src/components/SearchDialog.tsx, frontend/src/search/localSearch.ts	Existing modal, local place/ID search, coordinate validation, source boundaries.
Map	frontend/src/map/MapView.tsx, map.css, scales.ts, displayPreferences.ts	Actual selection style/layer order, view projection, dynamic scale, resize handling.
Styles	frontend/src/styles/app.css, analyst.css, search.css	Existing tokens, panel sizing, responsive rules, focus and motion rules.
Data	frontend/src/data/types.ts, adapters, frontend/public/snapshot/	Canonical explanation structure and capabilities; do not modify snapshot contents.
Prior verification	docs/phases/p3-simplification/UI_SIMPLIFICATION_REVIEW.md, existing data-usage/parity records	What V2 already fixed and what was actually tested.
The reviewed source contains these useful facts:

Inspect currently exposes eight inputs in a long sidebar expansion. Evidence details mixes calculation, favorable/limiting evidence, glossary, exact values, provenance, and limitations.
Copy already writes a three-line report and already provides “Copied” feedback. Find location does not understand that report format. Fix the round trip; do not describe Copy feedback as a new capability.
The current Inspect action only opens Analyst. Analyst can retain a previously cleared selection context. Renaming that action requires a real, explicit selected-cell request.
Examples currently appear above the Analyst transcript in this ZIP. The requested V3 position is below the composer. Relocate the control; do not leave duplicates.
The selected-cell geometry persists through zoom in source. Its fixed dark stroke can be hard to distinguish on dark cells, and the true cell is tiny at regional extent. Investigate contrast and screen size before claiming that zoom deletes selection.
V2 already removed the large filled selection banner and repaired map-options dismissal. Preserve those fixes.
All 30,380 snapshot explanations have eight finite criterion values and thin_coverage: null. The repeated availability state is consistent with this dataset. Keep its actual eligibility checks; do not hardcode the observed count.
MapView already observes container resizing. Preserve that machinery when changing Analyst width.
If local code differs, map these requirements to the actual implementation and record the difference. Do not replace newer code with the ZIP wholesale.

3. Design rules for this iteration
Use a clear reading order, strong headings, consistent alignment, and restrained spacing. Make importance visible through typography and grouping, rather than adding a separate card around every sentence.

Use the existing palette and type family. A suitable starting hierarchy is a 30–36 px score, 16–18 px selection title, 14–16 px body/section labels, and 12–13 px secondary metadata, adjusted to the existing scale. Never solve overflow by shrinking scientific text into unreadable captions. Keep a steady spacing rhythm, with a larger gap between sections than between a heading and its content.

Every number needs a nearby label or a clearly shared scale. Align comparable values and use tabular numerals. Use color plus text/shape for states. Do not rely on green to imply confidence, red to imply geological absence, or a decorative gradient to imply uncertainty.

Separate three kinds of content:

Content	Default presentation
A result needed to understand this cell	Visible immediately.
A definition or explanation of a familiar control	Accessible information popover or concise help.
Detailed inputs, provenance, exact precision, and background	Deliberate detail surface or clearly labelled disclosure.
Do not hide material qualifications merely to meet a word budget. Keep a brief visible cue for incomplete data, zero-score ties, unassessed coverage, demo/saved answers, and separate GA units when relevant. Put the longer explanation behind the cue.

Use modest transitions only when they clarify a state change. Respect reduced motion. No looping animation, fake thinking delay, decorative shimmer, or automatic map movement on ordinary tab/layer changes.

4. Rebuild Inspect around six clear sections
The standard Inspect view should follow this order:

Order	Section	Visible content
1	Cell identity	Place name if available; cell ID and centre coordinates; Copy; compact 5 km cell metadata.
2	Explanation shortcut	A clearly labelled Explain this cell action with a small Demo indicator, directly below coordinates.
3	Overall result	Dominant E2 score / 100; secondary percentile or appropriate zero/missing state; brief meaning cue and an information button.
4	Why this score	One accurate conclusion, followed by four labelled component bars on a shared 0–1 scale.
5	Data status	A compact input-availability and coverage-assessment row.
6	Further detail	Three visually distinct rows: Input values, Evidence details, and GA expert reference. Each has a useful preview.
Avoid repeating “Why this score” in multiple nearby blocks. Keep the selection header and score visibly separate without creating a tall stack of bordered cards. Start with ordinary document flow; do not make a tall header permanently sticky and reduce the reading space further.

At a typical 1440 × 900 desktop viewport, aim to show the identity, action, overall result, four components, and compact status without needing to scroll. The optional detail rows may continue below. At shorter heights, let the panel scroll naturally. Never hide warnings or shrink text to force this target.

4.1 Overall result and its information control
Keep the label Overall prospectivity score, the actual score, the scale, and the model identity easy to associate. Preserve the distinction between the overall E2 score and whichever component is currently painted on the map.

Move the long percentile definition into an information control beside the relevant label. It must work by click, keyboard, and touch; hover alone is insufficient. Give it a descriptive accessible name such as About score and percentile. Escape and outside click should dismiss it, and focus should return appropriately. Use a short popover for this text, not the large input-values dialog.

A concise visible interpretation such as Relative evidence ranking should remain. In the information content explain that the percentile is an average rank over the serving grid and that neither measure is a discovery probability.

Special states remain prominent:

Zero: show the actual zero score and Zero-score tie; explain the zero-response component briefly. Do not present the zero group’s roughly 46th-percentile average rank as moderate geological favorability.
Incomplete: preserve canonical missing-data precedence and an explicit unavailable/incomplete state. Do not substitute zero.
Tiny positive: preserve safe formatting such as <0.001. Do not round a positive component to 0.000 and then call it zero.
Ties: preserve all tied limiting components when explaining the score.
4.2 Why this score and component evidence
Use one plain-language conclusion derived from actual structured values. For example, the supplied cell r-335_c41 has an approximately 33.1 E2 score, with Source 0.333, Energy 0.382, Pathway 0.333, and Deposition about 0.282. Its conclusion can identify Deposition as the lowest component. These are review examples, never hardcoded UI values.

Render four compact, consistently spaced rows. Each includes the component icon and name, actual value, a quiet bar using the shared 0–1 domain, and a small Lowest/tie marker where appropriate. Distinguish the currently displayed map layer from the lowest component; those are different states.

Do not create a second chart repeating the same four values. If a component row changes the map layer, preserve that existing behavior and visibly identify the active row. A short Map: Deposition · 0–1 cue is enough where needed; remove repeated explanatory paragraphs about layer switching.

The lowest component helps explain the geometric-mean calculation. It is not an additive attribution or a causal percentage. Do not add “contributes 40%” claims, SHAP-like bars, or invented geological interpretation.

4.3 Compact, honest data status
Replace the current three-line block and standing paragraph with a compact layout, for example two labelled values on one row where space permits:

Inputs: 8/8 available
Thin coverage: Not assessed with an information control.
Compute availability using the existing coverage flag, missing-criteria membership, and finite-value rules. Eight numeric values alone are not sufficient if the source marks one ineligible or missing. Keep the denominator tied to the eligible criteria.

Explain in the information content that having an input value does not measure the fraction of a cell covered or establish confidence. If later data genuinely reports missing inputs or assessed thin coverage, show the relevant warning and names. Do not manufacture differences between cells for visual variety.

5. Make the three detail controls useful before and after opening
Use text hierarchy and aligned preview values so these rows no longer look like three interchangeable text dumps.

Control	Collapsed preview	Expanded presentation
Input values	Actual number available and 4 components when applicable	A wider visual detail dialog with one component at a time.
Evidence details	Calculation, sources & limitations or another truthful concise description	Distinct groups with short summaries and optional technical detail.
GA expert reference	Actual value, e.g. 0.2267, plus GA units / Separate scale	Short interpretation and a compact source record.
5.1 Input values: a focused visual detail window
Open a wider floating dialog rather than adding another tall region to the narrow sidebar. Start around 600 px wide, bounded by viewport padding and roughly 75–80% of viewport height. Use the existing accessible dialog approach where possible. On mobile, use a suitably sized sheet/dialog with one scrolling body.

Include the selected cell identity, a meaningful title, and a visible Close button. Manage initial focus, Tab/Shift+Tab, Escape, backdrop dismissal, and focus return correctly. For a modal dialog, background content must be inert. Do not call it a tooltip or rely on hover to keep it open.

Inside, use four clear component selectors. Select the active map component initially; when viewing overall Prospectivity, prefer the limiting component, with deterministic tie handling. Changing this detail selector should not silently change the map layer.

For the selected component show:

The two real input names and their common criterion scale, normally 0–1000.
Two comparable horizontal bars with actual numeric labels; preserve missing/zero/tiny-positive distinctions.
A clear marker for the winning input, including all tied maxima.
A compact visual calculation: maximum input, division by 1000, resulting component on its 0–1 scale.
An optional exact-values/source record for technical precision.
Reuse or adapt CriteriaMaximum from EvidenceVisuals.tsx if appropriate. Its current selector label, Strongest tied component, is specific to an Analyst scenario; use a neutral Component label here. Audit eligibility and missing-value handling before reusing it. Share the required visual styles intentionally instead of pulling unrelated Analyst layout rules into Inspect.

Do not display all eight long descriptions simultaneously by default. Do not use stacked contribution bars: the component selects a maximum, it does not add the two inputs. Four components then combine by a geometric mean, not a sum.

5.2 Evidence details: grouped information, not a paragraph inventory
Use one primary disclosure with clear internal headings and no more than one subordinate disclosure level. Prefer a few meaningful groups over an accordion around every paragraph.

The open view should offer:

Supporting and limiting evidence: short, separately labelled summaries from actual fields; avoid repeating the main four-bar chart and main conclusion verbatim.
Calculation and exact values: an optional compact formula/value presentation, including exceptional small-positive or tied cases.
Sources and limitations: a short list of material limitations plus a label/value source record. Technical IDs, paths, full canonical prose, and coordinate-system details belong in optional technical detail.
Place short component definitions behind a secondary Component meanings control only if they are not already available nearby. Do not repeat four long glossary definitions on every selection.

Keep the full canonical explanation accessible for audit. The presentation layer may reorganize it, but must not rewrite its stored values or erase its qualifications. Build summaries from structured fields and stable scenario/capability rules. Do not use an LLM, brittle paragraph indexes, or “take the first two sentences” logic to decide which scientific cautions survive.

5.3 GA expert reference: expose the number, preserve its meaning
Show the actual GA reference value in the collapsed row, right-aligned beside the label. For the screenshot example, GA expert reference · 0.2267 · GA units communicates more than an unlabeled arrow. Populate it from the selected cell; do not reuse that example for other cells.

The expanded view should contain one short explanation of the separate scale and a source record naming the original GA layer/aggregation where provided. Do not repeat the same units warning in several paragraphs.

If unavailable, show Unavailable, not zero. Never multiply the value by 100 to imitate E2, subtract it from E2, place both on a shared quantitative axis, or claim a component-level explanation for the difference when that capability does not exist.

6. Make “Explain this cell” fulfil its promise
Place this action directly below the coordinates. On activation, open Analyst, apply its wider layout, and generate a deterministic prepared explanation from the selected cell’s existing canonical explanation and active metadata. Keep the Demo/prepared-result indication. No live language model is required.

Pass an explicit request containing a unique request ID, selected cell ID, and current source/model identity. Resolve it through the existing adapter, or reuse the already validated explanation for precisely that identity. Do not merely open Analyst, depend on its previous useSelection state, or set React state and immediately read a stale closure.

This action must re-establish the requested cell context even after the user previously cleared Analyst context. Freeze the resulting answer’s data identity and answered cell. Later selection changes must not mutate earlier replies.

Keep the existing ten prepared acceptance questions and their defined behavior. This selected-cell shortcut is a separate, bounded capability; do not redirect it to the fixed Cloncurry/Tennant Creek examples or imply arbitrary free-form AI support.

Use the safe shared numerical presentation. The current resolve.ts positive-minimum conclusion uses fixed decimal formatting in places; reusing it for arbitrary selected cells can turn a tiny positive into 0.000. Preserve the existing Inspect safeguards for positive, zero, missing, and tied cases in this new path. A legitimate unavailable score needs an honest unavailable explanation, not an invented result or a generic success message.

Opening Analyst should not automatically move the map. Its explicit Show on map action handles focusing.

7. Repair Copy → Find location as one interaction
The existing copied form is:

<cell_id>
Cell centre (WGS84): <full-precision latitude>, <full-precision longitude>
Model: <model_version>
Create a shared, deliberately bounded serializer/parser contract. Preserve or explicitly support this existing report format as well as the existing bare cell-ID and coordinate entry workflows. The easiest useful outcome is that copying a cell and pasting directly into the main Find location input resolves that same active-grid cell.

A single-line HTML input can strip line breaks during paste. Handle raw clipboard text/plain in the paste event or deliberately support the exact flattened app-generated format. Unit-testing a multiline parser alone is insufficient.

Validate all fields that are present:

The cell ID exists in the active grid.
Coordinates are finite and use the declared latitude/longitude order.
The copied coordinates resolve to the same cell, using existing projection/grid logic.
The model/source identity is compatible. If the model differs, explain this and require an explicit decision to locate the cell in the current model; do not silently imply a historical score has been reproduced.
Conflicting fields, malformed input, and out-of-study-area coordinates produce clear local feedback.
Do not extract the first arbitrary ID from unrelated pasted prose, swap latitude and longitude heuristically, clamp coordinates into the footprint, or bypass API/snapshot availability boundaries. Preserve the existing separate coordinate fields and source guards.

Keep the already working Copied feedback, announce success only after clipboard success, reset it after a short interval or selection change, and handle clipboard failure honestly. Avoid adding a new menu of copy formats unless testing shows a real need.

8. Analyst: more reading room and less repetition
8.1 Apply the wider layout only while Analyst is active
On wide desktops, start near 60% map / 40% Analyst, with reasonable panel min/max widths, then verify using real answer content. At 1440 px this suggests approximately 576 px for Analyst; do not treat that as a fixed width on every screen.

Inspect and Candidates must retain their existing widths and layouts. At narrower widths, use the existing responsive panel/sheet approach rather than forcing a cramped side-by-side layout. Test 1440, 1280, 1024, and mobile widths.

Resize the existing map instance. Preserve its selected cell, active layer, centre, and resolution unless an explicit map-focus action is requested. A width change naturally changes the geographic extent visible; do not force a new extent or remount the map just to preserve old bounds. Preserve the existing ResizeObserver/updateSize behavior.

8.2 Put examples below the question field
The V2 ZIP currently renders example controls above the transcript. Move to one compact Examples control directly below the composer, as requested. Do not keep a second control at the top.

Open the list upward in a bounded, dismissible surface when desktop space permits; use a suitable dialog/sheet on mobile. Keep all ten prepared questions discoverable without rendering ten large buttons permanently. Preserve the current accepted aliases and unsupported-question response.

Use a clear prompt such as Choose an example or ask about the selected cell, but only advertise forms the deterministic implementation actually supports. Do not imply a general-purpose chatbot. The selected-cell button may provide a known supported phrase/action without broadening arbitrary natural-language matching.

8.3 Give each answer a simple structure
Use this order: concise answer heading, relevant result/visual, short interpretation, material caveat if applicable, primary action, optional evidence detail.

Add a small user glyph beside the existing You label using the current SVG icon system. Preserve the readable label. Do not introduce an avatar service, account UI, or large decorative portrait.

Keep relevant existing diagrams and charts. Do not replace a useful diagram with a longer paragraph. Preserve frozen answers and label a context mismatch concisely when an answer refers to a different cell from the current selection.

8.4 Reorganize “Evidence & limitations”
Use one primary disclosure, optionally with a truthful preview such as source count or availability state. Its content needs three distinct groups:

Group	Content
Evidence used	The actual result fields and source names that support this answer, using a small table or existing visual.
Limits for this answer	Only the material scenario-specific limitations, written concisely.
Source record	Data mode, model version, answered cell, export/revision information; technical paths and full canonical text behind one further technical control if necessary.
Do not repeat the same five targets in the answer text, visual, and a second long prose list. Keep a compact exact-value table in detail when needed for audit. Preserve all original evidence in an accessible detailed form.

Do not keep extending the existing positional paragraph-slicing approach. Introduce a small typed presentation model or explicit scenario-based selectors, preserving canonical reply payloads. Important warnings must not disappear because an array order changed.

Keep brief visible cues where material: Saved result, Coverage not assessed, Separate GA scale, Comparison unavailable, or Relative ranking. Place general project background in the source detail rather than repeating it in every response.

9. Map changes: visibility, controls, and deliberate focusing
9.1 Keep a selected cell visible without obscuring evidence
Reproduce the reported issue across all existing palettes, regional extent, normal inspection zoom, and closer zoom. Test against very light, dark, zero-response, and unavailable backgrounds where such states exist.

Use a robust outline with contrast against both light and dark fills, such as a dark stroke with a light halo, with carefully tested widths. Adapt to palette/background if needed; changing one dark blue to another dark blue is not a sufficient fix. The reviewed selection already has two strokes, so improve and verify that implementation instead of adding a redundant identical layer.

When the true 5 km cell becomes only a few screen pixels at regional extent, a small screen-space locator or corner marker can make its position discoverable. It must be distinguishable from the actual cell boundary. Remove or reduce that locator when the polygon itself is large enough to see.

Preserve the real geometry and data. Do not enlarge the analysis cell, add an opaque fill, restore the large Selected cell banner, cover deposit markers, or move the selection above every map overlay. Retain the intentional z-order that keeps geological/location markers readable.

Do not automatically zoom on every cell click, layer switch, palette change, or panel change. Keep normal exploration stable. Use explicit location/focus actions for deliberate movement.

9.2 Reorganize controls to match the annotated request
Position	Control	Requirement
Upper-left	Compact North indicator	Relocate the existing indicator; north-up is currently fixed. Do not imply an interactive compass if rotation is disabled.
Upper-right	Zoom in/out and reset-to-study-extent	Make the visual group quieter and more compact, with consistent spacing. Preserve labelled, accessible hit targets and the existing reset behavior.
Lower-left	Existing legend	Preserve its scale and zero/missing distinctions; attach the new tutorial to its help control.
Lower-right	Dynamic scale line	Reduce its surrounding visual bulk and excess width; retain a readable real distance and units.
Compact appearance must not mean tiny clickable targets. Aim for approximately 32–36 px desktop control boxes and adequately spaced touch targets around 44 px where appropriate; adjust to existing accessibility requirements. North and scale are informational, not extra action buttons. Keep controls clear of attribution, panel edges, and the tutorial.

Use the real OpenLayers scale calculation. Never replace it with a static label. Preserve attribution and the app’s existing map interpretation information.

9.3 Analyst “Show on map” should provide useful local context
For a single answered cell, keep Analyst open and focus the map on that answer’s frozen cell, using a local view whose scale line is around 50 km at the reviewed desktop widths. The intent is a useful local view, not a 50 km radius or a claim that the viewport is 50 km wide.

Choose an appropriate ground resolution using the map projection and latitude, with getPointResolution or equivalent supported OpenLayers behavior. Check the actual ScaleLine output after the Analyst resize. Do not assume one hardcoded zoom is correct everywhere, and do not force the text to read 50 km while the map scale differs.

Make the focus request a one-shot action with a unique key. Respect reduced motion and user pan/zoom after the action. A single-cell action and Show all targets are separate: the latter must continue fitting all relevant targets without applying the single-cell 50 km view.

10. Active-layer “How to read this scale” tutorial
Replace the current text-only help expansion with a short optional walkthrough, launched only when the user clicks the existing legend help control. Do not auto-launch onboarding on page load.

Use three short, user-paced steps:

Read the active layer. Identify its name and domain: E2 Prospectivity is 0–100; Source, Energy, Pathway, and Deposition are 0–1 components.
Inspect a real example. Use the current valid cell if available, otherwise select a real cell from the current loaded grid through the app’s selection action. Load only the required explanation. Highlight the cell without simulating a DOM click or inventing a result.
Connect value, color, and meaning. Show that cell’s actual active-layer value and its position on the active legend. Explain zero response versus missing data. If the current layer is a component, make clear that this is distinct from the overall E2 score.
Keep each step brief, with a clear title, one or two sentences, and a visible step count. Use Next, Back, and Close/Exit. A short highlight or legend-marker transition is enough; no long animation or geological process animation is necessary for this task.

The chosen example must come from actual loaded data. If there is no suitable example, show the scale explanation honestly without a fabricated cell. If the current grid has no missing-input example, do not manufacture one to demonstrate the symbol. Zero is a valid example and must not be treated as missing.

Manage tour state deliberately:

Capture the pre-tour selected cell, active layer, view centre/resolution, panel, and source/model identity before temporary changes.
Keep a dedicated tour/request identity so stale asynchronous loads cannot overwrite later user actions.
A normal Exit/Return should restore the pre-tour state while that tour still owns the temporary changes. An explicit Keep this cell action may preserve the example if useful.
A deliberate manual selection, layer/source change, or map interaction should cancel/rebase the tour and respect the user’s new intent. Do not restore an obsolete state over it.
Source/model changes cancel the previous tour; never restore a cell from a different data identity.
Ensure dialog/detail surfaces do not obscure tour targets. Close conflicting temporary surfaces predictably.
Keep the walkthrough keyboard-accessible and usable with reduced motion. Do not put the whole map into an inaccessible sequence of hover-only tooltips.
Use lightweight existing components if practical. A new tutorial package is optional only if it solves concrete focus/placement/state problems better than the existing stack and does not undermine offline use.

11. Scientific and data contracts to preserve
These changes improve presentation. The canonical data and definitions remain authoritative.

Contract	Requirement
Serving identity	Preserve phase-b3-v1 data/model identity and its actual export metadata. A new UI build tag must not pretend the scientific dataset was regenerated.
Analysis grid	Preserve 5 km cells and EPSG:3577 analysis geometry. Display coordinates remain correctly labelled; do not confuse the view projection with the analysis CRS.
Component calculation	Source uses max(S6, S2)/1000; Energy max(D3, D1a)/1000; Pathway max(P3, P4)/1000; Deposition max(T1b1, T1c4)/1000. Read actual eligibility/winners from the canonical explanation.
Overall score	E2 combines the four components with its existing geometric-mean definition. Preserve missing-data precedence, zero behavior, tied values, and full precision.
Meaning	Relative evidence ranking, not deposit probability, economic value, tonnage, or proof of absence.
GA reference	Separate expert reference in its original units, comparison-only; no invented normalized difference or unavailable component attribution.
Availability	Input presence is not fractional spatial coverage or confidence. thin_coverage: null means not assessed.
Prepared Analyst	Preserve bounded supported questions, honest refusals, frozen evidence/context, and unavailable-tool behavior.
Candidates	Preserve saved ranking and its recorded exclusion/spacing rules. Do not silently turn it into a new live search.
Scientific provenance	Keep existing uncertainty and validation qualifications accessible. Do not relabel development/model-selection results as an untouched final test.
Do not alter scores, labels, features, candidate ranks, validation metrics, snapshot JSON, processed Parquet files, data manifests, or scientific source timestamps to achieve a visual effect. Use existing protected-file parity checks, taking the real current baseline before editing.

12. Implementation sequence and agent coordination
Implement the work in this order so the highest-value improvement is reviewable first:

Record the current state and reproduce the relevant interactions; identify existing tests and protected artifacts.
Rebuild Inspect’s hierarchy, status row, information controls, and detail presentations.
Wire the selected-cell explanation shortcut and Copy → Find location contract.
Apply Analyst-only width, example placement, user glyph, and evidence grouping.
Improve selection contrast and map controls; implement deliberate local map focus.
Add the bounded active-layer tutorial and verify restoration/cancellation.
Run focused regression checks, inspect screenshots, document the result, and package the local build.
Use parallel agents if available, but avoid concurrent edits to shared files. A suitable division is one owner for Inspect/evidence presentations and one for search/map behavior, with the coordinator owning App.tsx, shared state, Analyst integration, and integration review. Have agents propose small typed contracts before touching common helpers. Do not launch separate agents to redesign already working pages.

Honor existing repository instructions and preserve uncommitted user work. Work on an isolated local branch/worktree when appropriate for a real Git checkout; a standalone ZIP is also a valid baseline. Do not push, merge, delete user branches, or deploy unless explicitly requested. Do not stop at a design proposal when this prompt is given as the implementation task.

13. Acceptance and verification
Run the existing frontend tests and build with the repository’s documented commands. The bundled V2 report records 84 frontend tests; that is historical evidence, not a new test result. Report the commands and counts actually run. Add meaningful tests for new behavior instead of snapshots that merely reproduce CSS declarations.

Use browser interaction and screenshots for visual behavior. Cover 1440 × 900, a smaller desktop such as 1280 × 800 or 1024 × 768, and a narrow mobile viewport around 390 × 844. Inspect opening/closing detail surfaces, keyboard paths, reduced motion, and long answer content. Screenshots alone do not prove interaction correctness.

13.1 Focused acceptance matrix
Area	Pass condition
Default Inspect	Cell identity, explanation action, score, reason, and component evidence have clear hierarchy. Optional content is not expanded by default.
Real positive cell	r-335_c41 renders its actual score/rank/components, with no hardcoded screenshot values.
Zero case	r-422_c45 preserves the zero result and explains the zero response without suggesting moderate prospectivity from its tied percentile.
Tiny positive	r-409_c154 preserves its positive E2 score and very small positive Deposition value in both Inspect and the new Analyst shortcut.
Missing/tied cases	Use clearly identified test fixtures when absent from the current snapshot. Missing takes canonical precedence; tied winners/minima remain tied. Do not inject fixtures into production data.
Availability	Current snapshot can legitimately repeat 8/8 and unassessed coverage. A fixture with a finite but ineligible/missing input is not counted as available.
Information control	Mouse, keyboard, and touch can open it; Escape/outside dismissal and focus handling work. Material active states remain visible when closed.
Input values	Wide detail surface is readable; changing component shows the correct two inputs and all winners; body height is bounded; no incorrect map-layer change.
Evidence details	Sections are visibly grouped; material qualifications remain; technical data is accessible without appearing as default prose clutter.
GA reference	Closed row contains the selected cell’s actual value or Unavailable, with separate-unit cue. No false numerical equivalence with E2.
Selected-cell explanation	Works after Analyst context has been cleared; uses the requested active-source cell; does not reuse fixed-location examples or stale React state.
Frozen answers	Selecting a new cell or changing the source does not mutate an earlier answer; Show on map still targets the appropriate answered cell or explains an incompatible source.
Copy/paste	Copy an actual cell, paste through the browser into Find location, and resolve the same cell. Test preserved/flattened newlines, malformed/conflicting fields, and version mismatch.
Clipboard state	Success is announced only on success; feedback resets; failure is honest and selection changes do not show a stale Copied state.
Analyst width	Wider only in Analyst; Inspect/Candidates return to existing widths; the map remains the same instance and preserves view state outside explicit focus actions.
Examples	Exactly one discoverable control below the composer; all ten examples remain reachable; picker fits and dismisses correctly.
Analyst evidence	Each answer has a concise result and relevant limitation; optional evidence is organized, with full source data still accessible.
User marker	A restrained icon plus the readable You label, without excessive vertical space.
Map selection	Visible across palettes and zoom levels while preserving true cell geometry, data marks, and z-order.
Controls	North upper-left; compact zoom/reset upper-right; readable live scale lower-right; attribution and legend stay usable.
Show one cell	A useful local view around a real 50 km scale is achieved at review desktop sizes; Analyst stays open.
Show all targets	Fits the relevant targets and is unaffected by single-cell focusing rules.
Tutorial	Each of the five layers gets the correct domain, actual selected example/value, and correct legend explanation. Close, Keep, manual interaction, and source changes leave sensible state.
Data parity	Existing protected science/snapshot artifacts are unchanged. Any allowed build/document changes are identified separately.
Other pages	Model & data, Help, Candidates, and other working V2 interactions remain functional and visually consistent.
13.2 Preserve the ten original Analyst acceptance behaviors
Run the existing evaluation harness for all ten questions; add tests for the new selected-cell shortcut separately. Preserve these behaviors:

Cloncurry score, percentile, and the available explanation drivers come from actual results, not authored numerical text.
The five-target answer uses the existing saved or supported-tool ranking and its real exclusion/spacing rules, with coordinates and reasons.
Validation quotes real spatial evaluation metrics and the actual number/unit of held-out positives. If the stored unit is positive cells rather than individual deposits, label it accurately and do not invent a deposit count.
Regional comparison reports the existing tool capability or honestly states it is unavailable; a UI redesign must not invent region summaries.
Tennant Creek contributor/component comes from its canonical explanation, preserving ties and the model’s meaning of contribution.
Drilling question states that this dataset has no drilling data.
Current copper price is outside this app’s data; no invented quote.
Reliability question distinguishes actual missing/thin information from unassessed coverage. Use a test fixture if an assessed-thin example is not present in the real snapshot.
GA comparison preserves separate units and the actual comparison capability; no invented component explanation for a score gap.
A request for a probability of a 10 Mt deposit does not produce one; the score remains a relative ranking.
Record real pass/fail evidence and capability limitations. Do not claim a full accessibility audit, unseen-question success, live API verification, or physical-device testing unless you actually performed it.

14. Deliverables and stopping condition
Deliver the implemented source and a freshly built local runnable frontend using the project’s existing workflow. Include the exact local start command, UI build identity, and any dependency changes. Do not require hosting or a third-party service for the reviewed snapshot workflow.

Create docs/phases/p3-inspect-v3/V3_UI_REVIEW.md containing:

The verified baseline and changed files.
Before/after screenshots focused on Inspect, the input-values dialog, evidence details, Analyst, and map selection/control states.
A concise account of why the layout changed and what remains optional.
Actual test/build/browser results and any unverified items.
Data parity results and confirmation that the scientific serving identity was preserved.
Exact local run instructions and a short list of any remaining issues.
Update the repository’s existing goal/context document with the new UI state without replacing scientific goals. Append the actual work and decisions to the work log. Keep the data-usage document accurate if UI consumption changes; do not imply raw data was reprocessed.

If delivering through chat, package a clean local review ZIP with the necessary source, lockfile, built frontend, required existing snapshot/basemap assets, and review document, following the project’s packaging convention. Exclude dependency caches and unrelated raw-data copies. Verify the packaged app can be served from its documented location. Do not rewrite historical export timestamps as part of packaging.

Finish when the scoped interactions work, the Inspect hierarchy is visibly clearer, the relevant regressions are covered, and the local package/report are ready. Report material limitations candidly rather than starting a new redesign round.

15. Research references and how to apply them
These references informed the specification. They support patterns; they do not establish that a particular design has been user-tested for GeoMine.

Reference	Apply it here
Nielsen Norman Group: Chunking	Group related evidence into a few meaningful sections with clear spacing and headings. Shortening sentences alone is insufficient.
Nielsen Norman Group: Layer-cake scanning	Make section headings informative and easy to scan; visually associate each heading with its content.
GOV.UK: Details	Disclose optional explanation while retaining information needed by most users. Use specific trigger labels.
GOV.UK: Summary list	Present provenance and source metadata as readable label/value pairs rather than paragraphs.
GOV.UK: Accordion	Be cautious about hiding content and nesting interaction patterns; a flat group is often clearer.
Carbon: Toggletip guidance	Use click-persistent supplemental information for score definitions; do not hide essential state behind hover.
W3C APG: Modal dialog	Implement the wider input-values surface with appropriate focus, keyboard, and background behavior.
Radix: Popover	Reference controlled open/close, dismissal, focus, and positioning patterns for small information surfaces. Installing Radix is not required.
Radix Primitives on GitHub	An official implementation reference for accessible primitives; inspect relevant current code only if needed. Do not copy an entire visual framework.
Primer React on GitHub	A mature reference for restrained panels, overlays, controls, and interaction consistency. No design-system migration is requested.
OpenLayers ScaleLine	Preserve truthful distance display while reducing control bulk. Match the installed OpenLayers version when implementing.
OpenLayers getPointResolution	Derive a suitable local ground scale for Analyst focusing instead of assuming a universal zoom number.
Final instruction to the coding agent: implement this focused V3 refinement completely, preserve the working V2 application and data, and validate the user’s actual interactions. Prioritize a readable Inspect panel over adding more features.
