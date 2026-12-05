# V3 Inspect implementation notes

This work uses the separate `geomine-ui-inspect-v3` copy of the completed V2 implementation. It implements the V3 brief's Inspect hierarchy, detail surfaces and clipboard feedback, with shared eligibility helpers for the coordinator's selected-cell Analyst work. Scientific artifacts, adapters, App state and the V2 global stylesheet are unchanged in this slice.

## Reading order

Inspect now follows six sections: cell identity; **Explain this cell · Demo**; overall E2 result; one **Why this score** conclusion with the four component bars; a compact availability/coverage row; and three detail entries with useful previews.

The existing `onAsk` callback remains the explicit action boundary for the coordinator's selected-cell request. It is positioned immediately below the coordinates. The score remains the canonical E2 result on a 0–100 scale, independently of the active map component. The component bars retain their shared 0–1 domain, all tied minima, valid-zero treatment and small-positive formatting. The map cue is a short label, separate from the Lowest/tied marker.

The score and coverage information controls open by click or keyboard, remain available on touch, and support Escape/outside dismissal. Explicit close and Escape return focus to the triggering button; an outside interaction retains the user's next focus intent. Longer percentile and availability definitions move into these controls. **Zero-score tie**, **Incomplete inputs**, missing/ineligible input names and **Not assessed** remain visible where relevant.

## Input values

The Input values row previews the configured criterion availability and four components. It opens a native modal approximately 640 px wide and at most 80% of viewport height, bounded by viewport padding. Its header and component tabs stay outside the single scrolling body. Native `showModal()` supplies background inertness; explicit Tab/Shift+Tab wrapping, Escape, backdrop dismissal and focus return follow the established app dialog approach.

The initial component is the active map component, or the first missing component / deterministic first tied minimum when viewing overall Prospectivity. The four dialog tabs maintain independent local state and never change the map layer. Arrow keys and Home/End select these tabs.

`CriteriaMaximum` is extracted to its own shared component and re-exported from `EvidenceVisuals.tsx`, preserving existing Analyst imports. Its default selector is labelled **Component**. Inspect imports this small component directly and intentionally shares `styles/inspect.css`; it does not import Analyst layout CSS solely to show a criterion maximum.

Two actual inputs are shown on a common 0–1000 axis, with names, numeric labels, zero/missing distinctions and all eligible canonical winners. The calculation displays the largest eligible input, division by 1000 and the stored component response. A technical disclosure preserves exact values and source layers. Tiny positive labels remain `<0.1` / `<0.001`; actual zero remains `0.0` / `0.000`.

## Eligibility and source truth

`components/evidence-data.ts` exports:

- `isCriterionAvailable(data, key)`: true only for a finite value, a true canonical coverage flag and no explicit missing-input flag.
- `criterionAvailability(data, meta?)`: configured keys, available/unavailable names, count and total. With metadata, the denominator uses its component criteria and excludes unrelated numeric fields.
- `componentInputData(data, meta, component)`: labelled input rows, eligible canonical winners, largest eligible value, unchanged stored component and a reconciliation flag.
- `initialInputComponent(data, layer)`: deterministic independent detail selection, with missing evidence preceding a valid zero when the overall layer is selected.

A finite but ineligible value is not counted, drawn as an available operand or labelled a maximum. An inconsistent fixture does not cause a new model response to be invented: the stored response remains visible with an explicit reconciliation warning. Real zero maxima and equal winners stay distinct from unavailable values.

## Evidence and GA details

The Evidence details disclosure has meaningful groups for supporting/limiting evidence, calculation/exact values and sources/limitations. Summaries use structured values and stable model rules; no sentence slicing or language model chooses the surviving qualifications. The original full canonical explanation, including every favorable/limiting statement, driver, criterion, coverage flag, formula and limitation, remains accessible as an exact technical record. Technical fields and original input provenance are under one subordinate disclosure level. Small-positive rounding in original prose is explicitly qualified; that source prose is not rewritten.

The closed GA row now previews the actual reference value or **Unavailable**, labelled **GA units · Separate scale**. Its expanded view contains one interpretation and a compact source/aggregation/exact-value record. There is no rescaling, subtraction or invented component attribution.

## Clipboard and integration contracts

Copy uses the shared `serializeCellReference` helper from `search/cellTransfer.ts`. It preserves full coordinate precision and the legacy first three lines, then includes supplied data mode, source revision and generation identity. Success is announced only after the Clipboard API resolves. **Copied** resets after 2.5 seconds. Cell/model/source identity changes remount the location state, and request/mount guards reject stale clipboard completion. Failure provides an honest local message and selectable coordinates.

`CellDetails` keeps its existing props and adds:

- `dataMode?: DataMode`, for copied source identity.
- `onDetailOpen?: () => void`, for cancelling a conflicting tutorial when a detail surface opens.
- `detailResetKey?: number`, incremented to dismiss Inspect popovers, modal and primary disclosures when another surface owns the interaction. Do not increment it in direct response to the same `onDetailOpen` event.

Reusable exports are `AccessibleDialog({open, onClose, labelledBy, describedBy?, className?, children})` and `InfoPopover({label, children, onOpen?, resetKey?})`. A child carrying `data-dialog-initial-focus` receives initial modal focus; otherwise the first visible control is used. `CriteriaMaximum` retains its original data/meta/components props and adds optional controlled `component`, `onComponentChange` and `showTechnical`.

## Verification performed

On 4 December 2026, from the V3 `frontend` directory:

```bash
npm test -- src/tests/presentation.test.ts src/analyst/analyst.test.ts
npm run typecheck
```

Both passed: **34 tests** (11 presentation checks and 23 original Analyst checks), and TypeScript. The presentation checks cover the real V3 positive example `r-335_c41`, the valid-zero tie, `r-409_c154`'s tiny positive response, all five map-layer presentations, configured eligibility/denominator rules, ineligible reported winners, tied maxima and minima, missing-value precedence, deterministic dialog selection, unchanged exact canonical record, GA units and selected-model binding.

The existing workspace formatter was used without a dependency change. No production build, dataset regeneration, raw processing or broad test suite was run in this slice. Browser focus, actual modal/popover geometry, three-viewport layout and the real copy/paste round trip remain part of the coordinator's integrated verification; SSR checks do not establish those interaction outcomes or complete accessibility conformance.
