# UI/UX refresh validation

**Date: 4 December 2026. Status: implementation, source parity, regressions, browser review and clean-package checks completed.**

The refreshed production application was exercised with the real, unchanged E2 snapshot. The checks cover layout, the ten scripted examples, map actions, captured answer context, failure states, contrast and runtime behaviour. They do not establish a live AI analyst, live API integration, Docker operation or geological model improvement. The [original Phase 3 validation report](../../PHASE3_VALIDATION.md) remains a historical record; this document records the refresh separately.

## 1. Environment and automated checks

The actual production builds were served locally and inspected at **1440 × 900**, **1024 × 768** and **390 × 844 CSS pixels** through the browser harness. These were actual application viewports, not generated or scaled design mockups. The browser reported Chrome 156 on Linux, 9 logical processors and 8 GB device memory. Those are the test environment's reported values, not a measurement of the owner's laptop.

| Check | Actual result |
|---|---|
| Frontend typecheck | PASS |
| Full frontend suite | **36 tests passed**: 13 existing adapter/geometry tests and 23 scripted-analyst tests |
| Production build | PASS |
| Existing Python snapshot suite | **20 tests passed; 5.61 seconds in the clean extraction** |
| Ruff format check | PASS; 7 Python files already formatted |
| Ruff lint | PASS |
| Scientific source and artifact parity | PASS; unchanged groups detailed in section 2 |

The frontend commands were `npm run typecheck`, `npm test` and `npm run build`, run from `frontend/`. The Python regression suite is `tests/test_snapshot.py`, run using the existing pinned export environment. No Python implementation changed, no model was retrained and no raw raster pipeline was run. Reproduction commands and environment setup are in [LOCAL_RUN.md](LOCAL_RUN.md).

The recorded Ruff commands, run from the package root with the adjacent existing environment, were `uv run --no-project --python ../.venv-export/bin/python ruff format --check .` and `uv run --no-project --python ../.venv-export/bin/python ruff check .`. The portable local-run guide creates that environment inside the extracted package instead.

The 23 new focused tests bind to real snapshot files. They cover all ten scenario results and action descriptors, exact aliases, unsupported input without extra reads, frozen context, cleared selection, saved/API separation, malformed or unavailable evidence, tied maxima, zero versus missing, stale model versions, read failure and cancellation. Static React rendering checks selected visual output; it does not substitute for the browser checks below. See [ANALYST_DEMO.md](ANALYST_DEMO.md).

## 2. Scientific preservation and restored distance evidence

The independent [source-parity review](SOURCE_PARITY.md) found every one of the **345 existing snapshot files**, all **6 basemap files**, the **4 bundled canonical Python files** and the **6 existing TypeScript data modules** byte-identical to the previous final package. Original cell/audit Parquets, feature configuration, metrics, saved targets, export scripts and dependency locks also match. The canonical Python copies were additionally compared with the original reviewed source archive. Exact counts, bytes and hashes are in [source-parity.json](source-parity.json).

The existing 30,380 cells, five scalar views and canonical explanations retain their values. The 28 IOCG record markers, 27 covered records, 25 unique positive serving cells and 20 saved targets keep their distinct meanings. Valid zero, missing evidence, unlabelled cells, outside-grid locations and unknown thin coverage remain separate states.

The separately restored distance Parquet matches the reviewed manifest exactly: 257,371 bytes, 30,380 unique cell IDs and SHA-256 `96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509`. Original canonical readers passed, and all 20 saved target distances match with **0 metres maximum difference**. This preserves the producer's reference to all 1,069 coordinate-valid workbook records across commodities. It is not a new workbook-distance computation or a predictor. See [DISTANCE_ARTIFACT_REVIEW.md](DISTANCE_ARTIFACT_REVIEW.md).

The original snapshot metadata and generation manifest remain unchanged, including `targetMode: saved`. The restored artifact does not enable dynamic snapshot filters. The workbook datum, parent-source provenance and development-selection limitations remain unresolved by this presentation work.

## 3. Before/after layout and screenshots

The desktop and laptop pairs use the same Prospectivity layer and saved target `r-332_c101`, followed by the full-study reset action. The mobile pair uses the default Tennant Creek acceptance cell, `r-422_c45`, on the same layer. Additional desktop zero-score captures preserve the default acceptance example.

