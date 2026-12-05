# Operation and troubleshooting

## Normal workflow

Prepare the two original inputs in `data/raw/`, then run:

```bash
python geomine.py pipeline
docker compose up --build -d
```

Add `--download` to the Python command to obtain missing original files. Open
[GeoMine](http://localhost:8000), [API docs](http://localhost:8000/api/docs), and
[health status](http://localhost:8000/api/health) after startup. Change the URL port if
`GEOMINE_PORT` is set in `.env`.

The first Python command provisions the locked environment. The first Docker command
builds the image and frontend. Later runs reuse installed dependencies, valid pipeline
cache entries, and Docker layers. Offline repeat operation requires these downloads to
have already completed; a fresh offline machine cannot install absent dependencies.

Stop normally:

```bash
docker compose down
```

This is shutdown, not data cleanup. Keep raw files, successful bundles, run records, and
Ollama volumes. It stops the configured Compose services; an optional independent host
Ollama service remains running. Do not use `down --volumes` or Docker prune for routine
stopping.

## Inspect a problem before changing files

```bash
python geomine.py doctor
docker compose ps
docker compose logs --tail=100 app
```

| Symptom | Check and next action |
|---|---|
| Raw file not found | Read the expected path in the error; put both originals under `data/raw/`, or use `--download`. The historical `data/raw/zip/` archive is also supported. |
| Download error | Check network/proxy access to the official URL; place verified originals manually. Do not replace the input with an unrelated dataset. |
| Corrupt or incomplete extraction | Keep the original ZIP; inspect the reported member/required path. Do not flatten or partly delete a `.gdb`. |
| Python install or lock resolution error | Read the actual failing dependency/platform; use the supplied lock and project Python. Do not remove version pins blindly. |
| Pipeline stage fails | Inspect `data/runs/<run_id>/` logs. Resolve the source/configuration issue, then rerun. A previous active bundle remains available. |
| Build lock remains after interrupted process | Verify the recorded process has exited; remove only the stale lock specified in the error. Never start concurrent builds against the same working outputs. |
| Missing active bundle / artifact hash mismatch | Complete or repair the pipeline; preserve evidence and do not disable validation. |
| Docker daemon unavailable | Start Docker Desktop/Engine and verify `docker version`; a Compose version check alone is insufficient. |
| Port already used | Set a free `GEOMINE_PORT` in `.env`, restart, and open that port. |
| Map request fails | Inspect `/api/health`, the failed route, and app logs. Do not silently change to snapshot mode. |
| Analyst falls back | Read actual provider/status and attempts. Confirm server-side settings; a grounded fallback keeps the app useful but is not LLM acceptance. |
| Coverage Q8 blocked | The artifact has no qualifying real thin cell or coverage is unknown. Report the result honestly; do not synthesize evidence. |

## Provider configuration

Default `GEOMINE_ANALYST_PROVIDER=deterministic` needs no model/key. For a local or hosted
LLM, follow the configuration table in [the container guide](../../deploy/README.md).
Create `.env` from the example only if it is missing. Merge settings into an existing file,
and enter API keys privately. Backend secrets must never appear in `VITE_` variables.

Prefer the opt-in Compose Ollama profile when one start/stop workflow should control the
whole local stack. Reusing a host Ollama service is optional; Docker does not control that
independent process. A model download is additional to
the data pipeline and may need substantial RAM/disk; verify hardware before choosing a
larger model. The default app remains usable without successful provider inference.

## Repeat builds and rollback

```bash
python geomine.py pipeline --run-id local-review-02
python geomine.py models list
python geomine.py models activate PREVIOUS_RUN_ID
docker compose restart app
```

Use an unused run ID. `models activate` validates the chosen bundle and selects it for the
next process start. It does not refit a model or establish a new scientific version.
Keep old successful bundles if you need rollback. Do not modify completed bundle files.

## Optional development and evaluation

From `frontend/`, install the locked dependencies using its pinned Node major and run
typecheck, tests, and a production build. For a host development server, build in API mode
as documented in [the frontend guide](../../frontend/README.md), then use
`python geomine.py serve`. Docker is the normal full application path.

With the API running, use `python geomine.py evaluate --help` and then select the desired
provider. New evaluation output belongs in a separate run directory. Inspect all ten
question verdicts, grounding checks, actual provider identity, and blocked items.

Check [verification](VERIFICATION.md) for which commands were actually executed in the
delivery environment. Docker build/start, a live-provider answer, and a browser interaction
are separate observations; none can be inferred from a passing Python import.

Notebook packages and DVC are optional dependency groups. Use
`uv sync --frozen --extra notebooks` for notebook work or
`uv sync --frozen --extra data-versioning` for DVC work. The root lockfile remains the
authority; the archived `requirements-export.txt` describes an old separate exporter
environment and is not another current installation path. A later ordinary launcher run
synchronizes the core/development environment, so request an extra again when needed.

## Check the running application over HTTP

After Docker or the local Python server is running, this optional standard-library check
verifies served HTML/JavaScript, shared build identity, API routes, and a grounded answer:

```bash
python scripts/check_app.py --base-url http://127.0.0.1:8000
```

It does not claim browser rendering or real LLM acceptance. The setup prompt also asks the
agent to inspect the map visually when a browser is available.
