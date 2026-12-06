# GeoMine Phase 4 — Grounded Analyst: Groq + Ollama

**Integration status:** additive implementation package prepared for the existing `feat/phase-3-map-and-ai-analyst` worktree. It contains functioning backend modules, an API wrapper, two optional React components and a TypeScript client. It is not a replacement repository or a complete rebuilt V3 frontend. Read `docs/phases/p4/PHASE4_IMPLEMENTATION.md` for provenance, and `.agents/prompts/p4/01-integrate-grounded-analyst.md` for the local coding agent's exact remaining tasks.

## Start locally — no paid service required

1. From the extracted patch directory, run the installer against the **real GeoMine repository** (dry-run first):

   ```bash
   python apply_phase4.py --repo /path/to/geomine-iocg-prospectivity
   python apply_phase4.py --repo /path/to/geomine-iocg-prospectivity --apply
   ```

   The installer copies additive files only and refuses conflicting existing files; it appends a bounded README link. Do not extract this pack over raw data or replace `frontend/src/analyst/scenarios.ts`.

2. In the GeoMine root, review `git status --short`. `httpx` was a dev dependency in the reviewed Phase 2 `pyproject.toml`. Make it a production dependency (skip if already listed in `[project].dependencies`), retain the project lockfile, and synchronize:

   ```bash
   uv add 'httpx>=0.27'
   uv sync
   ```

3. Select a provider in the **backend terminal**. The environment example is `.env.phase4.example`. To use the free Groq tier, set a key from https://console.groq.com/keys using your preferred secret manager or a local ignored `.env`; do not paste a key into commands you share, commit it or set a `VITE_` secret. `GROQ_API_KEY` is optional. Groq quota and model availability depend on your account; do not enable billing. Check https://console.groq.com/settings/limits. The default model is `openai/gpt-oss-20b`.

   For local-only operation, your existing `qwen3:1.7b` is sufficient to test the adapter:

   ```bash
   ollama list
   # Start only if Ollama is not already running, in its own terminal:
   ollama serve
   # Only if the model is missing:
   ollama pull qwen3:1.7b
   ```

   In the GeoMine backend terminal:

   ```bash
   export GEOMINE_ANALYST_PROVIDER=ollama
   export OLLAMA_MODEL=qwen3:1.7b
   export OLLAMA_BASE_URL=http://127.0.0.1:11434
   ```

   If Ollama runs on Windows and GeoMine runs inside WSL, first verify `curl http://127.0.0.1:11434/api/tags` from WSL. Networking may require a trusted host address and explicit Ollama listening configuration. Do not expose an unauthenticated Ollama server to the internet. If both providers are desired use `GEOMINE_ANALYST_PROVIDER=auto` and the Groq key. Without the key, `auto` never contacts Groq. `deterministic` explicitly disables model calls.

4. Start the existing validated API plus the new router (DVC serving artifacts must already be present, as before):

   ```bash
   uv run uvicorn geomine_iocg_prospectivity.analyst_app:app --host 127.0.0.1 --port 8000
   ```

   This reuses the original app/lifespan and existing endpoints. There is no extra data server and no direct database access for the LLM. If you prefer the original `api:app` entry point, have the local coding agent mount the same router there exactly once and update the wrapper; do not mount duplicate `/ask` routes.

5. **Preview now** (before modifying React): open http://127.0.0.1:8000/analyst/preview. It is a small same-origin live test page with the ten prepared examples, provider selection, context coordinates, returned answer and actual tool evidence. It has no embedded results, no external CSS/JS or API key input. It is not the final map UI. `http://127.0.0.1:8000/docs` exposes the new contract.

## Integrate with the existing V3 map

The supplied Phase 3 archive is truncated before `frontend/src`; do not replace the real React files with guesses. The package has new `frontend/src/analyst/liveClient.ts`, `LiveAnalystEvidence.tsx`, and `LiveAnalystControls.tsx`. Run the supplied integration prompt with Codex on your existing worktree. It must preserve the question text, existing buttons/examples, transcript layout, prepared actions, current map selection, offline snapshot and OpenLayers renderer. Wire the current existing example submit and free-text submit to `createLiveAnalystClient().ask()`. The original prepared resolver remains the labelled fallback only when the project API itself is not accessible, not when a hosted key is absent.

Existing development launch:

