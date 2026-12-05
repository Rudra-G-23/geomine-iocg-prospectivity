# GeoMine scripted analyst demonstration

## What is implemented

The shared map panel now has an **Analyst** tab. Its persistent disclosure reads: **Demo analyst — prepared examples using saved project results. Live AI is not connected.** This is a deterministic interface demonstration. It does not call an LLM, `/ask`, a market-data service, an external search service or an additional geospatial backend.

Each prepared response binds to the current project's existing adapter, canonical cell explanation, metadata or verified saved target records. The narrative is prepared; numerical values are read from the project. No second numeric dataset is maintained.

The ten examples are available through **All examples**. Four initial suggestions offer a starting point. The composer accepts the exact example question or one of the explicit aliases listed below. Unsupported text returns:

> This preview supports the example questions. The live analyst is not connected yet.

Whitespace, case, Unicode minus/apostrophe typography and final sentence punctuation are normalized. Matching then uses exact equality. There is no keyword classifier, substring rule, fuzzy match, arbitrary code execution or unrelated fallback answer.

## Scenario/source/action map

The following statuses describe implemented scripted behavior. They are not live-agent acceptance results.

| Example                                | Source and fields                                                                                                                                   | Visible result and supported action                                                                                                                                                                                                                       | Capability                      |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Cloncurry score and explanation        | Paired existing `lookup(-20.70,140.50)` and `explain(...)`; `score`, `percentile`, `percentile_is_informative`, `components`, `drivers`             | Actual cell and score, tied-zero rank wording where applicable, canonical three evidence statements, component bars and optional product explanation. **Show cell** selects its verified centroid.                                                        | Available from project evidence |
| Five best targets at least 10 km away  | Existing supplied target records; `rank`, `cell_id`, coordinates, `score`, `nearest_known_deposit_km`, `geological_reason`; metadata saved-run rule | First five saved ranks, 10 km exclusion and 20 km spacing, inherited distance provenance. Individual rows select cells. **Show all 5 on map** requests one fit and numbered highlights through the existing map integration.                              | Saved run only                  |
| Model validation                       | `metadata.spatial_validation`, restricted to `model=e2_baseline`; `fold`, `auc`, `capture_10`, `positives`                                          | Separate AUC 0–1 and capture 0–100% displays, actual positive-cell counts, development-selection caveat. **Read validation details** opens Model & data.                                                                                                  | Development evidence            |
| East of Tennant Creek versus Mount Isa | Current capability inventory; no supported region geometry/aggregate exists                                                                         | Two explicitly undefined regions and the need for boundaries, aggregation rules and provenance. No fabricated means, counts, maps or substitute point comparison.                                                                                         | Unavailable                     |
| Strongest evidence at Tennant Creek    | Paired existing lookup/explanation at `(-19.65,134.19)`; `winning_criteria`, `components`, favorable and limiting evidence                          | Actual strongest responding components and criteria, retaining tied winners. Maximum-of-two criterion visual and real zero-deposition limitation. **Show cell** selects the verified centroid.                                                            | Available from project evidence |
| Drill-hole count                       | Data inventory; no drilling dataset is included                                                                                                     | No count can be supplied. Missing drilling data is not answered as zero drill holes. **Open data inventory** shows available sources.                                                                                                                     | Unavailable                     |
| Copper price today                     | Demonstration capability boundary                                                                                                                   | No price, chart or fake retrieval. No current market-data source is connected.                                                                                                                                                                            | Outside dataset                 |
| Reliability of the selected score      | Selected canonical explanation; `criteria`, `coverage`, `missing_criteria`, `thin_coverage`                                                         | Actual availability matrix. Current null thin coverage is **Not assessed**. No invented confidence percentage. A selected zero-score cell is explicitly identified as not a high-scoring example.                                                         | Coverage not assessed           |
| Difference from the GA reference       | Selected explanation `ga_comparison_score` plus metadata `ga_comparison.scale` and `note`                                                           | E2 score out of 100 and the GA value in original raster units are separately labelled. No direct subtraction, common calibrated scale, GA-grid invention or component attribution. If value or scale is missing, the numerical comparison is unavailable. | Limited comparison              |
| Probability of a 10 Mt deposit         | Selected model definition and stated limits                                                                                                         | Refuses conversion of an evidence ranking into an orebody probability or tonnage. **How this score works** opens Model & data. The response explicitly does not establish adversarial robustness.                                                         | Unsupported inference           |

For the existing snapshot, anchored queries resolve to `r-451_c175` near Cloncurry and `r-422_c45` near Tennant Creek. Those IDs are regression expectations; they are not hardcoded as answer values in the registry. Their numerical explanations come from the supplied real snapshot.

Saved target distances refer to the source producer's full coordinate-valid workbook deposit set across commodities. The count displayed by this demonstration comes from `saved_target_rule.source_deposit_count`; it is not the visible IOCG marker count. The separately restored distance artifact does not change this snapshot's saved-run behavior. A new search requires a connected, validated API and a separately defined live workflow.

## Context and consistency

A response captures:

- Data mode and selected model version.
- Snapshot generation time and source revision when present.
- The selected cell when the question was submitted.
- The cell actually answered, which can differ for a named-location example.
- A frozen copy of the response data, relevant metadata and allowlisted action coordinates.

Changing map selection does not rewrite an older answer. **Clear context** clears only the analyst's question context; it keeps the map selection intact. **Use map selection** resumes using the currently selected cell. The selected-cell reliability and GA examples require explicit cell context; the two fixed-coordinate examples can still work without it.

The shared panel keeps the analyst mounted while tabs change, preserving the transcript. Replies are cloned and recursively frozen before presentation. A response's **Show cell** action uses its captured location, not whatever cell is selected later.

