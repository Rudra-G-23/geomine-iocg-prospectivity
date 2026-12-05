# V3 change inventory

Verified locally on 4 December 2026 against the delivered V2 manifest. The preserved V2 workspace matches all **898 manifest payload files**. The comparison uses byte sizes and SHA-256, not modification times.

All **11 inherited protected groups / 382 files are byte-identical**. This includes scientific Python, serving adapters, full snapshot, local basemap, processed Parquets/manifests, B3 metrics/targets, export scripts, model feature configuration, dependency pins, existing scientific regressions and historical notices. No protected group was removed or narrowed. See [SOURCE_PARITY.json](SOURCE_PARITY.json). The existing snapshot output manifest also verifies **344/344 outputs**.

## Scope and exclusions

- Baseline: `docs/phases/p3-inspect-v3/v2-delivery-manifest.json`, copied from the delivered V2 manifest. Every baseline payload entry was independently checked against the preserved V2 directory before comparison.
- Dependency/cache directories (`node_modules`, Python caches, `.pytest_cache`, `.ruff_cache`, `.vite`, `.cache`, virtual environments and `.git`) and generated `.pyc`/`.tsbuildinfo` files are excluded. They are not deliverable source changes.
- The root `DELIVERY_MANIFEST.json` is self-excluded under the packaging convention. Its final replacement is coordinator-owned; this inventory does not claim the package is complete.
- `frontend/dist/` changes are counted together below. Source changes are listed individually; hashed build filenames and duplicated runtime assets are not expanded into hundreds of review rows.
- This report and `SOURCE_PARITY.json` are intentional new review artifacts. Their own bytes are not used to establish their own identity.
- This inventory was refreshed at the final V3 source and handoff freeze. The final delivery manifest and external verification receipt establish the archived payload; this report does not hash itself or the final ZIP.

## Counts by review area

| Area | Added | Changed | Removed |
| --- | ---: | ---: | ---: |
| Frontend source and focused tests | 17 | 15 | 0 |
| Instructions and delivery documentation | 1 | 5 | 0 |
| Existing documentation | 0 | 1 | 0 |
| V3 review evidence and copied baseline | 45 | 0 | 0 |
| Other project files | 0 | 0 | 0 |
| Generated local frontend build | 2 | 1 | 2 |

## Explicit source and documentation inventory

### Frontend source and focused tests

| Status | Path |
| --- | --- |
| Changed | `frontend/src/App.tsx` |
| Changed | `frontend/src/analyst/resolve.ts` |
| Changed | `frontend/src/analyst/types.ts` |
| Changed | `frontend/src/components/AnalystPanel.tsx` |
| Changed | `frontend/src/components/CellDetails.tsx` |
| Changed | `frontend/src/components/EvidenceVisuals.tsx` |
| Changed | `frontend/src/components/Icon.tsx` |
| Changed | `frontend/src/components/SearchDialog.tsx` |
| Changed | `frontend/src/map/MapView.tsx` |
| Changed | `frontend/src/map/map.css` |
| Changed | `frontend/src/search/localSearch.ts` |
| Changed | `frontend/src/styles/analyst.css` |
| Changed | `frontend/src/styles/app.css` |
| Changed | `frontend/src/styles/search.css` |
| Changed | `frontend/src/tests/presentation.test.ts` |
| Added | `frontend/src/analyst/presentation.ts` |
| Added | `frontend/src/analyst/selectedCell.test.ts` |
| Added | `frontend/src/analyst/selectedCell.ts` |
| Added | `frontend/src/components/AccessibleDialog.tsx` |
| Added | `frontend/src/components/CriteriaMaximum.tsx` |
| Added | `frontend/src/components/InfoPopover.tsx` |
| Added | `frontend/src/components/ScaleTour.tsx` |
| Added | `frontend/src/components/evidence-data.ts` |
| Added | `frontend/src/interactions/dataIdentity.ts` |
| Added | `frontend/src/interactions/scaleTour.test.ts` |
| Added | `frontend/src/interactions/scaleTour.ts` |
| Added | `frontend/src/map/viewActions.test.ts` |
| Added | `frontend/src/map/viewActions.ts` |
| Added | `frontend/src/search/cellTransfer.test.ts` |
| Added | `frontend/src/search/cellTransfer.ts` |
| Added | `frontend/src/styles/inspect.css` |
| Added | `frontend/src/styles/scale-tour.css` |

