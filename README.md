# GeoMine · IOCG Prospectivity

![dashboard-img](/docs/product/imgs/geomine-dashboard-v1.png)

[GeoMine website (GitHub Pages)](https://rudra-g-23.github.io/geomine-iocg-prospectivity/)

<details>
<summary>Preview the website locally</summary>

From the repository root, start the static site server:

```bash
python3 -m http.server 8081 --directory showcase/site
```

Open <http://localhost:8081/> in your browser. Stop the server with `Ctrl+C` in the terminal.

</details>

**Track: AI/ML engineering.** A local exploration workspace for the Tennant Creek–Mount Isa region: reproducible geospatial processing, spatially evaluated models, faithful cell explanations, an interactive map, and a grounded analyst. The selected E2 geological baseline ranks evidence; its score is **not a discovery probability**.

## Start with your coding agent

```text
Follow this prompt for installation and setup: .agents/prompt/setup/00-complete-setup.md
```

The prompt guides cloning, Docker installation checks, data acquisition, optional Ollama or API setup, pipeline execution, and opening the verified app URL. Have an existing local checkout? Use [the safe synchronization prompt](.agents/prompt/sync/01-sync-local-repository.md).

## Run it yourself

Prerequisites: Git, Python 3.10+ to run the launcher, and Docker with the Compose plugin (v2 or newer). The launcher provisions the project Python 3.13 environment with the locked dependencies. Node is installed inside the Docker build.

Download the [GA IOCG archive](https://d28rz98at9flks.cloudfront.net/130587/130587_00_1.zip) and [deposit workbook](https://d28rz98at9flks.cloudfront.net/149917/149917_01_1.xlsx) into `data/raw/`, or let `--download` fetch missing files below. Keep the original filenames. [Data instructions](data/raw/README.md).

Using the delivered ZIP? Extract it and enter its folder instead of the first two commands. The remote clone receives this workflow only after these changes are synchronized and pushed.

```bash
git clone --branch feat/phase-3-map-and-ai-analyst https://github.com/Rudra-G-23/geomine-iocg-prospectivity.git
cd geomine-iocg-prospectivity
python geomine.py pipeline --download
docker compose up --build -d
```

Using the delivered ZIP? Extract it and run inside its project folder; skip the clone and `cd` lines. The remote branch receives these changes only after you synchronize and publish them.

Open **[GeoMine at localhost:8000](http://localhost:8000)** after the containers are healthy. The map, API, explanations, targets, and analyst share the same validated serving artifacts. Without a configured LLM, the analyst uses clearly labelled deterministic evidence responses.

Stop the application:

```bash
docker compose down
```

On systems where Python is named `python3`, substitute `python3`. Existing raw files are reused; for manual-only input, omit `--download`. See [operations](docs/engineering/OPERATIONS.md) for provider choices, readiness, and troubleshooting.

<details>
<summary>All about Docker</summary>

Then restart the app from the repository root:

```bash
docker compose up -d --force-recreate app
```

A rebuild is not needed for an API-key change. If you also changed application code, use:

```bash
docker compose up --build -d
```

Check that it started:

```bash
docker compose ps
docker compose logs --tail=100 app
```

Then reload http://localhost:8000 and check:

http://localhost:8000/api/analyst/status

Remove its containers, local image, and Compose volumes with:

```bash
docker compose down --volumes --rmi local
```

To remove all unused Docker resources across WSL:

```bash
docker system prune -a --volumes
```

</details>

## Explore the work

- [Build story, decisions, and evidence](docs/product/PROJECT_STORY.md) — the narrative for the planned GitHub Pages showcase.
- [Validation report](docs/product/REPORT.md) · [repository guide](docs/README.md) · [complete documentation audit](docs/engineering/DOCUMENTATION_AUDIT.md).
- **Demo video:** recording/link still to be added. [Five-minute recording outline](docs/product/DEMO_VIDEO.md).
- **GitHub Pages:** planned, not published by this delivery. [Publishing plan and intended URL](docs/product/SHOWCASE.md).

<details>
<summary>Architecture and where to work</summary>

```mermaid
flowchart TD
    RAW["Two GA downloads"] --> PIPE["One pipeline command"]
    PIPE --> COMPARE["Baseline, ML and spatial validation"]
    COMPARE --> BUNDLE["Validated versioned artifacts"]
    BUNDLE --> API["One FastAPI service"]
    API --> MAP["React and OpenLayers map"]
    API --> ASK["Grounded analyst"]
    GA["GA expert maps"] --> COMPARE
```

| Folder | Responsibility |
|---|---|
| `src/geomine_iocg_prospectivity/` | Reusable scientific, pipeline, serving, and analyst code. |
| `scripts/` | Small compatibility launchers and specialist entry points. |
| `frontend/` | React/TypeScript source, local basemap, and frontend tests. |
| `data/raw/`, `data/processed/`, `data/runs/` | Immutable inputs, working outputs, and build records. |
| `models/` | Validated serving bundles and active build selection. |
| `docs/`, `notebooks/`, `eval/` | Current guides, preserved research, learning, and analyst evaluations. |
| `.agents/prompts/` | Current setup, synchronization, provider context, and historical phase specifications. |

Read [architecture and data flow](docs/engineering/ARCHITECTURE.md) before extending the code and [model versioning](docs/engineering/MODEL_VERSIONS.md) before publishing another ranking.

</details>

<details>
<summary>Models, scientific limits, and validation</summary>

The retained E2 configuration, `phase-b3-v1`, combines eight geological criteria into four components using component maxima and a geometric mean. The historical run has 30,380 cells, 25 positive cells, and 28,040 zero-score cells. Logistic and bagged-logistic alternatives were evaluated but were not selected for serving. These counts are historical reference values; inspect each new build manifest for the actual run.

Only 25 positives across 12 positive-bearing blocks support the historical development assessment. E2 was chosen after those results were inspected, so the assessment is exploratory. GA component/final maps are comparison-only; known-deposit distances are post-score target filters. The workbook datum remains an explicit assumption. The historical analyst evaluation is 9 pass / 0 fail / 1 blocked; this does not establish a successful live LLM evaluation. [Evidence and limitations](REPORT.md).

Tests and formatting after setup:

```bash
uv run pytest -q
uv run ruff format --check .
uv run ruff check .
```

`python geomine.py pipeline --download` enables the repository's local Git hooks before
starting the pipeline. If you build without `--download`, enable them manually once per checkout:

```bash
./scripts/install-git-hooks.sh
```

The pre-commit hook checks Python formatting and linting with Ruff and runs the frontend
lint command. The pre-push hook runs the Python tests, frontend typecheck, and all frontend
tests. A failed check stops the commit or push.

If uv was installed only by the launcher, use `.venv/bin/python -m pytest -q` and `.venv/bin/python -m ruff` for the corresponding checks (Windows: `.venv/Scripts/python.exe`).

For frontend development, use the Node version in `frontend/.nvmrc`, then run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` from `frontend/`. [Frontend guide](frontend/README.md). [Current verification record](docs/engineering/VERIFICATION.md).

</details>

<details>
<summary>Containers, planned registry, and next improvements</summary>

The default Compose command builds the application locally. The planned image is `ghcr.io/rudra-g-23/geomine-iocg-prospectivity`; no published image is implied. [Container and registry guide](deploy/README.md). Docker Hub account `rudrag23` remains an optional future distribution choice.

Priority next work: demonstrate accepted live-provider tool calls, resolve the thin-coverage acceptance case honestly, test fresh-machine Docker startup, and evaluate future models on evidence not used during selection. [Product roadmap](docs/product/ROADMAP.md). Historical DVC pointers are retained; no shared DVC remote is configured. The documented raw-data rebuild is the clean-checkout recovery path.

</details>

## Attribution

Contains data from Geoscience Australia, licensed under CC BY 4.0. Local regional basemap: Natural Earth, public domain. [Data and software notices](docs/phases/p3/p3-map/sources-and-licenses.md). [AI assistance record](AI_USAGE.md). [License](LICENSE).

### Product refinement and local quality checks

See [product refinement and verification](docs/product-refinement/PRODUCT_REFINEMENT.md) for the Analyst workspace, provider setup, Docker audit and limitations. Enable the repository Ruff pre-commit hook with `sh scripts/install-git-hooks.sh` after reviewing any existing hooks. Use `sh scripts/audit-image.sh <image>` to measure Docker layers. For Ollama setup, read `.agents/prompts/context/ollama-local-setup.md`.

### Current product increment: P1/P2 — Map intelligence

Read [release report and QA screenshots](docs/product-next/p12/RELEASE.md) for features, scientific boundaries, verification and local acceptance.

### Current product increment: P3/P4 — Explain and candidate review

Read [release report and QA screenshots](docs/product-next/p34/RELEASE.md) for features, scientific boundaries, verification and local acceptance. Local verification evidence is recorded under `docs/product-next/local-verification/`.
