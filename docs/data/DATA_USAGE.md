# Processed data: what GeoMine uses and what is useful next

Reviewed **4 December 2026** against the supplied `processed.zip`, the unchanged `geomine-ui-ux-refresh` baseline, and the preserved V2 package; the V3 continuation below records the current UI consumption. This is the maintained data-use record for the UI. The machine-readable [audit](DATA_USAGE_AUDIT.json) contains every archive filename, byte count, SHA-256, Parquet schema, row count, ID comparison, and validation result. Existing provenance remains in [DATA_LINEAGE.md](DATA_LINEAGE.md).

> **Repository integration note - 5 December 2026.** The V3 frontend, snapshot and this data-use record were imported into the canonical GeoMine repository. The three Parquets were reused in place and were not overwritten by the donor copy. The browser snapshot is unchanged and its manifest inputs/code/outputs still match the local canonical files. The separate distance Parquet remains API/validation-only. See [DATA_LINKAGE](../phases/p3/p3-map/merge/integration-v3/DATA_LINKAGE.md) and [INTEGRATION_REPORT](../phases/p3/p3-map/merge/integration-v3/INTEGRATION_REPORT.md) for the local path/hash map and measured checks. The archive-specific statements below describe the donor review history, not a new data import.

## V3 continuation — 4 December 2026

**VERIFIED_LOCAL:** V3 reuses the same exported snapshot and all three existing Parquets. No additional uploaded dataset was selected, imported into the UI, reprocessed or used to alter a score. The original archive audit below remains the authority for the full 14-entry / 12-payload inventory. V3 verifies byte parity with the current V2 baseline; it does not claim a new raw-data audit.

| V3 interaction | Actual data used | Boundary |
|---|---|---|
| Inspect and Input values | The selected cell’s canonical explanation; metadata component definitions, feature names, units and limits | Eligibility combines the coverage flag, missing-list membership and finite-value checks. Stored components/scores are never replaced by the display calculation. |
| Explain this cell · Demo | Existing adapter `lookup` and `explain` for the explicitly requested cell; current mode/model/revision/export metadata | A separate deterministic action. Values and source context are frozen; the ten original prepared scenarios are unchanged. |
| Copy → Search | Full-precision cell centre, ID and scientific source identity; current loaded grid and existing projection logic | Compatible references resolve locally. Conflicts are rejected; different/unverifiable supplied identities require an explicit current-model decision. No historical score is invented. |
| How to read this scale | Current loaded layer and valid current cell, otherwise the first actual loaded grid cell; only its required explanation | No fabricated demonstration cell, missingness pattern, coverage percentage or regional aggregate. |
| Show on map | Answered cell coordinates or existing saved target coordinates | View resolution and camera change only; OpenLayers Canvas geometry, raster proxies and E2 values are unchanged. |

The [V3 parity record](../phases/p3/p3-map/merge/p3-inspect-v3/SOURCE_PARITY.json) verifies all 382 protected files in 11 inherited groups, including all 345 snapshot files, processed tables/manifests, scientific source, adapters, metrics, candidates and dependency pins. The selected model remains `phase-b3-v1`; the snapshot export remains `2026-12-04T10:40:30Z` and source revision remains `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58`.

The useful-future-data list below remains the **V2 Section 14 roadmap**. V3 Section 14 is a handoff specification and does not authorize those scientific features.

## 1. Current decision

**Keep the current serving inputs and snapshot.** The archive contains exact copies of all three Parquets already included in this package. It provides additional historical and comparison tables, but it does not require a data replacement or export. No dataset bytes, score, rank, geometry, feature eligibility, target membership, or generation manifest changed in this review.

The distinction between package contents and runtime use matters:

- **Two Parquets produced the current snapshot:** the selected B3 cell table and Phase 1B deposit audit. Reviewed configuration, metrics, saved-candidate CSV, and manifests are additional non-Parquet inputs.
- **A third Parquet is included and validated:** the full Phase 2 distance table, restored after the original snapshot was generated. The browser does not read it, and its restoration did not enable dynamic candidate searches.
- **The browser reads local JSON/GeoJSON, not Parquet.** Its map values, explanations, deposit points, and saved candidates come from the frozen snapshot. The original export was generated at `2026-12-04T10:40:30Z` for `phase-b3-v1`.
- **The upload has 14 Parquet entries, representing 12 distinct payloads.** Two root-level Phase 1A files duplicate their phase-folder counterparts. The other historical files were inspected in separate staging, not copied into the app's scientific data directories.

## 2. The three Parquets included in the package

Paths below are relative to the project root.

| Dataset | Verified contents | Actual use now | Useful boundary |
|---|---|---|---|
| [data/processed/phase-b3/phase_b3_cells.parquet](../../data/processed/phase-b3/phase_b3_cells.parquet) | 30,380 rows, 58 columns; one unique cell ID per row; selected model `phase-b3-v1` | Primary source for exported cell geometry, E2 score and percentile, four components, eight criterion values/flags, canonical explanations, positive-cell labels, and the per-cell GA final reference | The stored selected score is `improved_baseline_score`, with `selected_percentile`. Other model fields are not alternative UI rankings. |
| [data/processed/phase-1b/phase1b_deposit_audit.parquet](../../data/processed/phase-1b/phase1b_deposit_audit.parquet) | 43 audit rows, 10 columns; canonical `in_footprint` filter returns 28 IOCG records | Source of exported named deposit markers; coverage reconciliation with the 25 positive grid cells | 27 of the 28 display records fall in modelled cells, representing 25 unique positive cells. Starra is displayed but outside serving support. The full 43-row audit is not the map overlay. |
| [data/processed/phase-b3/phase_b3_deposit_distances.parquet](../../data/processed/phase-b3/phase_b3_deposit_distances.parquet) | 30,380 rows, 2 columns; exact serving ID set; finite nonnegative distances in metres | Included provenance/validation artifact. It confirms saved distances; not an original snapshot input or browser-loaded table | Distances are from cell centroids to all 1,069 coordinate-valid workbook records across commodities. The table contains distance, not the nearest record's name or ID. A future audited export or validated API extension is required for arbitrary-cell distance display. |

Exact SHA-256 values, each matching the newly supplied archive:

```text
B3 cells       761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a
Deposit audit  49ec65c8a09392eaf5f089b3196cd24215ff50dc49fec589544f57d0b625ff52
Distances      96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509
```

The matching Phase 1B manifest, expert schema, and Phase 2 distance manifest also match the package byte for byte. The [distance restoration review](../phases/p3/p3-map/merge/p3-refresh/DISTANCE_ARTIFACT_REVIEW.md) records the previous full-table validation and exact agreement with all 20 saved distances. The workbook-to-distance computation inherits its producer provenance; it was not rerun here.

## 3. What the browser actually consumes

Runtime behavior is defined by [SnapshotAdapter](../../frontend/src/data/snapshot.ts); the conversion is defined by the unchanged [exporter](../../scripts/export_phase3_snapshot.py) and [canonical serving contract](../../src/geomine_iocg_prospectivity/serving_contract.py).