### Instructions and delivery documentation

| Status | Path |
| --- | --- |
| Changed | `.agents/context/GOAL.md` |
| Changed | `.agents/context/WORK_LOG.md` |
| Changed | `AGENTS.md` |
| Changed | `AI_USAGE.md` |
| Changed | `README.md` |
| Added | `.agents/prompts/p3-inspect-v3/GEOMINE_V3_BRIEF.md` |

### Existing documentation

| Status | Path |
| --- | --- |
| Changed | `docs/data/DATA_USAGE.md` |

### V3 review evidence and copied baseline

| Status | Path |
| --- | --- |
| Added | `docs/phases/p3-inspect-v3/BASELINE.json` |
| Added | `docs/phases/p3-inspect-v3/CHANGE_INVENTORY.md` |
| Added | `docs/phases/p3-inspect-v3/IMPLEMENTATION_PLAN.md` |
| Added | `docs/phases/p3-inspect-v3/INSPECT_NOTES.md` |
| Added | `docs/phases/p3-inspect-v3/MAP_NOTES.md` |
| Added | `docs/phases/p3-inspect-v3/SEARCH_NOTES.md` |
| Added | `docs/phases/p3-inspect-v3/SOURCE_PARITY.json` |
| Added | `docs/phases/p3-inspect-v3/V3_UI_REVIEW.md` |
| Added | `docs/phases/p3-inspect-v3/browser-checks.json` |
| Added | `docs/phases/p3-inspect-v3/browser-observations.json` |
| Added | `docs/phases/p3-inspect-v3/clean-package-results.json` |
| Added | `docs/phases/p3-inspect-v3/close-zoom-observation.json` |
| Added | `docs/phases/p3-inspect-v3/final-browser-addendum.json` |
| Added | `docs/phases/p3-inspect-v3/frontend-test-results.json` |
| Added | `docs/phases/p3-inspect-v3/prebuilt-startup-results.json` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-analyst-1024.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-analyst-1280.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-analyst-1440.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-analyst-selected-cell.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-close-selection.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-component-walkthrough.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-copy-search.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-evidence-details.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-examples.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-input-values.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-inspect.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-mobile-examples.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-mobile-input-values.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-mobile-inspect.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-palette-blues.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-palette-cividis.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-palette-viridis.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-regional-selection.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-saved-targets.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-tiny-analyst.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-tiny-positive.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-walkthrough.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/after-zero-cell.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/before-analyst-cleared-context.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/before-copy-search.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/before-evidence-details.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/before-input-values.jpg` |
| Added | `docs/phases/p3-inspect-v3/screenshots/before-inspect.jpg` |
| Added | `docs/phases/p3-inspect-v3/search-test-results.json` |
| Added | `docs/phases/p3-inspect-v3/v2-delivery-manifest.json` |

## Generated frontend build group

The baseline build contains 355 files; the current build contains 355. There are 2 added, 1 changed and 2 removed build entries, with 352 entries unchanged. These are build artifacts, not additional scientific inputs. Final build and served-package checks are reported separately by the coordinator.

## Validation and interpretation

- Focused rendered visual regression: `cd frontend && npm test -- src/tests/presentation.test.ts` — **13/13 passed**, exit 0. The added cases cover a synthetic tiny positive overall score and unavailable component/score states in the optional visual. Real snapshot fixtures remain unchanged.
- The complete projection module and `makeGeometry` function are byte-identical to V2. Display selection styling and camera behavior do not change projected cell polygons.
- Target order and every saved target field remain identical. Metadata retains its original model version, source revision, export timestamp, metrics and saved-only capability.
- No dependency pins changed. No data export, retraining, raw GIS processing or live API validation was performed for this report.

The machine-readable parity report records protected group hashes, critical-file hashes, dependency versions, snapshot manifest verification and the current frontend source-tree identity. Source edits after this inventory require refreshing that identity; protected data must continue to remain unchanged.
