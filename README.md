# GeoMine IOCG prospectivity

Explainable mineral prospectivity mapping for the Tennant Creek–Mount Isa IOCG region of
northern Australia. The project combines reproducible geospatial feature engineering, a
transparent E2 expanded geological baseline, faithful cell explanations, a typed FastAPI
service, and the local **Inspect V3** map and prepared Analyst demo.

This repository is the single canonical GeoMine application. It is not a copy of the
standalone UI package.

A score is a **relative ranking of geological evidence**, not a discovery probability, an
orebody estimate or proof of mineral absence. Zero, missing input, outside-support and
unassessed thin coverage are different states.

<details>
<summary> hello </summary>

## What is here

| Area | Role |
|---|---|
| `src/geomine_iocg_prospectivity/` | Canonical Python package: Phase 1A/1B/B3 pipeline, serving contract, explanations and FastAPI app. |
| `data/` | Raw GA sources (preserved, large), DVC-tracked processed Parquets, manifests and schemas. |
| `notebooks/`, `scripts/`, `tests/` | Reproducible analysis, export/build helpers and Python checks. |
| `frontend/` | Inspect V3 React/TypeScript application, local snapshot/basemap, tests and prebuilt `dist/` preview. |
| `docs/phases/` | Phase reports, contracts, scientific decisions and UI review evidence. |
| `docs/phases/p3/merge/integration-v3/` | Merge audit, file decisions, deletion/exclusion record, data linkage and integration report. |

The selected serving ranking is the **E2 expanded geological baseline**, model version
`phase-b3-v1`: 30,380 cells on a 5,000 m EPSG:3577 grid with origin `(0, 0)`, 28,040
exact-zero score cells and 2,340 nonzero-score cells. The snapshot contains 28 actual IOCG
record markers, 27 covered records and 25 positive serving-cell centroids; these are different
counts. Twenty saved candidates use a 10 km known-deposit exclusion and 20 km spacing. The
post-score distance artifact uses all 1,069 coordinate-valid workbook records across
commodities, not only the 28 IOCG markers.

</details>

## Setup

Prerequisites: Python 3.13+, [uv](https://docs.astral.sh/uv/), Node 24.x (`.nvmrc` records
24.22.3) and npm.

```bash
uv sync --frozen
cd frontend
npm ci
cd ..
```

The Python lockfile is authoritative. `requirements-export.txt` describes a separate
standalone snapshot-export environment; do not install it over the canonical `uv` environment.

## Run the offline snapshot preview

The prebuilt preview needs only Python 3. It reads the local snapshot in
`frontend/public/snapshot` (copied into `frontend/dist/snapshot`) and makes no external data
requests.

```bash
python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist
```

Open <http://127.0.0.1:5173>. Keep the complete `frontend/dist` folder intact; opening
`index.html` directly as a filesystem URL does not reliably support browser modules and local
data requests.

## Run the frontend in API mode

Start the real FastAPI service from the repository root:

```bash
uv run uvicorn geomine_iocg_prospectivity.analyst_app:app --host 127.0.0.1 --port 8000
```

In a second terminal, start Vite with the API mode explicitly selected:

```bash
cd frontend
VITE_DATA_MODE=api npm run dev -- --host 127.0.0.1
```

Use the Vite URL printed in the terminal. The frontend calls `/api/*`; `vite.config.ts` proxies
that same-origin prefix to `http://127.0.0.1:8000` and strips `/api`. A plain Python static
server does **not** provide this proxy. API failures remain visible and are never silently
replaced with snapshot data. `frontend/.env.example` documents `VITE_DATA_MODE` and
`VITE_API_BASE` without secrets.

The API contract is documented in `docs/phases/p2/API_CONTRACT.md` and
`docs/phases/p4/API_CONTRACT.md`. It includes `/health`,
`/meta`, `/cell`, `/explain`, `/targets`, the complete
`/layers/{score,source,energy,pathway,deposition}/grid` routes and the two overlay routes.
The Phase 4 entrypoint adds `POST /ask`, `/analyst/status`, `/analyst/capabilities`,
`/analyst/regions` and sampled coverage routes to the same FastAPI application.

### Acceptance locations

| Location | Latitude | Longitude | Containing cell | Behaviour |
|---|---:|---:|---|---|
| Cloncurry review point | −20.70 | 140.50 | `r-451_c175` | Zero score because deposition responds at zero |
| Tennant Creek review point | −19.65 | 134.19 | `r-422_c45` | Zero score because deposition responds at zero |

## Data and offline linkage

The browser reads the exported snapshot JSON/GeoJSON, not the Parquets directly. The snapshot
was produced from the canonical local artifacts:

| Snapshot input | Local path |
|---|---|
| Serving cells | `data/processed/phase-b3/phase_b3_cells.parquet` |
| IOCG audit overlay | `data/processed/phase-1b/phase1b_deposit_audit.parquet` |
| Feature configuration | `docs/phases/p1/phase-b3/feature_config_v1.json` |
| Model manifest, metrics and saved targets | `docs/phases/p1/phase-b3/results/` |
| Deposit audit manifest | `data/processed/phase-1b/phase1b_manifest.json` |

