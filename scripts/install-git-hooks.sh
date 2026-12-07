#!/bin/sh
set -eu

ROOT=$(git rev-parse --show-toplevel)
current=$(git -C "$ROOT" config --local --get core.hooksPath || true)

if [ -n "$current" ] && [ "$current" != ".githooks" ]; then
  printf 'Existing hooksPath (%s) must be merged manually; not overwriting.\n' "$current" >&2
  exit 1
fi

if [ -z "$current" ] && [ -x "$(git -C "$ROOT" rev-parse --git-path hooks/pre-commit)" ]; then
  printf '%s\n' 'Existing executable pre-commit hook must be merged manually; not overwriting.' >&2
  exit 1
fi

git -C "$ROOT" config --local core.hooksPath .githooks
printf 'Git hooks enabled for %s\n' "$ROOT"
printf '%s\n' 'Pre-commit: Ruff format/lint and frontend lint'
printf '%s\n' 'Pre-push: Python tests, frontend typecheck, and frontend tests'
