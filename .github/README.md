# Repository automation

| Workflow | Trigger | What it verifies or changes |
|---|---|---|
| `workflows/ci.yml` | Push, pull request, or a reusable workflow call | Frozen Python environment, formatting/lint, dataset-independent Python tests, frontend checks, and container build with publication disabled. |
| `workflows/integration.yml` | Push to main or a feature branch, PR to main, or manual dispatch | Downloads the two public GA files, runs the complete pipeline, executes real-data tests, and starts/stops the combined Docker application. |
| `workflows/container.yml` | Release tag push or manual dispatch | Runs CI first and builds an image; publishes to GHCR for a release tag such as `v0.0.2`, or when the operator explicitly selects `publish=true`. |

No workflow has been run or published merely by adding these files. The full integration
workflow has no provider keys and uses verified deterministic answers; it does not certify
external LLM inference. The normal CI intentionally does not download raw geodata. Run the
real-data workflow before a release and inspect its evidence. Snapshot-dependent frontend tests run there, after data reproduction; normal CI runs only dataset-independent frontend tests. Require the quality-gate and real-data checks in GitHub branch protection if merging must wait for success.

The image is `ghcr.io/rudra-g-23/geomine-iocg-prospectivity`. `GITHUB_TOKEN` handles
GHCR login inside the publication job; never store a personal token in a workflow file.
GitHub may create a package with private visibility; set the intended visibility after the
first deliberate publication. See [deployment details](../deploy/README.md).