| Snapshot or context artifact | Runtime use |
|---|---|
| `frontend/public/snapshot/metadata.json` | Model/version, counts, component definitions, validation metrics, limitations, source hashes, export time, and capability flags. |
| `frontend/public/snapshot/grid.json` | All 30,380 cell IDs, indices/centroids, selected score/percentile, four component arrays, positive-cell flags, and explanation-chunk IDs. Exact EPSG:3577 cell corners are reconstructed from the fixed 5,000 m grid and transformed for display. |
| `frontend/public/snapshot/explanations/*.json` | Canonical per-cell criteria, component evidence, limiting/favourable evidence, coverage state, and GA final reference. The adapter loads bounded spatial chunks on demand; it does not load the full 338-chunk explanation set at startup. |
| `frontend/public/snapshot/deposits.geojson` | 28 named IOCG point records at their audited positions. No exported subtype property. |
| `frontend/public/snapshot/targets.json` | The 20 verified saved candidates, preserving rank/order, cell IDs, scores, reasons, and distance values. The UI's “Candidates” label does not change this internal filename or selection policy. |
| `frontend/public/basemap/{land,coastline,boundaries,towns}.geojson` | Local Natural Earth cartographic context, including ten sourced town points. Town coordinates are not model scores or evidence predictors. They are distinct from the two exact review-point coordinates. |

`positive-cells.geojson` is an exported audit/reference artifact. The current snapshot adapter derives the same 25 positive-cell centroid markers from `grid.json` rather than fetching that file. `geometry-fixtures.json` supports verification; it is not a scoring input. Snapshot `manifest.json` records provenance and output hashes; its presence does not mean the browser performs a cryptographic verification of every downloaded resource.

The original snapshot has **344 declared outputs plus its manifest: 345 files, 72,908,985 bytes**. Every file still matches the previous UI-refresh baseline. All seven recorded input hashes and all 344 output hashes were checked. The manifest's SHA-256 remains `e8370646b57c995ecd251c9974c8064ee9ff4de1a9a6216ef0a41dc885b307c6`.

The original manifest's distance-table absence describes the export-time state. It is intentionally retained alongside the later restoration addendum. Adding the distance file to an old input list or changing its generation timestamp would misrepresent that history.

## 4. Complete uploaded Parquet inventory

These paths are **inside `processed.zip`**, not a claim that every file is bundled with the UI. Column counts include identifiers and flags.

| Archive path below `processed/` | Rows × columns | Useful purpose | Current UI use |
|---|---:|---|---|
| `phase-b3/phase_b3_cells.parquet` | 30,380 × 58 | Selected E2 serving source and canonical evidence | Used to generate current snapshot. |
| `phase-b3/phase_b3_deposit_distances.parquet` | 30,380 × 2 | Audited post-score distances for all serving cells | Included/validated; not read by browser. |
| `phase-1b/phase1b_deposit_audit.parquet` | 43 × 10 | Regional IOCG record audit, names, types, footprint/support flags | Used to generate 28 display records. |
| `phase-1b/phase1b_cells.parquet` | 30,380 × 22 | Regional four-criterion precursor, grid and label audit | Historical reference; all 22 columns exactly match the corresponding B3 columns. |
| `phase-1b/phase1b_baseline.parquet` | 30,380 × 6 | Earlier E0 components and baseline score | Historical comparison, not the selected E2 score. Its `baseline_score` matches the historical field retained in B3. |
| `phase-1b/phase1b_expert_comparison.parquet` | 30,380 × 16 | Five GA expert outputs, each with validity/missingness flags | Useful future comparison source. Only its final-output values already appear via B3 per-cell explanations; the table itself is not consumed by the current app. |
| `phase-1b/phase1b_folds.parquet` | 30,380 × 6 | Stored west/east validation assignments: 16,982 west, 13,398 east | Scientific validation reference, not a score or UI filter. |
| `phase-1b/phase1b_predictions.parquet` | 30,380 × 37 | Earlier baseline/GA values, out-of-fold logits, full-data fitted ranking and four contributions | Historical model-comparison evidence. Full-data fitted ranks are not held-out performance or selected E2 ranks. |
| `phase-1a/phase1a_cells.parquet` | 17,830 × 22 | Earlier, narrower supplied-polygon grid, four criteria and 14 positive cells | Historical reference only; not a substitute for the regional B3 table. |
| `phase-1a/phase1a_deposit_audit.parquet` | 29 × 9 | Earlier candidate record/footprint audit; 16 records inside that earlier footprint | Historical reference, not the current overlay or all-commodity distance population. |
| `phase-1a/phase1a_expert_comparison.parquet` | 17,830 × 16 | Earlier-footprint GA expert-output comparisons | Historical comparison only. |
| `phase-1a/phase1a_footprint_audit.parquet` | 29 × 42 | Deposit point checks against the polygon, selected cells and 31 raster-validity flags | Useful evidence of the footprint investigation; does not measure fractional raster coverage across a 5 km cell. |
| `phase1a_cells.parquet` | 17,830 × 22 | Exact duplicate of `phase-1a/phase1a_cells.parquet` | Redundant legacy path, not an additional dataset. |
| `phase1a_deposit_audit.parquet` | 29 × 9 | Exact duplicate of `phase-1a/phase1a_deposit_audit.parquet` | Redundant legacy path, not an additional dataset. |