**The literal geographic viewport bounds are not identical between the old and new layouts.** Both use the full-study reset operation, but the canvas aspect ratios and available map area differ. The captures compare the same data, layer, selection and reset workflow; they are not pixel-aligned geographic comparisons. The actual bounds are retained in [before-metrics.json](before-metrics.json) and [after-metrics.json](after-metrics.json).

| View and state | Before | After |
|---|---|---|
| Desktop, 1440 × 900, saved target | [Before desktop](screenshots/before-desktop.jpg) | [After desktop](screenshots/after-desktop.jpg) |
| Desktop, zero-score example | [Before zero](screenshots/before-desktop-zero.jpg) | [After zero](screenshots/after-desktop-zero.jpg) |
| Laptop, 1024 × 768, saved target | [Before laptop](screenshots/before-laptop.jpg) | [After laptop](screenshots/after-laptop.jpg) |
| Mobile, 390 × 844, default cell | [Before mobile](screenshots/before-mobile.jpg) | [After mobile](screenshots/after-mobile.jpg) |
| Desktop target list | [Before targets](screenshots/before-targets.jpg) | [After targets](screenshots/after-targets.jpg) |

Measured results from [layout-measurements.json](layout-measurements.json):

| Observation | Result |
|---|---|
| Desktop map canvas | **1032 × 550 → 1040 × 746 px**, approximately **36.7% more area** |
| Desktop header | 76 → 56 px |
| Desktop inspector | 400 px wide; score, four component bars and coverage visible before scrolling |
| Desktop coverage section | Bottom at approximately **710 px**, within the 900 px viewport |
| Desktop selected-target view | **Six complete target rows visible**, including the expanded selected row |
| Laptop | 344 px contextual panel and 680 × 614 px map; longer evidence uses internal panel scrolling |
| Mobile map | **380 px actual canvas height**; legend begins at y = 480 px, directly below the canvas |
| Mobile analyst composer | Observed at approximately **y = 630–762 px** in the inspected analyst state, within the 844 px viewport |
| Whole-document width | `scrollWidth` equals `clientWidth` in the recorded desktop, laptop and mobile states; no horizontal overflow |

The 390 px browser viewport reports a 375 px document client width because of its scrollbar. This is recorded explicitly rather than treated as a 390 px content width. The desktop, laptop and mobile records all retain 30,380 rendered features. Mobile zoom controls measured 44 × 44 px. The legend occupies its own row, with map attribution inside the actual map. These observations do not imply that every compact desktop control has a 44 px hit area.

Further actual captures show the [Analyst welcome](screenshots/after-analyst-welcome.jpg), [five saved targets](screenshots/after-analyst-targets.jpg), [validation response](screenshots/after-analyst-validation.jpg), [product explanation](screenshots/after-explanation.jpg), [mobile analyst](screenshots/after-mobile-analyst.jpg), [Model & data](screenshots/after-model.jpg) and [Help](screenshots/after-help.jpg). This was an informal task walkthrough, not a measured user study.

## 4. Scripted UI scenarios

All ten prepared examples were rendered in the actual browser. The [saved DOM transcripts](scenario-browser-checks.json) record the questions, answered cell and visible text. Source-field and action-descriptor parity is covered by the focused tests. “PASS” below means the specified scripted behaviour was observed; an honest unavailable answer is the expected result for unsupported capabilities.

| # | Scenario | Result and observed evidence |
|---:|---|---|
| 1 | Cloncurry | **PASS.** `r-451_c175`, score 0.0, tied percentile 46.15; components 1.000 / 0.336 / 1.000 / 0.000. Canonical evidence and Show cell action refer to that cell. |
| 2 | Five targets | **PASS.** First five saved ranks, actual coordinates/scores/distances and 10 km exclusion / 20 km spacing. One requested fit shows five numbered highlights. Clicking badge 4 selected `r-430_c136`. |
| 3 | Validation | **PASS.** E2 west/east AUC 0.581 / 0.761, top-10%-area capture 25.1% / 60.0%, and 15 / 10 held-out positive cells. Separate scales and development-selection caveat are visible. |
| 4 | Regional comparison | **PASS, unavailable.** Undefined regional boundaries and absent aggregates are explained. No point substitution, invented mean or count appears. |
| 5 | Tennant Creek | **PASS.** `r-422_c45`; Source 1.000 is set by the actual Solid Geology source criterion, 1000.0 versus 0.0. Maximum operation and zero-deposition limit are explicit. |
| 6 | Drill holes | **PASS, unavailable.** Missing drilling data is not answered as zero holes. |
| 7 | Copper price | **PASS, unavailable.** No current source is connected; no guessed price, financial chart or fake retrieval appears. |
| 8 | Reliability | **PASS, not assessed.** Saved target displays 85.0 / 100, actual 8/8 criterion availability and **Thin coverage: Not assessed**. Availability is not labelled confidence or fractional coverage. |
| 9 | GA comparison | **PASS, limited comparison.** E2 85.0 / 100 and GA 0.1753 in original raster units are separately labelled. No calibrated gap, GA component attribution or common probability scale is invented. |
| 10 | Orebody probability | **PASS, unsupported inference.** Relative ranking is not converted into calibrated probability or 10 Mt tonnage. The answer explicitly does not claim a live-AI robustness test. |

