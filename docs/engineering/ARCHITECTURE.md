# Architecture and data flow

GeoMine has one scientific source of truth: a validated serving bundle built from the two
GA downloads. The application reads that bundle through one API. The map uses the API, and
the analyst's allowlisted tools call the same API. An optional exported snapshot supports
an explicitly labelled static mode; it is not an automatic fallback for a failed live API.

## Entry points

| Task | Entry point | Responsibility |
|---|---|---|
| Bootstrap and complete build | `python geomine.py pipeline` | Local environment, ordered stages, validation, bundle publication. |
| Missing-data download plus build | `python geomine.py pipeline --download` | Enable local Git hooks, obtain only missing originals, then run the same build. |
| Prerequisite summary | `python geomine.py doctor` | Paths, tools, disk, and artifact availability without secrets. |
| Local full application | `docker compose up --build -d` | Build the frontend and serve UI/API together. |
| Python development server | `python geomine.py serve` | Same-origin application; frontend must already be built. |
| Analyst evaluation | `python geomine.py evaluate` | Call a running service and write new transcripts. |
| Build inventory / activation | `python geomine.py models list` / `models activate RUN_ID` | Inspect or select a preserved serving bundle. |

`geomine.py` is a small bootstrapping launcher. Reusable work belongs to the installed
`geomine_iocg_prospectivity` package. The command line module coordinates lifecycle choices;
it does not contain another implementation of the scoring mathematics.

## Sequential pipeline

| Order | Stage | Main outputs | Consumer |
|---|---|---|---|
| 1 | Prepare original files and safe extraction | Preserved ZIP/XLSX and `data/raw/TISA_IOCG_Prospectivity/` | Raster and label readers. |
| 2 | Inventory | `data/processed/inventory/` | Data review and run provenance. |
| 3 | Regional features and labels | `data/processed/phase-1b/` cell, audit, expert-comparison tables | Baseline and ML. |
| 4 | Four-feature baseline and spatial ML | Phase 1B baseline, folds, predictions; B2 results/figures | Reference comparison. |
| 5 | Expanded B3 experiment | `phase_b3_cells.parquet`; B3 metrics, targets, model comparisons | Selected E2 serving values. |
| 6 | Post-score distances | Distance Parquet and source manifest | Greenfield target filtering. |
| 7 | Sampled coverage | Coverage JSON and manifest | Coverage endpoints and analyst. |
| 8 | Optional snapshot export | `frontend/public/snapshot/` and snapshot manifest | Explicit static adapter and parity checks. |
| 9 | Serving validation | `data/processed/validation/` | Publication gate. |
| 10 | Publish and activate | `models/runs/<run_id>/` and `models/active.json` | Runtime API. |

Stages run serially to respect laptop memory. The cache includes recorded source,
configuration, code, and output identities. A missing or changed output invalidates its
cached result. Use `--force` for an intentional rebuild; use `--skip-snapshot` only when
the API-only artifact set is sufficient. `--include-legacy` adds the narrower Phase 1A
reference and audits; that historical footprint is not the serving footprint.

The phase-named working paths remain stable because notebooks, audit reports, DVC pointers,
and scientific modules already reference them. Reorganization moves reusable execution
logic into the package and adds a coherent lifecycle without breaking this scientific
history. See [model versions](MODEL_VERSIONS.md) for immutable build storage.

## Code ownership

| Package area | What belongs here |
|---|---|
| `paths.py`, `registry.py`, `runtime.py` | Repository/artifact root resolution, leaf integrity checks, and validated bundle identity. |
| `pipeline/` | Raw acquisition, inventory, sequencing/cache/provenance, distances, coverage, snapshot, and validation. |
| `phase1a.py`, `phase1b_dataset.py` | Historical/reference and regional grid/feature/label construction. |
| `baseline.py`, `spatial_ml.py`, `phase_b3.py` | Geological baseline, spatial ML evaluation, expanded experiment. |
| `serving_contract.py`, `explanation.py` | Dataset/schema checks and faithful explanations. |
| `api.py`, `analyst_app.py`, `web_app.py` | Typed scientific API, analyst routes, and same-origin web serving. |
| `analyst/` | Evidence tools, intent planning, provider calls, grounding, and evaluation. |
| `frontend/src/` | Data adapters, map, Inspect/Analyst UI, accessibility and interaction tests. |
| `scripts/` | Compatibility launchers for old commands; no duplicate business logic. |

The existing functional scientific code remains readable and testable. A dataclass describes
pipeline stages. Classes are useful where state and invariants belong together; adding a
class hierarchy to every calculation would not improve provenance or scientific validity.

## Runtime contract

The production wrapper is `geomine_iocg_prospectivity.web_app:app`. It mounts the scientific
and analyst API at `/api` and serves the compiled React frontend at the same origin.
`/api/docs` is the interactive contract; `/api/health` reports loaded dataset/model state.
The frontend build selects API mode. Local basemap assets do not require external map tiles.

The active bundle's `data/processed/...` and `docs/phases/p1/phase-b3/...` paths retain the
same relative structure as working outputs. `GEOMINE_ARTIFACT_ROOT` can select an explicit
bundle; the normal runtime follows `models/active.json`. Bundle hash and required artifact
checks run before scientific requests are served. A restart is required after activation
so a process does not mix data versions across requests.

## Scientific boundaries

GA component/final maps enter comparison only. Deposit coordinates create labels, and
known-deposit distances filter targets after scoring. Neither source becomes a predictor.
EPSG:3577 defines the 5 km lattice and metric distances; WGS84 is the browser/API boundary.
Workbook datum uncertainty and approximate coverage are documented in the scientific reports.

E2's score is `100 * (source * energy * pathway * deposition) ** 0.25`; each component is
the maximum of its two normalized proxies. Explanations describe this equation, winners,
limiting components, coverage, and actual values. Comparison-model contributions never
masquerade as explanations of this different equation.

## Records and compatibility

Every build keeps a run manifest/logs in `data/runs/<run_id>/`; a successful build preserves
a runtime bundle. Historical docs and DVC pointers remain for traceability. DVC is optional
for local reproduction and no shared DVC remote is configured. Ordinary users can rebuild
from the two public originals; a `.dvc` pointer alone does not contain a Parquet table.

[Operations](OPERATIONS.md) · [Current verification](VERIFICATION.md) ·
[Document audit](DOCUMENTATION_AUDIT.md)
