# Inspect, Model and Help implementation notes

Scope: V2 Sections 5, 9, 11 and 13. Work is confined to the separate `geomine-ui-simplification-v2` copy. This note records implementation and integration contracts; the coordinator's `UI_SIMPLIFICATION_REVIEW.md` records the completed verification and browser evidence.

## Inspect

The first view now presents the selected location, copyable cell ID and explicitly labelled **cell-centre** coordinates, the stored **Overall prospectivity score**, its rank interpretation, a short Why this score conclusion, four aligned component bars, actual valid-input availability and thin-coverage status. The active map component receives a quiet navy highlight; it does not change the overall E2 score or other response values.

Missing or nonfinite components take precedence over valid zero responses. Conclusions retain every tied minimum, and every valid zero component in a zero-score conclusion. The real zero group's average-rank percentile stays beside the score with its limitation. Availability requires the canonical validity flag, a finite criterion value and no explicit missing-criterion flag; it is never presented as fractional coverage or confidence. `thin_coverage: null` remains **Not assessed**.

Specialist content is available through three flat disclosures: **View input values**, **Evidence details** and **GA reference**. The full canonical favorable and limiting evidence, missing-input flags, formula, model version and limitations remain accessible. Criteria retain equal maximum winners. The GA reference remains comparison-only in original raster units, separate from E2's 0–100 scale.

The actual lowest-positive cell `r-409_c154` has E2 `2.1489831374325887` and Deposition `0.000021080734208226204`. The shared presentation formatter shows small positive components as **<0.001**, preserving actual zero as **0.000**. It also keeps tiny positive criteria distinct from zero at their one-decimal display precision. Exact stored component values remain visible in Evidence details and alongside small-positive shared visuals. Original canonical prose that rounds such values to `0.000` is preserved with an explicit rounding note; no source explanation or score is rewritten.

Existing props and callbacks are retained. Added optional props are `activeLayer?: Layer` (default `score`) and `onCandidates?: () => void`. Existing `place` carries the recognizable location label. Copy reports success only after the Clipboard API succeeds; a failure leaves the coordinates selectable and reports that copy is unavailable.

## Model & data

The four-component explanation and canonical formula lead the page. An optional real selected-cell example is shown only when its model version matches active metadata. It reuses the existing finite `ScoreExplanation` visual. There is no invented default example, new prediction, or regional aggregation.

E2 fold charts bind directly to `metadata.spatial_validation`, filtered to `e2_baseline`: AUC uses a labelled 0–1 axis, capture at 10% area uses a separate 0–100% axis, and held-out positive-cell counts remain explicit. Full stored metric values and exploratory alternatives are in separate disclosures. Development-selection bias, unlabelled background, sparse positives and regional differences remain next to the charts.

The zero/nonzero distribution is a small categorical summary, independent of the map's selectable quantitative palette. Detailed counts use distinct cell and record labels. Criterion source layers, saved-candidate rules, all-commodity distance provenance, full revision, original input hashes and canonical limitations remain available in flat disclosures. Saved mode explicitly says dynamic filtering is not enabled; the restored distance file does not imply a new browser workflow.

`ModelPage` retains `meta` and `onExplore`; added optional props are `onOpenSource`, `selectedExplanation` and `selectedLocation`. `onOpenSource` opens the existing global source dialog. The version control and selected example do not create a second source configuration.

## Help and visual system

Help provides four short task actions, exact Cloncurry and Tennant Creek review points, and a searchable glossary in one closed-by-default disclosure. Review-point coordinates remain `(-20.70, 140.50)` and `(-19.65, 134.19)`; they are not replaced by town centres. The component glossary is shared with Inspect and Analyst. GA attribution remains on both standalone pages.

`GuidePage` retains `onBookmark` and `onTargets`; optional `onLocate` and `onInspect` connect directly to existing app actions. Its fallback inspection action opens the exact Cloncurry review point.

Shared tokens use neutral surfaces (`#F6F7F9` / white), text `#172B3A`, secondary text `#536372`, border `#D7DDE3`, navy accent `#2D507A`, navy hover `#223E60`, pale navy `#EDF2F8` and restrained deposit copper `#A3572C`. The brand and interactive chrome use the same token system. The map agent's shared scale supplies the legend ramp and zero/missing colors; old fixed map color declarations were removed from `app.css`. Model distribution colors are deliberately categorical.

Desktop map layout now reserves only toolbar and map rows. Mobile retains toolbar, 380 px map and the existing in-flow legend row. Responsive styles keep Model charts and Help tasks in one column on narrow screens, with horizontal scrolling confined to detailed tables.

The coordinator's 390×844 browser check reproduced header overflow at a 375 px document width. The mobile CSS now uses a 93 px two-row sticky header: brand and full **Data snapshot / Local API** control above full icon/text navigation. Inspect and Candidates use document flow, without a fixed-height inner scrolling panel; their tabs remain available below the sticky header. Analyst retains a separately bounded conversation/composer area based on the dynamic viewport height. The coordinator verifies the updated actual bounds and scrolling behavior; these changes do not hide overflow to conceal an oversized element.

## Verification boundary

No data, geometry, adapter, Python, package, lockfile or model-result edits were made in this slice. No new dependency is required. The formatter was run using the existing workspace Prettier executable, without changing dependencies.

`frontend/src/tests/presentation.test.ts` adds six focused SSR checks using real snapshot explanations/metadata plus explicitly isolated adversarial fixtures: the real smallest-positive response, score preservation under all layers, real zero-tie interpretation, missing/nonfinite-before-zero behavior and truthful availability, tied minima/zeros, and metric/version binding. `npm test -- src/tests/presentation.test.ts src/analyst/analyst.test.ts` passed all 29 selected tests (six presentation and 23 Analyst), and `npm run typecheck` passed, on 4 December 2026. These checks do not establish browser layout or complete accessibility conformance. The coordinator runs the integrated test suite, build and three-viewport browser checks after all agents finish.

Section 14 remains a roadmap. No new candidate search, nearest-distance field, subtype filter, criterion map, GA grid, coverage measure, probability, drilling data or live analyst is implemented here.
