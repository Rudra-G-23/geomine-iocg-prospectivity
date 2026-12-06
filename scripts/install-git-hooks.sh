#!/bin/sh
set -eu
cd "$(git rev-parse --show-toplevel)"
current=$(git config --local --get core.hooksPath || true)
if [ -n "$current" ] && [ "$current" != ".githooks" ]; then
    printf 'Existing hooksPath (%s) must be merged manually; not overwriting.\n' "$current" >&2
    exit 1
fi
if [ -z "$current" ] && [ -x "$(git rev-parse --git-path hooks/pre-commit)" ]; then
    printf '%s\n' 'Existing executable pre-commit hook must be merged manually; not overwriting.' >&2
    exit 1
fi
git config --local core.hooksPath .githooks
printf '%s\n' 'GeoMine pre-commit Ruff checks enabled for this clone.'
