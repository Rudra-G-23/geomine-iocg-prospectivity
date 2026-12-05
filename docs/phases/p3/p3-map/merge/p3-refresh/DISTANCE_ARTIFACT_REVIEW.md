# Restored deposit-distance artifact review

**Status: VERIFIED_LOCAL_RESTORED_ARTIFACT. Review date: 4 December 2026.**

The newly supplied `phase_b3_deposit_distances(2).parquet` is byte-for-byte the artifact expected by the reviewed Phase 2 distance manifest. It covers every serving cell, passes the original canonical validators, and reproduces all 20 saved target distances exactly. This review restores evidence that was unavailable when the original Phase 3 snapshot was generated; it does not generate new distances, change model scores, enable a dynamic target workflow, or establish that the live API runs.

The machine-readable observations are in [distance-artifact-review.json](distance-artifact-review.json). The reviewed producer manifest is [phase2_distance_manifest.json](../../../../../../data/processed/phase-b3/phase2_distance_manifest.json). Paths below are relative to the package root unless stated otherwise.

## What was checked

The original `load_serving_cells` and `load_deposit_distances` functions from the reviewed source were run with explicit paths to the existing serving-cell Parquet and newly supplied distance Parquet. The original reader module is also bundled, unchanged, at `src/geomine_iocg_prospectivity/serving_contract.py`. Its SHA-256 is `229154e536c706c53265fc603694c2556626d43b38884776c37d5751fe382bd9`.

| Check | Observed result |
|---|---|
| File SHA-256 | `96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509`; exact manifest match |
| File size | 257,371 bytes; exact manifest match |
| Rows / unique cell identifiers | 30,380 / 30,380 |
| Schema | `cell_id: String`; `nearest_coordinate_valid_workbook_deposit_m: Float64` |
| Cell membership | Exact equality with the 30,380 validated serving-cell IDs |
| Nulls | None in either column |
| Distance domain | Every value finite and nonnegative |
| Distance minimum / median / maximum | 81.48869686526767 / 74,191.54535877043 / 305,453.15097692615 metres |
| Saved target CSV comparison | All 20 target IDs match; maximum absolute difference is 0 metres |
| Existing snapshot target comparison | All 20 target IDs match; maximum absolute difference after converting stored kilometres to metres is 0 metres |

The serving-cell file matches the distance manifest's input hash, `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a`. The reviewed distance manifest itself has SHA-256 `1b90ce6656fe0d21cd27600017cadd61b789076b91d2833119d11146a37c6f05`.

The saved CSV comparison used `docs/phases/p1/phase-b3/results/greenfield_targets.csv`, joined by `cell_id`. The snapshot comparison used `frontend/public/snapshot/targets.json`. The tolerance for the latter check was `1e-8` metres; the actual maximum difference was zero. This validates the inherited distances for saved membership. It does not assert that a new dynamic candidate search was run.

## What the established producer means

The existing manifest records the following producer information. The output bytes and serving-cell membership were checked locally; the original workbook-to-distance computation was not rerun in this review.

| Producer property | Recorded value |
|---|---|
| Command | `uv run python scripts/build_phase2_distances.py` |
| Producer revision | `8a7ea92c2178a5d6ee83afd91c79599636dcc7cc` |
| Producer code SHA-256 | `102336448f48bfc968eacddce7aaf322557a151c7fa1ba58ab99e6edf9dcfedb` |
| Workbook SHA-256 | `615c5d1c6d3e45761efd427f0123b191c483c32e7f63b167f16acb2e07265aca` |
| Workbook selection | `Australia` sheet; `Longitude` and `Latitude`; 1,069 coordinate-valid records across commodities |
| Workbook datum | GDA94 / EPSG:4283 assumption, still unverified |
| Distance calculation | Euclidean nearest neighbour from cell centroid to deposit point in EPSG:3577 |
| Units | Metres |
| Scientific role | Post-score target exclusion; never a model predictor |

The reference set is the full 1,069-record coordinate-valid workbook subset, not the 28 IOCG records drawn on the map. Matching a previously recorded artifact hash establishes artifact identity; it does not independently establish the workbook's coordinate datum, deposit completeness, or geological reliability.

## Including the restoration without changing the original snapshot

Place the unchanged supplied bytes at `data/processed/phase-b3/phase_b3_deposit_distances.parquet`, next to the already bundled matching `phase2_distance_manifest.json`. Record that inclusion in the refresh package's lineage/work log and final file inventory. This review and its JSON are the separate restoration addendum.

Keep `frontend/public/snapshot/manifest.json` and `metadata.json` unchanged. The former records an export generated at `2026-12-04T10:40:30Z`, when the full distance artifact was unavailable. Its `dynamic_targets.missing_path` is a historical generation fact; the distance Parquet was not one of that export's inputs. Editing that manifest to suggest otherwise would misstate its provenance. Preserve the original Phase 3 validation report for the same reason.

The review confirmed these snapshot files remained unchanged:

| File | SHA-256 |
|---|---|
| `frontend/public/snapshot/manifest.json` | `e8370646b57c995ecd251c9974c8064ee9ff4de1a9a6216ef0a41dc885b307c6` |
| `frontend/public/snapshot/metadata.json` | `e13f19521d80ef370081f0fae031af9dd4d215ae9cae6cda87681f30a162d595` |

The current UI should describe **a saved snapshot preview with fixed 10 km exclusion and 20 km spacing**. It should not continue to explain disabled controls by claiming that the package lacks the distance file once that file has been included. A suitable concise statement is: “This preview uses the verified saved run. Dynamic target filtering is not enabled in this snapshot.” Retain `targetMode: saved`, the 20 saved ranks and membership, and the all-workbook distance provenance. The restored file does not authorize or require a change to those capabilities.

## Recheck in the delivered package

After the restored file is placed at its canonical path, the existing pinned export environment can run the canonical readers from the package root. This command reads and validates the tables; it does not start a service or regenerate outputs:

```bash
.venv-export/bin/python - <<'PY'
import sys
from pathlib import Path

sys.path.insert(0, str(Path('src').resolve()))
from geomine_iocg_prospectivity.serving_contract import (
    load_deposit_distances,
    load_serving_cells,
)

cells = load_serving_cells(Path('data/processed/phase-b3/phase_b3_cells.parquet'))
distances = load_deposit_distances(
    Path('data/processed/phase-b3/phase_b3_deposit_distances.parquet'), cells
)
print(f'Validated {distances.height:,} distance rows for {cells.height:,} cells')
PY
```

Use the environment setup in the existing local-run/integration guide if `.venv-export` has not been created. The actual review used the already pinned Python 3.12 export environment and completed its table validation/comparisons in approximately 0.77 seconds; this is one local observation, not a performance guarantee.

## Boundaries of this review

No original source/data file, snapshot artifact or model value was modified by this review. No raster processing, workbook distance regeneration, backend startup, dynamic target execution, deployment or live analyst integration was performed. The current refresh's scripted analyst remains a separate presentation feature using the saved project results. A later integration must still verify the real service, supported dynamic parameters and frontend interactions before claiming those workflows work.
