# GeoMine Explorer: P3/P4 — Explain and candidate review

## Implemented

- Inherits the complete P1/P2 release and all its behavior. The user may still use Explore and Compare unchanged.
- P3: Explain workspace. Start from a selected supported E2 cell. Source, Energy, Pathway, Deposition, Together: one stage at a time, with the corresponding map layer, stored component response, available criterion values, maximum-rule reconciliation and combined score/formula. No new geology or inferred fluid path. Manual navigation, opt-in Play/Pause, reduced-motion preference, retry, restore prior map/layer/range when exiting; Keep layer retains the final layer while restoring the previous filter. Manual map interaction pauses playback. A changing selection or source invalidates the guide.
- P4: Pin 2–4 candidates from the shortlist. Compare actual stored ranks, scores, component bars, tied minima, recorded distance and on-demand canonical `/explain` data. Serial detail retrieval, verified model/cell/coordinate/value agreement, unavailable detail state and retry, collapsible inputs, explicit coverage status, show on map and inspect. Pins reset when the shortlist/source is refreshed. No candidate reranking or automatic shortlist change.
- Guide intentionally shows the existing evidence at the same location, not a geological-time animation, 3D orebody or measured fluid route. No new scientific inputs were introduced.

## Scientific contract and scope

- No model fit, numerical change to E2, raster alteration, GA predictor, additional scientific dataset, probability estimate, or LLM call was introduced by this release. Existing API and snapshot grid contracts are reused. The map continues to use OpenLayers Canvas 2D in production.
- E2 retains its native 0–100 scale; components retain 0–1. Input proxy responses have the existing 0–1000 scale. Missing data, ties, zero response, and unassessed coverage are not interchangeable.
- A display filter is not a scientific exclusion, rerank, new candidate selection, or updated model. All counts are for the complete served grid, not deposits or area-weighted estimates. Overlay points remain visible. Lookup and Inspect remain usable even if a cell is hidden by the scalar filter.
- The repository's previously recorded scientific evidence and historical reports are retained, not re-certified. No live branch or production dataset verification is claimed. The previous source ZIP is the authority.

## Verification gates and limits

Fresh Python: `PYTHONPATH=src pytest -q tests/test_phase4_analyst.py tests/test_runtime.py --disable-warnings`: **35 passed**. Full Python collection was blocked by missing scientific dependencies (including Polars). The lock specifies Node 24; available Node 22.16 and unavailable registry/cache prevented `npm ci`, so locked `npm run typecheck`, `npm test` and `npm run build` are **not verified**. All TypeScript files were transpiled for syntax only with the installed TypeScript compiler. New pure tests were executed through a small Node assertion adapter implementing the `describe`, `it` and `expect` operations they use; this is not a full Vitest run.

The connected Chrome extension returned a browser-context error, and no independent coding sub-agents are available. Instead, separate source-contract, calculation, UI and regression review passes were performed. Isolated Chromium ran the actual transpiled React App and UI components with a synthetic 216-cell adapter, a simulated map renderer, and a coordinate lookup test double; it did **not** exercise real OpenLayers geometry/rendering/projection, a live API or the actual serving data. All screenshots are watermarked. The baseline is the preceding product ZIP's UI using the same synthetic fixture. Browser QA never becomes part of the production data path.

The supplied `frontend/e2e/verify_map_workflows.py` is a further, unexecuted local acceptance test against a real deployed application. Run it locally with the actual serving bundle. It checks real renderer identity, linked camera, pan/zoom, range, categorical counts, selection, screen layout and (for P34) the guide and pinned candidates. Run it in addition to repository checks. See the synchronization prompt for commands. A failed check is a blocker to merge; investigate rather than suppress it.

## Design references

- OpenLayers shared view example: https://openlayers.org/en/latest/examples/side-by-side.html
- Progressive disclosure: https://www.nngroup.com/articles/progressive-disclosure/

The UX is task-oriented: choose the workspace, select evidence, reveal advanced controls only when needed, preserve context, and give explicit recovery messages. No fabricated geospatial or geological process visualization is presented as a measurement.

## Fresh result summary

- 60 TypeScript/TSX files syntax-transpiled; zero syntax errors.
- 8 new test cases passed via Node assertion adapter.
- 35 Python regression tests passed.
- 22 Chromium fixture assertions passed; no uncaught page errors.
- Browser captures: 17 before and 27 after. Screenshots in `qa/before/` and `qa/after/` and [log](qa/browser-results.txt). The prior baseline/P12 used the same synthetic adapter.

## Screenshot index

[Open the complete before/after screenshot gallery](gallery.html).

- [01-explore](qa/after/01-explore.png)
- [02-inspect](qa/after/02-inspect.png)
- [03-analyst](qa/after/03-analyst.png)
- [04-candidates](qa/after/04-candidates.png)
- [05-search](qa/after/05-search.png)
- [06-settings-providers](qa/after/06-settings-providers.png)
- [07-settings-data](qa/after/07-settings-data.png)
- [08-settings-about](qa/after/08-settings-about.png)
- [09-help](qa/after/09-help.png)
- [10-model](qa/after/10-model.png)
- [11-compare](qa/after/11-compare.png)
- [12-range-settings](qa/after/12-range-settings.png)
- [13-filtered-comparison](qa/after/13-filtered-comparison.png)
- [14-comparison-error](qa/after/14-comparison-error.png)
- [15-lowest-component](qa/after/15-lowest-component.png)
- [16-guide-start](qa/after/16-guide-start.png)
- [17-guide-source](qa/after/17-guide-source.png)
- [18-guide-energy](qa/after/18-guide-energy.png)
- [19-guide-pathway](qa/after/19-guide-pathway.png)
- [20-guide-deposition](qa/after/20-guide-deposition.png)
- [21-guide-score](qa/after/21-guide-score.png)
- [22-pinned-candidates](qa/after/22-pinned-candidates.png)
- [23-candidate-comparison](qa/after/23-candidate-comparison.png)
- [24-candidate-proxies](qa/after/24-candidate-proxies.png)
- [25-mobile-explore](qa/after/25-mobile-explore.png)
- [26-mobile-compare](qa/after/26-mobile-compare.png)
- [27-mobile-guide](qa/after/27-mobile-guide.png)