The ZIP is **4,055,379 bytes**, contains **37 files / 41 entries**, and expands to **4,217,813 bytes**. Besides the 14 Parquets, it contains 12 `.dvc` pointers, ten JSON documents and one README. Its SHA-256 is `5305bbb6080ac2a928b8925a7dbbaa15e17f699ee976131a0ffc7e4c1a4e2ece`. No unsafe relative paths or symlinks were found.

All 12 pointer MD5 values and sizes match their supplied payloads. This verifies the supplied pairs; it is not a DVC remote retrieval or a live-repository status check. Ten available output records from the phase-organized Phase 1A/1B manifests match their hashes and sizes. Historical flat output paths in these manifests predate the phase-folder organization.

The root-level Phase 1A JSONs are **not duplicate metadata**: the lightweight manifest and older schema differ from the phase-organized versions. In particular, the older schema says `PENDING_PROVENANCE`; the phase-folder schema says `OWNER_APPROVAL_PENDING` and `training_allowed: false` for the four provisional criteria. Preserve these as historical records. They do not supersede the selected B3 [feature configuration](../phases/p1/phase-b3/feature_config_v1.json).

### A real cross-phase difference

All 17,830 Phase 1A IDs are contained in the B3 grid, but Phase 1A is not a value-identical subset. Its four criterion arrays differ from B3 in 754 S6, 1,957 D3, 1,986 P3, and 272 T1b1 rows. Maximum absolute differences are approximately 0.6340, 0.3774, 0.2372, and 1.8556 respectively, in the 0–1,000 criterion scale. The other common columns agree after matching cell IDs. The cause was not re-investigated through raster processing.

This is a reason to retain version boundaries, not a reason to alter the current model. Do not merge Phase 1A values into B3 merely because cell IDs match. The regional Phase 1B criterion/label/geometry columns, by contrast, match B3 exactly.

## 5. Fields that must retain their scientific roles

The selected E2 calculation uses eight criterion values arranged into four components: each component is the maximum of its two criterion values divided by 1,000. The stored score is `100 × (source × energy × pathway × deposition)^(1/4)`. The UI serves stored, validated results; it does not refit or select another model from the extra archive columns.

- `baseline_score`, `bagged_logit`, `bagged_percentile`, `bagged_intercept`, and `contribution_*` in B3 are historical/alternative-model fields. They are not replacements for `improved_baseline_score`, `selected_percentile`, or geological component explanations.
- `expert_iocg_final` and the four `expert_iocg_final_*_norm` outputs are **comparison only**. Their supplied expert schema explicitly sets `training_allowed: false`. They are not predictors, labels, or evidence that attributes an E2–GA difference to a particular component.
- The regional GA final values exactly match the final-output field in B3 and Phase 1B predictions. Their observed range is about 0.009953–0.669996 in original raster units. The schema does not establish a calibrated common scale with E2; numerical magnitude should not be compared with an E2 score out of 100.
- `known_iocg` and `label_status` describe positive/unlabelled validation labels. Unlabelled is not confirmed negative. Deposit positions, distances, and label fields must not become score predictors through a UI convenience feature.
- Criterion `coverage_*` / `missing_*` and component `complete_*` are Boolean validity/completeness flags. All eight criteria are valid for all current serving rows. That does not establish measured within-cell coverage, confidence, or label independence. `thin_coverage` remains `null` / not assessed.
- A valid zero differs from missingness, outside support, and evidence of mineral absence. No interface should turn the large zero-score percentile tie into positive prospectivity evidence.

