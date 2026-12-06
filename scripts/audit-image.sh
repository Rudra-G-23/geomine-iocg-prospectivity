#!/bin/sh
# Run after docker compose build app. No credentials or model artifacts are inspected.
set -eu
image=${1:-geomine-iocg-prospectivity:local}
docker image inspect "$image" --format 'Image {{.Id}} | total bytes {{.Size}}'
docker history --no-trunc --format '{{.Size}}  {{.CreatedBy}}' "$image"
docker run --rm --entrypoint sh "$image" -c 'du -sh /app/.venv /app/frontend/dist /usr/local/lib /usr/lib 2>/dev/null; du -sh /app/.venv/lib/python*/site-packages/* 2>/dev/null | sort -hr | head -25'