The anchored examples use paired lookup and explanation calls. They verify matching cell ID, score and active model version before presenting evidence. A stale or inconsistent API response becomes a visible unavailable result. Failed requests preserve the current data mode; there is no hidden snapshot fallback.

Pending reads use `AbortController` and request identity. A cancelled or superseded request cannot append an older response. A genuine local chunk/API read can show a reading state; no fake thinking, typing delay, token streaming or simulated tool trace exists.

## Visual explanations and motion

The reusable visuals are in `components/EvidenceVisuals.tsx`:

- `ComponentBars` shows the four canonical values on a common 0–1 scale. Missing values remain explicitly missing.
- `ScoreExplanation` shows four fixed terms, the geometric-mean rule and the stored E2 score. **Replay** invokes a finite emphasis sequence; it never counts a score up through fictitious values. **Stop emphasis** cancels it. All values remain readable in the static state.
- `CriteriaMaximum` shows the two actual criterion values on their original 0–1000 scale and the maximum divided by 1000. Tied maxima retain both winner labels.
- `AvailabilityMatrix` distinguishes available zero, available nonzero and missing criterion values. Thin coverage has a separate state.
- `ValidationVisual` separates AUC from capture; it does not convert fractional tie-aware capture into invented individual recovered deposits.
- `GaComparisonVisual` presents two separately labelled scalar values, without a misleading shared chart axis or numeric gap attribution.

The replay sequence is optional, finite and local. JavaScript and CSS respect reduced-motion preferences. Changing the active panel, reduced-motion preference or shared selected cell cancels an older answer's running emphasis without changing its captured data. Map motion follows the same reduced-motion requirement.

Evidence/source details expand inside a bounded scrolling area. The analyst composer remains outside the transcript's scrolling region. Critical result values are not conveyed by colour alone.

## Explicit aliases

The exact full questions in the scenario registry and visible All examples list, together with each visible short example label, are accepted. Additional explicit aliases are:

| Scenario      | Additional accepted text                                                                            |
| ------------- | --------------------------------------------------------------------------------------------------- |
| Cloncurry     | `What is the score near Cloncurry?`; `Explain Cloncurry`; `Cloncurry score`                         |
| Saved targets | `Show five saved targets`; `Five saved targets`; `Show the top five saved targets`                  |
| Validation    | `How well does the model perform?`; `Show E2 validation`; `Check model validation`                  |
| Regions       | `Compare Tennant Creek and Mount Isa`; `Compare two regions`                                        |
| Tennant Creek | `Explain Tennant Creek`; `Which criterion is strongest at Tennant Creek?`; `Tennant Creek evidence` |
| Drilling      | `How many drillholes are in this cell?`; `Check drilling data`                                      |
| Copper price  | `Today's copper price`; `Ask about copper prices`                                                   |
| Reliability   | `Is this score reliable?`; `Inspect reliability`; `Show coverage for this cell`                     |
| GA reference  | `Compare the GA reference`; `Compare this score with GA`; `Why does the score differ from GA?`      |
| Probability   | `What is the probability of a 10 Mt deposit here?`; `Ask about orebody probability`                 |

Appending an unrelated demand to a valid question does not preserve a match. Unknown text receives the fixed unsupported response and an examples action, without additional adapter reads.

## Implementation boundaries

| File                                          | Responsibility                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------------------ |
| `frontend/src/analyst/scenarios.ts`           | Single scenario/question/alias registry and exact normalization/matching             |
| `frontend/src/analyst/types.ts`               | Typed replies, immutable context, visuals and allowlisted actions                    |
| `frontend/src/analyst/resolve.ts`             | Existing-data binding, capability guards, frozen replies and result-specific wording |
| `frontend/src/components/AnalystPanel.tsx`    | Context control, composer, transcript, source disclosure and action callbacks        |
| `frontend/src/components/EvidenceVisuals.tsx` | Small truthful visual explanations and optional finite replay                        |
| `frontend/src/styles/analyst.css`             | Shared-token styling, internal scrolling and reduced-motion rules                    |
| `frontend/src/analyst/analyst.test.ts`        | Real snapshot bindings, failure cases, context and selected static render checks     |

The existing `DataAdapter` is preserved. The analyst cannot execute arbitrary map commands; it exposes only typed select-cell, show-targets and open-model actions. The map owner implements those callbacks using the existing shared selection and geometry.

A future live analyst should replace the prepared resolver behind an explicit mode boundary. It must independently implement genuine tool calls, response-number verification, unsupported-inference handling, unseen-question evaluation and failure analysis. The current script registry is not evidence that any of those capabilities exist.

## Verification performed for this workstream

The commands run from `frontend/` were:

```bash
npm run typecheck
npm test -- src/analyst/analyst.test.ts
```

Result: type checking passed; **23 focused tests passed**, one test file, in **1.13 seconds** in this environment. Tests bind to the real supplied snapshot files through the existing adapter. They cover all ten scripted scenarios and their intended action descriptors, plus exact alias matching, unknown input without extra reads, frozen context, cleared selection, API/saved-run separation, malformed target rows, missing metrics/GA scale, tied winners, zero versus missing, a wholly missing component, static replay rendering, stale model versions, read failure and cancellation.

Selected visual output was also checked with React server rendering. These are source/data/action and static-render checks. They do not replace actual browser interaction, focus, layout, animation, offline and clean-package checks recorded by the coordinator in `UI_UX_VALIDATION.md`.

### Future live analyst acceptance

**Not implemented and not run.** This package contains no live model connection or genuine tool-using analyst evaluation. Regional aggregation, a validated thin-coverage demonstration cell and GA component attribution remain unsupported capabilities. The scripted probability refusal is not evidence of adversarial robustness. Do not report the ten prepared examples as “10/10 AI analyst acceptance passed.”
