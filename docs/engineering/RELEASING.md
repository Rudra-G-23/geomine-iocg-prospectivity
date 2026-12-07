# Release and container publishing

The package version is declared in `pyproject.toml` and mirrored in `uv.lock`. A release
tag must match both files. The container workflow publishes automatically when a tag whose
name starts with `v` is pushed, and removes the leading `v` from the GHCR image tag.

## Continuous checks and container builds

Every branch push and pull request starts `.github/workflows/ci.yml`. The workflow runs
dataset-independent Python tests, Ruff format and lint checks, frontend typecheck and lint,
all frontend unit tests, the production build, and a Docker runtime image build with
publishing disabled. Data-dependent tests run in the manual integration workflow after the
pipeline has generated the required artifacts.

These checks run automatically in GitHub Actions after each push. They do not publish a
registry image. The repository also provides optional local Git hooks: run
`./scripts/install-git-hooks.sh` once per checkout to enable Ruff and frontend lint on commit,
then dataset-independent Python and frontend tests on push. A local commit does not start
GitHub Actions until that commit is pushed.

For example, Git tag `v0.0.2` publishes:

```text
ghcr.io/rudra-g-23/geomine-iocg-prospectivity:0.0.2
```

## Release procedure

Update the version in `pyproject.toml`, then synchronize the lockfile:

```bash
uv lock
uv lock --check
```

Run the relevant checks, commit the version and lockfile changes, push the branch, and merge
the pull request into `main`. After the merge, create and push the release tag from the
updated `main` commit:

```bash
git switch main
git pull --ff-only origin main
git tag -a v0.0.2 -m "Release v0.0.2"
git push origin v0.0.2
```

Pushing the tag starts `Build or publish container`. The workflow first runs the reusable CI
checks, validates that the tag version matches `pyproject.toml` and `uv.lock`, then builds
and publishes the image to GHCR using the automatic `GITHUB_TOKEN`. No personal repository
secret is required.

If the versions do not match, the workflow fails before publishing. Fix the version files,
merge the correction, and use a new release tag. Do not move an existing release tag.

## Manual workflow use

`Build or publish container` still supports manual dispatch. Use `publish=false` for a
build-only test. Use `publish=true` only for a deliberate publication; published manual
release tags must also match both version files.

The manual image tag is the value entered in the workflow form. The automatic tag flow is
preferred for releases because the Git tag and image version are connected and auditable.

## Running a published image

The image contains application code and frontend assets, but not the generated scientific
runtime bundle. Build or provide the validated bundle locally, set `GEOMINE_IMAGE` to the
published tag or digest, and start the registry Compose configuration:

```bash
GEOMINE_IMAGE=ghcr.io/rudra-g-23/geomine-iocg-prospectivity:0.0.2 \
  docker compose -f compose.yaml -f compose.registry.yaml up -d --no-build
```