Starra illustrates the boundary: the exported deposit record has cell ID `r-473_c174`, at latitude `-21.681813`, longitude `140.482138`. That ID is outside the serving cell set. A searchable/displayable record does not acquire a score through its name or marker.

## 6. Useful future work — Section 14 roadmap only

The new archive makes some source availability more explicit. These are **not implemented or enabled by this review**, and must remain capability-gated.

| Future feature | Source availability | Work still required |
|---|---|---|
| Two-cell evidence comparison | Existing canonical explanations contain the required values | Define the two-cell interaction and missing/zero rules; preserve source/version context. No whole-region inference from two cells. |
| Distance for any selected cell | Full validated 30,380-row distance table is included | Audited export or explicit API contract addition, units/provenance, and missing-state handling. The table cannot name the nearest deposit. |
| IOCG subtype filtering | Audit contains `Principal deposit type`; canonical loader returns `deposit_type`. Selected display records comprise 18 Tennant Creek-type and ten Ernest Henry-type records | Explicit export/API field, capability check, value review, and filter semantics. The current `deposits.geojson` omits subtype and `hasDepositSubtypes` is false. |
| Individual criterion maps | All eight criterion arrays exist in B3; selected-cell values are already in explanations | Audited compact arrays, metadata, units, scales, missingness, and manifest. Do not load every explanation chunk to simulate a map layer. |
| GA final or component comparison maps | Full regional table of five GA outputs is present in the new upload; final GA also exists in B3 | Verify the intended reference display/units and provenance, add explicit exported arrays and capabilities, and preserve comparison-only status. `hasGaGrid` remains false. Component-output availability alone does not justify causal explanation of model differences. |
| Dynamic candidate filtering | Full distance table and matching manifest now exist | Validated backend integration and policy/adapter tests. Current snapshot retains exactly 20 saved candidates, the 10 km exclusion and 20 km spacing; no browser-side recomputation was introduced. |
| Region-wide questions or live Analyst | Stored data can support carefully specified future tools | Explicit aggregations, tool schemas, data scope, provenance, failure semantics and separate live-system acceptance. The current Analyst is a prepared scenario demo. |

This archive does **not** supply measured fractional coverage, discovery probabilities, an independently validated untouched final test, drillhole/grade/tonnage data, live prices, a live AI service, raw imagery, terrain, roads or fault-vector layers. The footprint audit's raster names are not those rasters. The all-commodity workbook population is recorded in distance provenance; the two-column distance table does not contain the 1,069 source records. Raw processing is unnecessary for this UI task and was not performed.

## 7. Maintenance and verification boundary

This review ran the unchanged canonical `load_serving_cells`, `load_known_deposits`, and `load_deposit_distances` functions against the staged archive inputs and matching package manifests: all passed. It also checked all Parquet schemas/counts/IDs, duplicate payloads, current source identity, pointer sizes/hashes, cross-phase common fields, original snapshot inputs/outputs, and byte parity with the prior UI package. Scientific Python sources, exporter, basemap builder, requirements, and frontend package/lock files remained unchanged at this audit.

No model training, workbook-to-distance regeneration, raster job, snapshot export, live API run, or schema expansion formed part of these checks. Source presence is distinct from a tested feature. Any future authorized export should produce a new manifest with its actual inputs and timestamp, and update this document's current-use tables together with the adapter capability flags. Historical manifests and restoration records should remain intact.
