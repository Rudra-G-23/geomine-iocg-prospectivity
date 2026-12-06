# Scientific source and artifact parity — V2

**Status: VERIFIED_LOCAL. Review date: 4 December 2026.**

The V2 working copy was compared directly with the preserved `geomine-ui-ux-refresh` baseline. All **382 protected files across 11 groups are byte-identical**. No unexpected scientific, data, adapter or dependency mismatch was found. This report is a new comparison; prior Phase 3 and refresh reports remain historical records.

## Protected scopes

| Scope | Files | Bytes | Result |
| --- | ---: | ---: | --- |
| Canonical scientific Python | 4 | 34,485 | Identical |
| Existing scientific adapters | 6 | 29,439 | Identical |
| Complete browser snapshot | 345 | 72,908,985 | Identical |
| Local basemap assets and notices | 6 | 53,794 | Identical |
| Processed Parquets and manifests | 8 | 1,501,477 | Identical |
| B3 metrics, targets and manifest | 3 | 8,626 | Identical |
| Scientific export scripts | 2 | 35,676 | Identical |
| Model feature configuration | 1 | 1,171 | Identical |
| Dependency locks and pins | 4 | 63,921 | Identical |
| Existing scientific regression files | 2 | 23,066 | Identical |
| Historical third-party notices | 1 | 52,697 | Identical |

The complete snapshot comparison includes all explanation chunks, grid values, deposit records, saved candidates, metadata, geometry fixtures and the original manifest. The basemap comparison includes all four GeoJSON assets, the source manifest and Natural Earth notice. Processed data includes the three Parquets, including the restored full distance table.

The existing adapter modules checked are `api.ts`, `http.ts`, `index.ts`, `projection.ts`, `snapshot.ts` and `types.ts`. `glossary.ts` is presentation vocabulary and intentionally outside that group. The bundled canonical Python code and existing scientific regression files are unchanged.

## Geometry and important file identities

The entire polygon-generation module `frontend/src/data/projection.ts` is byte-identical. Its `makeGeometry` function was also compared as an exact source slice: **1,654 bytes**, SHA-256 `5070b44190cd91aac78a7d4bab22fe0466c7dae0e73659f5aa3b7df02ba6ba63`. Coordinate transformation, grid-origin/resolution conventions, negative-row flooring and shared-corner construction therefore retain the previous implementation. This is preservation evidence, not a newly executed geometry benchmark.

| File | Bytes | Preserved SHA-256 |
| --- | ---: | --- |
| `frontend/src/data/projection.ts` | 3,560 | `fc71e931a7bee4255ace48502793d910b745a945ad3013e900008787680b76a8` |
| `data/processed/phase-b3/phase_b3_cells.parquet` | 1,169,014 | `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a` |
| `data/processed/phase-1b/phase1b_deposit_audit.parquet` | 6,176 | `49ec65c8a09392eaf5f089b3196cd24215ff50dc49fec589544f57d0b625ff52` |
| `data/processed/phase-b3/phase_b3_deposit_distances.parquet` | 257,371 | `96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509` |
| `frontend/package-lock.json` | 62,831 | `245a29980c83696357b6ac4462bf69b6b31fb7b4d90cce1dfc4c73fcaa6cd322` |

## Preserved results and dependencies

Metadata still describes E2 `phase-b3-v1`, 30,380 cells, 28,040 valid zero scores and 2,340 positive scores. All 20 candidate records retain their complete values and ordering. The snapshot remains `targetMode: saved` under its original 10 km exclusion / 20 km spacing rule. The full distance Parquet remains present and unchanged; its presence does not enable dynamic browser filtering.

`frontend/package.json`, `package-lock.json`, `.nvmrc` and `requirements-export.txt` match the baseline exactly. Runtime pins remain React 19.3.1, OpenLayers 10.11.0 and Proj4js 2.23.0; development pins remain Vite 8.4.1, TypeScript 7.0.2 and Vitest 5.1.2. The declared Node engine is `>=24.0.0 <25`; `.nvmrc` remains `24.22.3`. No new runtime dependency was introduced.

## Method and boundaries

[SOURCE_PARITY.json](SOURCE_PARITY.json) records both baseline/current group hashes, counts, byte totals, individual critical-file hashes, exact geometry-helper identity, dependency pins and the observed frontend change list. Each group hash is SHA-256 of sorted scope-relative path, NUL, decimal byte size, NUL, per-file SHA-256 and newline. Only generated `__pycache__` entries are excluded from these scoped trees.

The changed UI, map styling, search helpers, prepared-example presentation and new focused tests are intentional and outside the protected groups. Their correctness and visible results are covered separately by the integrated validation. This read-only comparison did not build the frontend, start an API, run model training, regenerate an export, process rasters or conduct browser acceptance. Byte parity preserves the existing scientific results and assumptions; it does not resolve the unconfirmed workbook datum, unassessed fractional coverage or future live-analyst requirements.

## Final source recheck after browser QA

The frozen source was rechecked on 4 December 2026 after the map tooltip correction and final presentation helpers/tests. **All 382 protected files across 11 groups still match the baseline byte for byte**, including the entire projection module and exact `makeGeometry` function.

The observed frontend change inventory now includes `map/displayPreferences.test.ts` and `components/evidence-format.ts`, in addition to the previously recorded presentation/search changes. The JSON records the current complete added/changed/removed lists.

The `MapView` hover-tooltip correction occurred after the original parity pass: labels now clear when the pointer leaves, selection/focus changes, deposits change, or the map moves/resets. That presentation-state fix is outside the protected scientific scopes; those scopes were rehashed afterward. This recheck made no source/test edits and ran no build. Final integrated browser/API/build evidence remains the coordinator's validation responsibility.

## Final keyboard-focus recheck

After the coordinator's final keyboard QA, `SearchDialog.tsx` added explicit Tab/Shift+Tab wrapping and `tabIndex={-1}` on the combobox popup. This followed the earlier `MapView` tooltip fix. The final source was read and all protected scopes were rehashed after both corrections: **all 382 files across 11 groups still match the preserved baseline**, including exact projection-module and `makeGeometry` identity.

The JSON frontend inventory is refreshed and also records the current full `frontend/src` tree hash plus the corrected dialog's source hash. These identify the reviewed presentation source; they are not claims that changed UI files match the baseline. This documentation pass changed only the two parity reports and did not edit source/tests or run a build. Final keyboard interaction and integrated build results are recorded by the coordinator.