```bash
cd frontend
npm ci
VITE_DATA_MODE=api VITE_API_BASE=/api npm run dev -- --host 127.0.0.1
```

Vite's existing `/api` proxy goes to port 8000 and strips the prefix. Do not call Groq or Ollama directly from React. When the frontend is run as a static snapshot (including GitHub Pages), prepared answers still work; live tools require a reachable, matching backend. A browser cannot install Ollama or make its scientific API magically available. The setup control displays explicit terminal commands instead. No silent snapshot/API mixing.

## Optional thin-coverage evidence (acceptance question 8)

The previous `thin_coverage` was unknown. This pack adds an optional **sampled** validity-mask coverage computation, with a fixed 500 m sample spacing and a documented 80% valid-area heuristic. These are engineering choices, not geological confidence or a threshold tuned using labels. Run after restoring the eight input TIFFs and frozen B3 Parquet:

```bash
uv run python scripts/build_phase4_coverage.py
```

The script checks source hashes against B3, processes one raster at a time, distinguishes valid zero from NoData, writes only a new coverage JSON and manifest under `data/processed/phase-b3/`, and does not modify any score, raster, model, feature table or existing DVC pointer. Restart API to load it. If no positive-score thin cell is found, report question 8 as blocked, not passed. Document the sample approximation, threshold rationale and actual counts in the report. A high score is not confidence.

## Test and evaluate

Run from root:

```bash
uv run pytest -q tests/test_phase4_analyst.py
uv run pytest -q
uv run ruff format --check .
uv run ruff check .
```

After local API starts, run provider-independent evaluation first:

```bash
uv run python eval/run_phase4.py --provider deterministic
uv run python eval/run_phase4.py --provider groq --unseen
uv run python eval/run_phase4.py --provider ollama --unseen
```

Run only providers configured on your machine. Each run creates a new `eval/phase4_results/<timestamp>-<provider>/` with all ten requests, responses, actual tool calls, numeric checks, timings and separate provider-use/fallback status. An honest Q8 blocked result returns nonzero. The script never credits a deterministic fallback as a successful LLM invocation. The optional `--unseen` run separately measures a native model tool choice without a prepared scenario. Review every transcript manually for geological and semantic correctness; add unseen questions and paraphrases. Do not claim all ten pass until measured against your real API. Use `--provider ollama` to test local only and `--provider groq` to test hosted only; automatic fallback is intentionally only in `auto`.

## What the model actually does

Prepared examples and common intents run a deterministic, allowlisted tool **first**. The model receives only compact, verified facts relevant to the question and selects/orders them with a small JSON response. Unrecognized questions may use native function calling to choose a single approved evidence tool. The backend validates the call, fetches the canonical data via the API, then asks the model to select facts. It never lets the LLM read Parquet, write SQL, call arbitrary URLs or invent scores. This is deliberately more constrained than a free-text chatbot. Every delivered scientific sentence comes from server-side evidence-bound templates; model output containing arbitrary text, unknown fact IDs or omitted mandatory evidence is discarded. The numeric checker verifies rounded quantities against the specific source fields. Semantic checks rely on the audited fact templates and acceptance tests, not on numeric matching alone.

If an LLM is unavailable, the same verified facts yield a deterministic answer and the actual provider is displayed. If the canonical API is unavailable, the live analyst cannot retrieve evidence and says so; the existing offline UI still works. Policy refusals for drilling, prices and orebody probability are deliberately deterministic and call the API capability tool, not a paid or local model.

## Remaining local integration work

- The actual V3 frontend source, serving Parquet and full GeoTIFFs were not present in the uploaded archive; wire the bridge into the real files, rerun the actual frontend checks and validate model responses with both providers.
- Mount `/ask` and update `/meta`'s previous reserved-interface field, the original API contract, current project context and user guide after local verification. Update Docker entry point/dependencies and optionally copy `preview/` if you want preview in Docker. Preserve historical reports.
- Do not change the selected E2 model, the fixed 5 km grid, or prior validation results. GA comparison is shown on native separate scale; this version does not claim GA component-gap attribution.
- The regional comparison uses two explicit illustrative analysis boxes declared before evaluating their scores; confirm the scientific meaning and keep these bounds visible. They are not official geological regions.

Contains data from Geoscience Australia, licensed under CC BY 4.0.
