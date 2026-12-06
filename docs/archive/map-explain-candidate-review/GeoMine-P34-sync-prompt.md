# Local coding-agent prompt — GeoMine P3/P4 Explain and Candidate Review

You are working in my actual local clone of `Rudra-G-23/geomine-iocg-prospectivity`, not in the extracted archive. Execute this task carefully and verify actual behavior. Do not treat the ZIP's fixture results as a production pass. The source ZIP for this increment is `GeoMine-P34-Explain-Candidate-Review.zip` and its intended base is `GeoMine-P12-Map-Intelligence.zip`. Extract it into a separate directory beside the local clone.

## Objective

Preserve all accepted P1/P2 functionality. Add P3 selected-cell walkthrough and P4 pinned candidate comparison. Review and resolve only incremental changes relative to accepted P12. Do NOT merge this on top of the original Phase 4 ZIP or bypass P12 acceptance.

1. Inspect `git status --short`, current branch, recent history, `AGENTS.md`, narrower instructions, `README.md`, `.agents/context/GOAL.md`, `.agents/context/WORK_LOG.md`, and `docs/engineering/ARCHITECTURE.md` / `MODEL_VERSIONS.md` in my actual checkout. Read the extracted `docs/product-next/p34/RELEASE.md` and `CHANGE_MANIFEST.json`. For P34 verify P12 acceptance evidence and base first.
2. Back up uncommitted and unique local changes outside the repo. Create a separate worktree or branch `feat/product-p34-explain-candidates` from the reviewed, appropriate local base. Do not reset, clean, force-push, or replace the entire tree. Never copy `.git`, caches, virtualenvs, `.env`, secrets, user settings, or generated data from a source ZIP over the local versions. Keep existing raw ZIP, workbook, .gdb/raster sidecars, processed data, DVC pointers, active model, model artifacts, snapshots and historical documentation. Use the current local `.env` without exposing it. Preserve newer local changes. Ask before any destructive operation or remote action.
3. Compare source bytes to the manifest's base and release hashes; inspect the diffs instead of blindly copying. If a local file matches its base hash, apply the supplied changed file; if it differs, manually reconcile and document the reason. Treat removed paths as review suggestions, never as automatic deletions. Keep P12 docs/screenshots when applying P34. Apply only the relevant code/test/doc changes and check compatibility with the current branch. Do not copy the fake map into the application, invent geological layers, or modify model/serving numerical artifacts.
4. Review scientific and UI invariants: E2 0–100, components 0–1, criteria 0–1000; relative evidence, never a discovery probability. Exact ties and missing values are distinct; preserve zeros, E2 score, rank, model version and serving build. Range is inclusive and visual-only, E2 normalized only for selection, fixed legends and overlay markers; numeric filtering is disabled for Lowest component. Compare must share actual OpenLayers View, keep selected cell, zoom/pan together, and fail visibly for misaligned/missing data. Keep API/snapshot separation and user settings. P34 guide must use canonical cell evidence, respect reduced motion, stop when selection/source changes and restore previous layer/filter; pin limit four, original ranks and on-demand canonical detail verification, clear unavailable coverage instead of manufacturing a percentage. Do not add network/LLM calls for deterministic visuals.
5. Reuse the current validated serving bundle. Run `python geomine.py doctor` and examine the current local model pointer, model identity, DVC status and source integrity. Run the full pipeline only if the required serving artifacts are missing or genuinely stale; do not regenerate them merely to change a frontend. If inputs are missing, report the exact file/command and preserve the active model. Follow the existing 8 GB laptop resource limits; avoid simultaneous heavy GIS/training jobs.

## Required verification before merge

Run and record the exact commands, exit codes, versions and failures. Do not claim success for a skipped test. Use Node 24 from `.nvmrc` and existing locked packages, not an unreviewed lockfile update.

```bash
# Repo root
python geomine.py doctor
uv sync --frozen
uv run ruff check .
uv run ruff format --check .
uv run pytest -q
# Frontend
cd frontend
npm ci
npm run typecheck
npm test
npm run build
npm run test:integration  # requires the existing real snapshot; report if absent
cd ..
# Use either the documented native server or Docker, not two instances on same port.
docker compose build app
docker compose up -d app
docker compose ps
```

If Docker is unavailable, use the repository's `python geomine.py serve` workflow with the built UI and actual API. Keep the app local. Use the available Chromium skill on the **actual running app**, not the provided synthetic screenshots. Reuse an existing browser testing environment with Playwright; if needed, ask before installing Playwright/Chromium in a separate test environment (do not change production dependency locks). Run from the repo root:

```bash
python frontend/e2e/verify_map_workflows.py --stage p34 --url http://127.0.0.1:8000/ --out /tmp/geomine-real-p34
```

Test the real OpenLayers views and actual data, including pan/zoom on either map, independent layer legends, same selected cell, category counts sum to actual grid size, all filter bounds, zero/missing semantics, map redraw, viewport on resize, error/retry and original Explore/Inspect/Candidates/Analyst/Settings/Search/Help/Model sections. On P34 also test all five guide steps, manual/auto playback and reduced motion, restore/keep, selection invalidation, 2–4 pinned candidates, fifth disabled, pin removal, detail failure/retry, actual map highlight and inspection, and saved snapshot mode where supported. Verify no uncaught errors or unexpected network requests. Capture real before/after desktop (1440x900), laptop (1024x768) and mobile (390x844) screenshots. Test settings and keyboard navigation; record any accessibility or performance issue instead of hiding it. Compare real API results with unchanged model artifacts and old application, never with fixture numbers.

Record results in a dated `docs/product-next/local-verification/` report: source/base commit, changed file decisions, scientific invariants, exact commands/results, screenshots, blockers, performance observations and proposed next action. Update the living work log and goal without deleting historical records. If any full or real-map check fails, fix the source and rerun; do not merge a failing branch. Stage only reviewed work and show `git diff --stat` / `git diff --check`; do not push, publish an image or modify the remote unless I explicitly authorize it. The two ZIPs are sequential release candidates, not a guarantee of a clean production build.