The values above are formatted display values, not replacements for stored precision. Fractional tie-aware capture is never converted to a fabricated integer count of recovered deposit records.

## 5. Context, map actions and failure states

[interaction-checks.json](interaction-checks.json) and [form-and-source-checks.json](form-and-source-checks.json) record these actual interactions:

- An existing reliability answer remained unchanged after selection moved to Cloncurry. The Cloncurry evidence disclosure retained selection-at-request `r-332_c101`, answered cell `r-451_c175`, model version and the exact explanation-chunk path.
- Clearing analyst context preserved map selection and produced the required no-context response for the reliability example. Unsupported arbitrary text produced the specified fixed preview response; an empty composer produced a validation message.
- All five layer changes preserved the selected cell, centre, zoom and target-fit request count. Panel changes did not initiate another fit. Clearing answers removed temporary target highlights.
- The numbered target action selected the underlying real cell. Final badge styling offsets the annotation by 16 px, with a leader and a dot at the true point; the stored feature coordinates remain unchanged.
- Invalid latitude was rejected. An outside-grid coordinate cleared selection and displayed no stale score. A valid bookmark restored the correct Cloncurry explanation.
- The source dialog showed the selected model, source revision and historical export timestamp. Escape closed the dialog. Overlay toggles preserved the selected cell.

A deliberately unavailable API-mode build displayed **Local API is unavailable**, retained the API mode label, exposed no snapshot-mode button and rendered no map. This tests a visible failure boundary, not successful live-service integration. Evidence: [api-failure-check.json](api-failure-check.json) and [screenshot](screenshots/after-api-unavailable.jpg).

## 6. Contrast, keyboard structure and motion

The computed-style audit covers **19 observed states and 739 grouped text foreground/background/font combinations**, with ancestor alpha compositing. It uses 4.5:1 for normal text and 3:1 for qualifying large text. **Zero failures remained; the lowest recorded ratio was 5.293:1.** The states include the inspector, all ten prepared responses, supporting pages, laptop/mobile views, final Send-hover/mobile-Analyst checks and the final opaque map-context label. See [contrast-audit.json](contrast-audit.json).

The audit caught a real Send-button hover problem: a generic hover rule put white text on a pale background. Explicit hover and disabled styles corrected it; the final hovered button used white text on `rgb(11, 91, 85)`. Canvas labels were reviewed separately from the DOM colour calculation. A small CSS refinement gave the map-context text an opaque white backplate with the existing secondary-text colour, avoiding reliance on the underlying Canvas colour. The final additional observed state checks that backplate; this text pair is approximately 6.89:1.

Source inspection confirms labelled inputs, visible focus styles, native dialogs/disclosures, a skip link, and a tab strip with Arrow/Home/End handling and linked panels. Escape closure was observed. Exact printed values and text accompany colour and graphical marks. These checks do not establish complete WCAG or assistive-technology conformance.

**Replay start, explicit Stop and cancellation on a changed selection were observed.** The optional sequence keeps the true values visible and unchanged. Source inspection confirms finite timing, CSS reduced-motion rules and the OpenLayers JavaScript path that uses immediate positioning under reduced motion. **Reduced-motion browser preference emulation was unavailable, so an observed preference-enabled run is not claimed.**

## 7. Runtime, local assets and performance

The recorded snapshot views requested only local assets and data: compiled application files, snapshot JSON/GeoJSON/chunks and the bundled basemap. Their inventories contain **no external resource URLs and no failed application resources**. This is evidence of local asset closure and observed requests; no physical network-disconnection experiment is claimed. The prebuilt preview has no external fonts, tiles, telemetry, LLM request or API-key dependency.

