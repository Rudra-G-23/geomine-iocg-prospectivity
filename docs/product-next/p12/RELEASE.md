# GeoMine Explorer: P1/P2 — Map intelligence

## Implemented

- P1: Explore/Compare workspace. Two OpenLayers maps share the same View, same selected cell and common overlays. Separate layer controls, legends and native units. The second map mounts only when requested; desktop pane heights share header/legend rows, mobile stacks the maps. Failed layer reads show retry actions. The UI retains the prior map layer while an explicitly labelled pending scalar request is read.
- P2: Lowest component map. Derive the minimum from the four already served aligned component grids; exact ties have their own category; any missing/invalid component is incomplete. Display whole-grid category counts and a selected-cell interpretation. No new dataset or backend endpoint is needed.
- Extra: Map options > Visible value range. Inclusive normalized 0–1 filter (E2 divided by 100 for filtering only), reset, whole-grid visible count, fixed colour scale, and explicit inactive state for categorical layer. Shared range in Compare.
- Fixes: remove stale Demo label, prevent stale aborted layer requests, keep applied candidate distance/spacing distinct from draft controls, distinguish ties exactly, and correct the Inspect map cue in comparison/categorical mode.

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

- 55 TypeScript/TSX files syntax-transpiled; zero syntax errors.
- 4 new test cases passed via Node assertion adapter.
- 35 Python regression tests passed.
- 12 Chromium fixture assertions passed; no uncaught page errors.
- Browser captures: 10 before and 17 after. Screenshots in `qa/before/` and `qa/after/` and [log](qa/browser-results.txt). The prior baseline/P12 used the same synthetic adapter.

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
- [25-mobile-explore](qa/after/25-mobile-explore.png)
- [26-mobile-compare](qa/after/26-mobile-compare.png)
