# Workflow definitions

`ci.yml` runs on every branch push and pull request. It runs dataset-independent Python tests,
Ruff format and lint checks, frontend type checking and linting, all frontend unit tests, the
frontend production build, and a container build without publishing it.

`container.yml` is separate from ordinary push CI. A pushed `v*` tag automatically reruns the
reusable CI workflow, validates the release version, and publishes the matching image to GHCR.
Manual dispatch supports a build-only run with `publish=false`; set `publish=true` only when
an intentional GHCR publication is required.

The real-data integration workflow remains manual because it downloads the public source data
and builds the validated runtime bundle. GitHub Pages presentation delivery is documented
separately; it does not run the Python API or an LLM service.
