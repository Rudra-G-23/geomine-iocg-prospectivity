# GeoMine organization and verification report

**Verified 5 December 2026.** This is the current execution record for the reorganized
repository. Historical phase reports remain historical evidence. File paths below refer
to the accompanying GeoMine project folder.

## Local synchronization addendum (2026-12-05)

The reorganized delivery was later merged into the local checkout on branch
`feat/sync-organized-product` and rebuilt from the preserved local raw sources. The active
local bundle is now run `20261205T091553703264Z` (model `phase-b3-v1`, bundle SHA-256
`4b15486b1745b3a0f9f903db336291ec11eaf45ffbfcf1e37291bbc85be17477`) with 30,380 cells,
25 positive cells, 28,040 zero-score cells, 28 known IOCG records, 27 covered records and
20 saved targets. The measured local pipeline elapsed 169.163 seconds across all nine
stages. Local checks repeated successfully: 117 Python tests plus 7 subtests, 175 frontend
tests, typecheck, production build, Ruff, DVC status, 13 HTTP checks, and headless Chromium
map/candidate/cell/analyst interaction with no console or request errors. The analyst stayed
deterministic (9 pass, 0 fail, 1 blocked, 0 model used). Docker Compose remains blocked
because Docker Desktop WSL integration is disabled. The table below records the earlier
delivery-environment run; see
[local sync report](local-sync/20261205T091428Z/SYNC_REPORT.md) for the current machine's
commands, evidence and remaining limits.

## Product-refinement addendum (2026-12-06)

The product-refinement donor was merged into branch `enh/ai-analyst-chat-interface` from
`enh/ghcr`. Local checks used the locked environment and the existing validated serving
bundle; no scientific values, model formula, ranking or candidate rule changed. Verified:
Ruff format/check, 119 Python tests plus 7 subtests, 178 frontend tests plus integration,
TypeScript, production build, Compose rendering, and an app image that imports the installed
package without `/app/src` or `PYTHONPATH` as the non-root user. The 344,763,457-byte image
served the validated `phase-b3-v1` bundle read-only, including zero and positive cell
explanations, 20 candidates and a grounded deterministic answer. Desktop, mobile and
snapshot browser checks passed; snapshot mode made no `/api/` requests. A test session key
was absent from storage, cookies and URLs and cleared on reload.

No live Groq/Ollama acceptance, fresh pipeline reproduction, GitHub Actions run or image
publication is claimed. Commands, screenshots and limits are in
[product-refinement local QA](../product-refinement/qa/local-integration/README.md).

## Outcome

The repository now has one Python build command and one same-origin application. The
real public GA downloads were rebuilt into features, labels, baseline/ML comparisons,
target distances, sampled coverage, a map snapshot, API checks, analyst transcripts, and
a validated versioned serving bundle. The default frontend reads the API. Original
archives are preserved, and a failed build cannot replace a successful active bundle.

The code was verified locally at the boundaries below. Docker image execution, fresh
browser rendering, and accepted live-provider answers remain separately unverified;
configuration validation and deterministic evidence responses are not represented as
those missing checks.

## Measured checks

| Check | Result |
|---|---|
| First public-raw pipeline, including first extraction | Passed; 118.105 seconds on this host. |
| Optional historical Phase 1A branch plus current pipeline | All 12 executable stages passed; 95.450 seconds. |
| Final source pipeline | All 9 executable stages passed; 77.584 seconds. |
| Repeat run without changes | Eight build stages reused hash-verified caches; API/analyst validation reran; 8.789 seconds. |
| Python tests | 117 passed plus 7 subtests; zero failures and zero skips. |
| Frontend integration tests | 175 passed across 11 files; zero failures and zero skips. |
| TypeScript and production frontend build | Passed; 329 modules built. |
| Ruff format and lint | Both passed; 77 Python/notebook files checked. |
| Python distribution build | Wheel built successfully. |
| Actual combined HTTP application | 13 checks passed: HTML, built JavaScript, health, metadata, cell, explanation, targets, layers, coverage, API documentation and grounded answer. |
| Relocated delivery tree | Passed with delivered source/artifacts, no raw files and no dependency environment inside the delivery; existing tested dependencies were supplied externally. |
| Current guide links | 197 local navigation links checked; none missing. |
| Model activation | Listed preserved builds and reactivated the verified final build through actual consumer validation. |
| Compose rendering | Default, container-managed Ollama, and GHCR override configurations parsed and rendered with the official Compose binary. |
| External infrastructure references | Docker base image digests and GitHub Action SHAs resolved against official registries/APIs. |

