#!/bin/sh
set -eu

ROOT=$(git rev-parse --show-toplevel)
git -C "$ROOT" config core.hooksPath .githooks

echo "Git hooks enabled for $ROOT"
echo "Pre-commit: Ruff format/lint and frontend lint"
echo "Pre-push: Python tests, frontend typecheck, and frontend tests"
