# V3 implementation and verification plan

## Verified baseline

The current `geomine-ui-simplification-v2` workspace matched all 898 payload hashes in its delivered manifest. Its archive SHA-256 is `f878a149dbfbbb71efbc17c6660a5b482a2358369b8913e8a93933d3a6b6793f`. No Git checkout or newer local change was found. V3 is implemented in a separate copy, preserving V2 for real browser comparisons.

The active brief is `.agents/prompts/p3-inspect-v3/GEOMINE_V3_BRIEF.md`. Its Section 14 specifies handoff; the earlier V2 Section 14 remains a scientific-feature roadmap.

## Ownership

| Owner | Scope |
|---|---|
| Inspect | CellDetails, reusable evidence presentation/eligibility, accessible information/dialog surfaces, inspect.css and focused tests |
| Search/copy | Bounded serializer/parser, active-source validation, real paste handler, SearchDialog and focused tests |
| Map | True-cell selection visibility, controls, local ground-resolution focus, camera restoration and manual-interaction callbacks |
| Coordinator | App ownership/state, selected-cell Analyst requests, typed reply presentation, example picker, Analyst-only width, active-layer tutorial, integration/browser checks and package |

No agent owns scientific data changes. Snapshot, basemap, Parquet, model/metrics/ranks, export timestamps, data adapters, analysis projection and dependency locks remain protected.

## Verification sequence

1. Reproduce V2 Inspect detail density, cleared-context shortcut behavior, copy/paste mismatch, example placement and selection/control visibility using the real compiled baseline.
2. Verify positive `r-335_c41`, zero `r-422_c45`, tiny positive `r-409_c154`; use labelled fixtures only in tests for absent missing/tied/eligibility states.
3. Check information/dialog keyboard paths, actual clipboard paste, source conflicts, frozen replies, map instance/camera preservation, single-cell 50 km scale versus all-target fit, and tutorial restoration/cancellation.
4. Review 1440×900, 1280×800, 1024×768 and 390×844. Capture real before/after images and record loaded assets and view state.
5. Run required frontend and repository gates, protected-file parity, a clean extraction/rebuild and the exact documented local static command. Preserve historical V2 reports unchanged.

Final results and known limits belong in `V3_UI_REVIEW.md`; this plan is not evidence that a check passed.