Timings start with downloaded raw files and an installed Python environment. They do not
include initial dependency downloads, Docker builds, or an Ollama model download. They
measure this execution host, not the owner's 8 GB laptop. One upstream Starlette/httpx
TestClient deprecation warning and an environment-provided npm proxy warning were visible;
there were no failed tests or build errors in the final checks.

Machine-readable evidence: [verification-results.json](verification-results.json),
[HTTP_SMOKE.json](HTTP_SMOKE.json), [relocation check](RELOCATION_SMOKE.json), [deployment verification](../../deploy/VERIFICATION.md),
and [official-reference receipts](../../deploy/reference-verification.json).
The run manifests and stage logs are under `data/runs/`.

## Active scientific artifacts

- Active local build: `20261205T091553703264Z`; the delivery verification run
  `organized-final-20261205` is preserved as historical evidence.
- Scientific scoring version: `phase-b3-v1`, E2 expanded geological baseline.
- 30,380 cells on the retained 5 km EPSG:3577 grid.
- 25 positive cells, 28 known IOCG record markers, and 27 covered IOCG records.
- 28,040 zero-score cells and 2,340 nonzero-score cells.
- Twenty saved spaced targets; dynamic API target queries use the validated post-score
  distance artifact. Distances use the 1,069 coordinate-valid workbook records across
  commodities, rather than the 28 IOCG marker subset.
- Eight geological input criteria, four components, and the same geometric-mean score.
- Both supplied acceptance coordinates still resolve to zero-score cells with explicit
  geological explanations. Zero is not silently converted to missing data or probability.

The copied bundle was opened by the real API consumers in a fresh process before activation.
Its manifest hashes every included artifact. Consumers pin one artifact root during a
process lifetime; after changing the active model, restart the application and reload
the browser. The map, explanations, targets, and analyst now share model/build identity
and validated coverage information.

Recomputed headline AUC/capture results and E2 target identities agree with the retained
reference. Floating-point details are not claimed to be byte-identical: two west-region
exploratory logistic rows have 7,495 distinct score values versus 7,494 in the original
report, while their headline metrics are unchanged. The largest recorded target-distance
difference was about 2.7e-9 metres. Original changed results are retained in the recovery
archive, so these differences are inspectable.

## Analyst evaluation

The real API's ten supplied acceptance scenarios produced:

| Measure | Result |
|---|---:|
| Passed | 9 |
| Failed | 0 |
| Blocked | 1 |
| Responses passing the numeric grounding check | 10 |
| Accepted live LLM answers | 0 |

This run explicitly used deterministic API-grounded answers. It did not invoke Groq or
Ollama. A corrected summary now counts only accepted actual model-provider answers as
`model_used`; the historical deterministic-summary ambiguity is documented rather than
rewriting old transcripts.

Question 8 remains blocked because the measured artifact contains no positive-score cell
meeting the documented thin-coverage rule. The pipeline found zero thin cells. It does
not manufacture a thin cell or convert the blocked acceptance scenario into a pass.
The application remains available without an LLM. Configure and evaluate the desired
provider locally before claiming live tool-calling acceptance.

## Repaired integration failures

1. The package's former placeholder command was replaced by the portable launcher and
   ordered pipeline. Reusable helper implementations now live in `src/`; existing script
   commands remain small compatibility launchers.
2. A production helper previously imported from `docs/` now lives in the package.
3. Official raw preparation handles the outer archive and both nested TIFF/boundary ZIPs,
   preserving originals and refusing conflicting existing bytes.