The browser snapshot lives at `frontend/public/snapshot/` and is copied to
`frontend/dist/snapshot/` by the build. Its `manifest.json` records the SHA-256 of every input,
code file and output. `tests/test_snapshot.py` verifies those hashes and checks every canonical
cell explanation. The separate distance artifact
`data/processed/phase-b3/phase_b3_deposit_distances.parquet` is validated by the API and the
Phase 2 manifest; it is not read directly by the browser. See
`docs/phases/p3/merge/integration-v3/DATA_LINKAGE.md` for the full path and hash map.

The snapshot is generated data and is intentionally ignored by Git together with
`frontend/dist` and `frontend/node_modules`. It is present in this working tree for offline
use and is recoverable from the donor package or by deliberate regeneration. Do not run the
exporter merely because the UI changed: the supplied snapshot already matches the canonical
inputs. The exporter also rewrites `data/processed/phase-3/snapshot_manifest.json` and removes
obsolete files in an existing output directory, so use an isolated staging copy if
regeneration is genuinely required.

### DVC

Processed Parquets have `.dvc` pointers in Git and contents in the local `.dvc/cache`.
`data/raw/` remains excluded. There is **no shared DVC remote** configured; `uv run dvc status`
verifies local state only. A clean checkout on another machine cannot pull these Parquets until
a remote is configured. See `docs/data/DATA_LINEAGE.md` for recovery and regeneration.

## Build and test

Python (from the repository root):

```bash
uv run python -m unittest discover -s tests -q
uv run python -m pytest -q
uv run ruff format --check .
uv run ruff check .
```

Frontend (from `frontend/`):

```bash
npm run typecheck
npm test
npm run build
```

`npm run build` writes `frontend/dist` and copies the snapshot and basemap into it. The source
tree remains `frontend/src`; do not hand-edit compiled JavaScript or CSS. The build is the only
supported way to refresh the preview after source changes.

The actual results from this integration are recorded in
`docs/phases/p3/merge/integration-v3/INTEGRATION_REPORT.md`. Historical phase reports keep their original
environment and test totals; they are not presented as new evidence.

## Analyst capabilities and limits

API mode connects all ten existing examples and free text to the grounded `POST /ask` route.
The server retrieves allowlisted evidence through the canonical API before optional model
selection. Provider choices are Automatic, Groq `openai/gpt-oss-20b`, local Ollama
`qwen3:1.7b`, and Verified API deterministic mode. Provider keys never enter the browser.
When a provider is unavailable or its fact selection fails validation, the server returns a
clearly labelled verified deterministic answer. Snapshot mode retains the prepared demo and
does not silently mix with API data.

For local model setup, verify `ollama list`, then run `ollama serve` and
`ollama pull qwen3:1.7b` if needed. Set `GEOMINE_ANALYST_PROVIDER=ollama` for explicit local
mode or leave it as `auto` to prefer Groq only when `GROQ_API_KEY` is configured and otherwise
try Ollama. No paid service is required. The installed local run measured the model as
reachable but its fact-selection output was rejected by the grounding validator, so the
observed answers used verified deterministic fallback; this is recorded in
`docs/phases/p4/PHASE4_TEST_REPORT.md`.

Thin coverage is an optional sampled artifact. The current run found zero thin cells and zero
positive-score thin cells, so the ten-question Q8 acceptance result remains blocked/unknown.
No coverage value is used to alter scores.

Snapshot candidates are the 20 verified saved rows at 10 km exclusion and 20 km spacing.
Dynamic filtering requires the Local API and its validated distance artifact; the presence of
the distance Parquet alone does not enable it in the static preview.

## Documentation

- [Merge audit](docs/phases/p3/merge/integration-v3/MERGE_AUDIT.md)
- [File decisions](docs/phases/p3/merge/integration-v3/FILE_DECISIONS.csv)
- [Deletions and exclusions](docs/phases/p3/merge/integration-v3/DELETIONS_AND_EXCLUSIONS.md)
- [Data linkage](docs/phases/p3/merge/integration-v3/DATA_LINKAGE.md)
- [Integration report](docs/phases/p3/merge/integration-v3/INTEGRATION_REPORT.md)
- [Inspect V3 review](docs/phases/p3/merge/p3-inspect-v3/V3_UI_REVIEW.md)
- [Phase 3 local run guide](docs/phases/p3/LOCAL_RUN.md)
- [Dataset use record](docs/data/DATA_USAGE.md)
- [Dataset lineage](docs/data/DATA_LINEAGE.md)
- [Phase 2 API contract](docs/phases/p2/API_CONTRACT.md)
- [AI and tool assistance](AI_USAGE.md)

## Attribution

Contains data from Geoscience Australia, licensed under CC BY 4.0. Regional basemap: Natural
Earth, public domain. See the bundled notices for application dependencies.


<!-- geomine-phase4-analyst -->
## Grounded Analyst (Phase 4 integration)

See [README_PHASE4.md](README_PHASE4.md) for the Groq/Ollama backend, preview, verification and current integration limitations.