The final fresh review tab recorded **zero project console messages/errors**. It also recorded 211 browser-extension metadata messages, kept separate from project diagnostics rather than presented as application failures. See [browser-console-final.json](browser-console-final.json).

The paired warm-load comparison used the same reported browser environment and 1440 × 900 viewport. [paired-performance.json](paired-performance.json) preserves the samples:

| Observation | Previous build | Refresh |
|---|---:|---:|
| Reported map-ready time, one warm load | 1.610 s | 2.170 s |
| Five recorded layer-render times | 166–239 ms | 146–297 ms |
| Rendered cell features | 30,380 | 30,380 |

There is **no speedup claim**. These are single-run observations on a variable hosted environment, with different map area and fitted viewport bounds. They are not benchmark averages, cold-load guarantees, complete interaction-latency measurements or promises for an 8 GB laptop. The refresh's desktop map draws approximately 36.7% more canvas area. No model or raster computation occurs during these interactions.

The final responsive captures separately recorded ready times of 2.170 s at desktop, 2.655 s at laptop and 2.289 s at mobile dimensions. These individual capture observations are retained in [after-metrics.json](after-metrics.json), without a cross-device performance claim.

## 8. Future live analyst acceptance — not implemented / not run

The ten scripted results do not constitute live-agent acceptance. This refresh has no live LLM, `/ask` implementation, real tool-calling evaluation, unseen-question assessment or demonstrated adversarial robustness. Regional aggregation, a validated thin-coverage test cell and GA component attribution remain future capabilities. The prepared probability refusal proves only the intended scripted response.

Successful live API startup, dynamic target requests and Docker operation were not exercised by this refresh. No commit, push, deployment or publication is claimed. The restored distance artifact removes an earlier missing-file condition; it does not by itself establish those workflows.

## 9. Clean-package verification — complete

The refresh was packaged, freshly extracted and rebuilt from the unchanged lockfile. The delivered runtime, source, data, configuration and tests match those checked extraction inputs byte for byte. The final archive adds completed reports and has its own per-file delivery manifest; report completion does not change the tested application.

| Package check | Actual result |
|---|---|
| Fresh frontend dependency installation | **PASS.** `npm ci`: 73 packages installed, using the unchanged lockfile |
| TypeScript / focused tests / production build in the clean extraction | **PASS.** 36 tests; Vite rebuilt 306 modules |
| Rebuilt versus delivered preview | **PASS. All 355 files byte-identical**; no changed or missing files |
| Existing Python snapshot suite in the extraction | **PASS. 20 tests in 5.61 s**, with local extracted source imports and the existing pinned Python environment |
| Ruff format / lint in the extraction | **PASS.** 7 files formatted; no lint findings |
| Exact documented static-server command from a separate fresh extraction | **PASS. 18 checked responses returned HTTP 200** and matched extracted bytes |
| Required local payload | Checked index, compiled JS/CSS, favicon, metadata, manifests, full grid, deposits, positive cells, saved targets, basemap and three acceptance-cell explanation chunks |
| Server lifecycle | Bound only to `127.0.0.1:5173`; stopped after the check |
| Tested-input identity | All covered runtime/source/data/configuration/test files match the handoff payload; exact count and digest are in [package-verification.json](package-verification.json) |
| Archive integrity | ZIP CRC and each payload SHA-256 checked; dependency directories and generated caches excluded |

Executed command output and measured command durations are in [clean-package-results.json](clean-package-results.json). The dependency installation was fresh for Node; the Python checks reused the existing pinned export environment rather than claiming a fresh Python installation. All 355 rebuilt file contents match the application used for the final screenshots. Node was 24.22.3 and Python was 3.12.16.

[static-server-results.json](static-server-results.json) records the exact command, served paths, HTTP status, response byte hashes and local-only content policy. The server and HTTP client ran together within one sandbox network namespace. The final archive runtime/source identity is recorded in [package-verification.json](package-verification.json). The final delivery manifest lists every payload path, length and SHA-256, excluding its own entry to avoid self-reference.

The verified preview command, from the extracted package root, is:

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist
```

Open <http://127.0.0.1:5173>. No Node install or Python data libraries are needed to view the prebuilt application. The complete edit/rebuild sequence and integration limits are in [LOCAL_RUN.md](LOCAL_RUN.md).
