# Integrate GeoMine Explorer product refinement into my local repository

You are acting as a senior product engineer, geospatial UI designer, and QA engineer. My source repository is `Rudra-G-23/geomine-iocg-prospectivity`, branch `feat/sync-organized-product`. I have a working local application and generated scientific artifacts. The donor ZIP `GeoMine-Explorer-product-refinement.zip` is a modified copy of my Phase 4 export, not a confirmed copy of the latest remote branch. Integrate it safely without undoing newer local changes.

## 1. Establish the baseline and preserve work

Read `AGENTS.md`, existing `.agents/` instructions, `README.md`, `deploy/README.md`, `docs/product-refinement/PRODUCT_REFINEMENT.md` and `docs/product-refinement/CHANGED_FILES.md`. Check branch, `git status --short`, staged/unstaged differences and current HEAD. Inspect existing scripts, Docker config, lockfiles, and the scientific data contracts. Do not discard changes, reset hard, force-push, delete untracked files, commit secrets or overwrite .env. Do not copy the donor over the repository wholesale. Extract the ZIP into a sibling temporary directory. Compare the listed changed files with the local files, and merge their intentions, preserving newer fixes. Never overwrite local raw data, data/processed, generated model registry, frontend/public/snapshot, notebooks, or local reports with incomplete donor copies. Do not modify data values, model formula, weights, geographic projection, model selection, ranking, candidate eligibility, or OpenLayers renderer. Escalate genuine conflicts before replacing scientific logic.

## 2. Product acceptance criteria

- Title GeoMine Explorer; three calm inspector tabs without demo/count badges. Keep existing map interactions, local search, selection, map actions, export and candidate filters. Add visible rectangular affordances and a contextual explanation of exclusion distance and minimum candidate spacing. Settings and Info replace visible Model & Data, Help and Local API links, without deleting access to their content. Settings includes AI & providers, Model & data, About & help and the repository star link.
- Analyst should be a focused conversation, not a settings dashboard: clean empty state, frozen context, concise question bubble with timestamp revealed on hover/focus, chronological history, pending/error/cancel states, scrollable responses and anchored composer. No welcome screen after any message; no provider dropdown in chat. Show a concise answer/result and limiting evidence first, then component bars, useful formula explanation, candidate table, spatial validation or regional comparison only when structured results support them; details and JSON should be collapsed. Never extract numerical chart values from LLM prose. No invented values, probabilities, drilling estimates or geological observations. Preserve all existing map/source identity guards, model/version compatibility, grounding and error handling.
- Evidence-only is the default if no provider is enabled. Inspect > Explain this cell must call canonical evidence and show the model score, its limits and relevant metadata, including for zero and missing values; it must not require an LLM. Other conversational prompts must be gated behind provider setup in the frontend. Settings icon opens shared settings. Connected chat may use grounded deterministic fallback when a provider fails, but display the actual provider and failure status clearly. Verify snapshot mode without trying live inference.
- Groq session credentials live in memory only, are not written to local storage/files/URLs, are sent only to the correct API over loopback or same-origin HTTPS, and the server forwards them to Groq for inference. No logging of credentials or secret injection into the build. Do not claim the key never leaves the computer if hosted inference is selected. Test clear/reload and the server-configured-key path. Validate an invalid key without exposing it. Ollama model detection must query configured server; follow `.agents/prompts/context/ollama-local-setup.md`, inspect OS/RAM/WSL, use already-installed models if suitable, and ask before any downloads. Never give the browser shell access.

## 3. Reproduce and test on the actual local build

Run the baseline first if available. Preserve the exact existing lockfiles and pinned versions; do not upgrade dependencies arbitrarily. Run:

```sh
uv sync --frozen
uv run --frozen ruff check .
uv run --frozen ruff format --check .
uv run --frozen pytest -q
cd frontend
npm ci --no-audit --no-fund
npm run typecheck
npm test
npm run test:integration
npm run build
cd ..
docker compose config --quiet
```

If snapshot files are missing, use the documented canonical pipeline (`uv run --frozen python geomine.py pipeline --download` only after confirming data download/recomputation is wanted). Do not create fake production data or suppress real-data tests. Run the normal dataset-independent CI subset first; run the complete data-dependent suite once artifacts are ready. If Ruff finds formatting errors, run it only on relevant changed files and review the diff. Resolve actual type errors, test failures and dependency issues; do not loosen assertions or scientific checks to obtain green checks.

Record baseline image ID and size using `docker image inspect` and `sh scripts/audit-image.sh <baseline-image-tag>`; retain it until comparison is complete. Build the updated app (`docker compose build app`), audit the new image, then start it (`docker compose up -d --wait --wait-timeout 180`). Verify health, full application, real API cell score/metadata, candidates and the Analyst against the actual data, both zero and positive cells, source changes and model identity. Check Docker runtime can import the installed package without copying source and can read the read-only mounted assets as the non-root user. Confirm no raw data, environment secrets or model weights were baked into the app image. Report actual size deltas, not estimates. Keep heavy scientific dependencies until a measured import/serving audit justifies a separate locked runtime dependency group; no blind deletions. Optional Ollama image/model volume is separate from the app image.

Use Chromium/Playwright (or another installed browser automation tool). Verify the actual running URL, not merely a static mock. Capture before/after screenshots of the full workspace and Analyst at desktop and mobile widths. Test no key, explicit selected-cell request, local installed model, hosted key if user provides one, error/fallback, timestamps on focus, keyboard/escape, no stale responses/map actions after selection change, provider switching, and narrow width. Compare code with visual results. The supplied labelled component screenshots are QA references, not full-stack deployment proof.

## 4. Git workflow and quality gate

Inspect existing pre-commit configuration. After user approval, `sh scripts/install-git-hooks.sh` enables the repository's Ruff checks for this clone; merge existing hooks safely. Review workflows: normal push/PR gates run dataset-independent Python/frontend tests and a Docker image build/audit; main and feature branch pushes also reproduce data and run all tests. Set GitHub branch protection to require `quality-gate` and `real-data` for relevant branches if desired. Full data reproduction incurs CI minutes/downloads; adjust triggers deliberately if necessary. GitHub checks after a push cannot undo the push. Existing manual GHCR publication remains opt-in; do not publish, commit, or push without explicit approval. Report all test results, any failed or skipped checks, changed files, screenshots and size comparison.

## 5. Next design iteration, only after the above is green

Prioritize linked two-map comparison, lowest-component map with ties/missing values handled, and a guided Source → Energy → Pathway → Deposition → E2 conceptual explanation. Keep selection and camera stable and restore view on exit; do not portray a measured geological flow or chronology. Add derived criteria layers and area comparison only after the API and provenance contracts support them. Do not introduce real 3D, orebody predictions or geological background datasets without verified data. Build useful workflows rather than decorative charts. End with a concise product review describing what changed, why, where the evidence came from, limitations, and recommended next action.
