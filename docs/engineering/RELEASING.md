# Release and container publishing

The package version is declared in `pyproject.toml` and mirrored in `uv.lock`. A release
tag must match both files. The container workflow publishes automatically when a tag whose
name starts with `v` is pushed, and removes the leading `v` from the GHCR image tag.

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