4. Root resolution works independently of `site-packages`, with documented environment
   overrides and relative registry pointers.
5. Distance generation works without Git metadata, and producer/consumer manifest paths
   and selected-model fields agree.
6. Model builds have input/code/configuration/runtime/output hashes, serial stage logs,
   cache checks, copied-bundle validation and atomic activation.
7. Model recovery works when the previous active pointer is damaged; the recovery command
   can select a verified bundle without first loading the damaged selection.
8. Docker now builds the frontend, runs the Analyst-enabled application, and mounts
   scientific artifacts at runtime. The frontend uses `/api` on the same origin.
9. API mode is the frontend default. Missing snapshot files cannot silently masquerade as
   a working live application. Provider defaults consistently use deterministic mode
   unless explicitly configured otherwise.
10. Snapshot identity derives from actual content when Git history is absent. The browser
    detects inconsistent model/build identities and handles old unknown provenance safely.
11. The selected-cell API and frontend expose the validated coverage status used by the
    analyst. A score itself is never used as a confidence measure.
12. The main README is short and uses collapsible details. Full setup/sync prompts, folder
    guides, scientific reporting, product story, video outline and model-extension guidance
    are linked from the relevant entry points.

## Preservation and package contents

The audit accounts for all 99 original Markdown documents and all 561 uploaded payload
files. Twenty-nine historical navigation links were repaired. Three exact duplicate
groups were indexed and retained. Current instructions take precedence over dated phase
checkpoints while the older reports remain available.

Every altered or relocated original payload is recoverable from
[the recovery archive](../archive/pre-reorganization/original-changed-files.zip), with an
[index](../archive/pre-reorganization/RECOVERY_INDEX.json). The
[original manifest](ORIGINAL_FILE_MANIFEST.json) and root `DELIVERY_MANIFEST.json` support
file-by-file local synchronization.

The delivered ZIP includes source, lockfiles, guides, tests, current working artifacts,
the final validated serving bundle, generated snapshot and built API-mode frontend.
The multi-gigabyte raw dataset, dependency environments, node_modules, secrets and old
redundant serving bundles are excluded. Build logs for the measured runs remain available.
A fresh Git clone regenerates the ignored artifacts with the one-command pipeline.

## Explicit verification limits

| Item | Current status |
|---|---|
| Docker image build and container startup | Not executed: no Docker daemon is available here. Actual Compose rendering passed. The supplied local setup/sync prompt requires real startup checks. |
| Fresh visual/browser clicks | Not executed: no browser was installed and the Chromium download returned HTTP 403. Existing historical UI screenshots are labelled as historical. HTML/assets/API requests and frontend logic tests passed. |
| Live Groq or Ollama acceptance | Not executed in this review. No provider key or running local model was available. Historical fallback evidence remains clearly identified. |
| GitHub branch update | Not performed. These files must first be synchronized into the owner's checkout. |
| GHCR image | Manual workflow prepared, publication defaults to false. No existing published image is claimed. |
| GitHub Pages showcase | Project story and publication plan added. Site publication was not performed. |
| Demo video | Recording outline added; no video URL was supplied. |
| Scientific independence | E2 remains an exploratory selection made after inspecting validation results. Organization does not create a new independent holdout or resolve the coordinate-datum assumption. |

## Supported workflow

From the project root after placing the original two files in `data/raw/`:

```bash
python geomine.py pipeline
docker compose up --build -d
```

Use `python geomine.py pipeline --download` to acquire missing original files automatically.
After readiness, open `http://localhost:8000`. Stop with `docker compose down`.
The optional container-managed Ollama profile is included in the same Compose lifecycle.
An independently running host Ollama service has its own lifecycle.

For local synchronization, execute
`.agents/prompts/sync/01-sync-local-repository.md`. It requires a staged comparison, backups,
protection of raw data/secrets/local-only edits, coordinated dependency updates, rebuilding,
and verification of the actual resulting application.
