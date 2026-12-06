# Run GeoMine as one application

Run the Python pipeline from the repository root first. It produces and validates the
scientific artifacts and activates a versioned runtime bundle under `models/`.

```bash
docker compose up --build -d
```

Open <http://localhost:8000>. API documentation: <http://localhost:8000/api/docs>.
Readiness: <http://localhost:8000/api/health>. Stop the application and any enabled
Ollama services with:

```bash
docker compose down
```

`down` preserves the raw data, processed outputs, model bundles and named Ollama model
volume. Do not add `--volumes` unless you intentionally want to remove downloaded LLMs.

## Contents and data contract

| File or directory | Responsibility |
|---|---|
| Root `Dockerfile` | Build React in API mode, install the frozen Python environment, run a non-root ASGI application. |
| Root `compose.yaml` | Local app, read-only runtime mounts, health check, optional CPU Ollama profile. |
| Root `compose.registry.yaml` | Optional prebuilt GHCR image after publication. |
| `healthcheck.py` | Require a loaded, validated, nonempty API dataset. |
| `reference-verification.json` | Direct official registry/API receipts for base image digests and action revisions. |

The browser and Analyst use the same API. The image contains code and local basemap
assets; it contains no raw datasets, processed scientific outputs or provider keys.
Compose mounts `models/`, `data/processed/` and the B3 result/configuration directory.
The active runtime bundle is authoritative when present. Do not edit a completed bundle;
create a new pipeline run and activate it instead. Restart the application and reload open browser pages after changing
the active run, so the map, selected cells and Analyst use the new dataset together.

The main app binds to loopback by default, runs one worker to avoid duplicated cell tables,
drops Linux capabilities, and has a read-only root filesystem with a temporary directory.
This is a local deployment. Public hosting additionally needs deliberate authentication,
TLS, request limits and an operational backup/monitoring plan.

## Provider choices

Set these values in the root `.env` (created by setup; never commit real keys).

| Choice | Configuration |
|---|---|
| Verified API without an LLM | `GEOMINE_ANALYST_PROVIDER=deterministic` (default). |
| Hosted Groq | `GEOMINE_ANALYST_PROVIDER=groq`, `GROQ_API_KEY=<your key>`. |
| Existing host Ollama | `GEOMINE_ANALYST_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://host.docker.internal:11434`. |
| Docker-managed Ollama | `COMPOSE_PROFILES=ollama`, `GEOMINE_ANALYST_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://ollama:11434`. |
| Automatic provider/fallback | `GEOMINE_ANALYST_PROVIDER=auto`; tries configured providers and then verified fallback. |

For Docker-managed Ollama, the same start command launches a private CPU service and a
one-shot `ollama pull` job. The first pull downloads the selected `OLLAMA_MODEL` (default
`qwen3:1.7b`) and can take time; it is an explicit opt-in, not part of the normal map setup.
The app remains usable while that download finishes. Check `docker compose logs ollama-pull`
and `/api/analyst/status`. Provider availability is separate from application health.
If you change profile settings, stop the old services before disabling the profile.

On Docker Desktop, `host.docker.internal` normally reaches an existing host service. On
Linux, the added host-gateway mapping resolves the host, but an Ollama server bound only
to the host's loopback may still be unreachable. Prefer the Compose profile in that case.
If you intentionally change host Ollama's bind address, restrict its network access with
the host firewall; never expose the unauthenticated Ollama port publicly.

`GEOMINE_PORT` changes the published port. `GEOMINE_BIND` controls its bind address.
`GROQ_MODEL`, `OLLAMA_MODEL`, `OLLAMA_NUM_CTX` and timeout settings are configurable.
Provider keys are server-side runtime variables and must never be prefixed with `VITE_`.

## Diagnose startup

```bash
docker compose ps
docker compose logs --tail=100 app
```

Missing artifacts mean the Python pipeline has not completed or the active bundle is
incomplete. A failed hash check means the bundle and its manifest disagree. Repair or
rebuild the source run; do not disable validation. A port conflict can be resolved by setting
`GEOMINE_PORT` to a free port in `.env` and restarting. Check the official Docker installation
guide for Docker Desktop / Engine + the Compose plugin; the legacy `docker-compose` program
is not the supported command here.

## Registry delivery

After a release tag is published, run:

```bash
docker compose -f compose.yaml -f compose.registry.yaml up -d --no-build
```

The two-file command still requires the locally generated runtime bundle. For a reproducible
release, set `GEOMINE_IMAGE` to a tested tag or an image digest instead of floating `latest`.
Stop with the same pair of files followed by `down`.

| Registry | Planned image |
|---|---|
| GitHub Container Registry | `ghcr.io/rudra-g-23/geomine-iocg-prospectivity` |
| Docker Hub (optional later) | `rudrag23/geomine-iocg-prospectivity` |

`.github/workflows/container.yml` publishes automatically for release tags such as `v0.0.2`
after CI passes and the tag matches both package version files. It also supports manual
build-only or deliberate publication runs. It logs in with `GITHUB_TOKEN`; Docker Hub
credentials are not needed for the GHCR workflow. See the [release guide](../docs/engineering/RELEASING.md).

## Official references checked for this setup

- [Compose health and startup ordering](https://docs.docker.com/compose/how-tos/startup-order/)
- [Docker installation](https://docs.docker.com/get-started/get-docker/)
- [uv in Docker](https://docs.astral.sh/uv/guides/integration/docker/)
- [GitHub container publication](https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images)
- [Ollama Docker](https://docs.ollama.com/docker)
- [Ollama configuration and bind addresses](https://docs.ollama.com/faq)

Checked 2026-12-05. Docker build stages and GitHub Actions are pinned to verified digests/revisions; optional Ollama uses a verified release tag that can be overridden. Registry existence is not a successful container build. Container startup still needs a real Docker daemon; a successful frontend
build alone does not verify the image or Compose runtime.
