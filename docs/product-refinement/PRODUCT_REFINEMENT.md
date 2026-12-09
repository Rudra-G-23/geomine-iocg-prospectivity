# GeoMine Explorer — product refinement

## Scope and source

The donor is the supplied Phase 4 ZIP, with its existing model, OpenLayers renderer and scientific artifacts/reports. The linked GitHub branch was not retrievable in this environment, so this package is not a verified diff against remote HEAD. The uploaded ZIP does not include the generated serving Parquets or browser snapshot; those must be preserved in the working clone or reproduced deliberately. This is a code delivery, not a scientific re-evaluation or full deployed application certification.

## What changed and why

| Area | Implementation | Product rationale |
|---|---|---|
| Workspace | GeoMine Explorer title; simplified tabs; Settings and Info; bordered search/filter; candidate distance and spacing help | Keep primary exploration actions visible and utility controls out of the way. |
| Analyst | Unified chronological conversation, question timestamps on hover/focus, concise welcome, pinned cell context, settings access, pending/cancel/error, provider-gated composer | Correct the welcome-state bug and reduce clutter; make state and next action obvious. |
| Verified evidence | Canonical selected-cell path, score and reason first, four components and existing visual formula; structured API charts/tables for cell, contributor, targets, validation, regions, GA and coverage | Present numbers from typed/structured verified tool results; preserve raw evidence and limitations behind disclosure. |
| Provider setup | Shared categorized Settings, optional in-memory Groq key, provider-specific request headers, Ollama server model discovery, setup prompt, project link | Start usable without a key, make configuration intentional and transparent. No browser shell or silent model download. |
| Docker | Keep slim multi-stage pinned bases, BuildKit caches for dependency installation, no recursive chown of copied venv, no duplicate source copy, exclude caches/tests | Reduce potential duplicated layers; preserve locked dependencies and non-root read-only runtime. |
| Automation | Opt-in local Git hook; dataset-independent CI plus aggregate quality gate; real-data integration triggers on main/feature branch and PR to main | Validate each push, avoid snapshot-dependent failures on clean CI, run complete tests once real artifacts exist. |

Design references: Nielsen Norman Group, Progressive Disclosure (https://www.nngroup.com/articles/progressive-disclosure/); Microsoft Research HAX Guidelines for Human-AI Interaction (https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/); Docker build best practices (https://docs.docker.com/build/building/best-practices/). Applied as design guidance, not a claim of formal usability testing.

## Verification evidence (actual environment)

- **35 Python tests passed**: `PYTHONPATH=src pytest -q tests/test_phase4_analyst.py tests/test_runtime.py --disable-warnings` (existing 29 Analyst checks, two added credential/request-scoping checks, four runtime checks). This uses the available Python environment, not the pinned full uv environment.
- **52 TypeScript/TSX files transpiled**, zero syntax diagnostics, with available TypeScript 5.8. This is not a complete TypeScript semantic typecheck or the locked Vite production build.
- **Chromium component tests passed**: explicit cell explanation and disappearance of welcome state; visual formula replay; Settings and local model selection; candidate table and map-focus callback; validation visual; API cell visual; 390 px viewport without horizontal page overflow; repository link and Escape; no page errors. The harness used actual updated React component code, the available offline React 19.1.1 runtime, recorded API results from the donor and a small synthetic adapter/status fixture. Browser screenshots are labelled as such. It did not run the whole application or OpenLayers map with real data, or a live LLM. See `qa/`.
- Full `npm ci`, locked typecheck/build, frontend Vitest suite, full Python scientific suite, Ruff, real provider calls and Docker build/runtime were not verified here: offline dependencies, missing generated data, and no Docker daemon. The locked project uses Node 24 and Python 3.13; do not infer a green GitHub workflow from these local checks. No GitHub branch, package, commit or remote workflow was changed. No separate sub-agents were available; review was conducted by the current assistant across product, backend/security and infrastructure.

## Security and environment decisions

The local browser cannot safely enumerate arbitrary files or install Ollama. Model discovery uses the configured Ollama `/api/tags` endpoint; it reports actual installed tags, not guaranteed inference success. Native host and Compose paths are documented in `.agents/prompts/context/ollama-local-setup.md`. A session key is not persisted by GeoMine; it is forwarded to the app API and hosted Groq for inference and can be visible to debugging infrastructure. The app defaults to a loopback bind; do not expose the unauthenticated local app to untrusted networks. A browser key is not the same as an encrypted secret vault. The existing backend fallback remains; the evidence-only restriction is a frontend workflow, not an authorization boundary for the deterministic API.

## Docker and CI follow-up

The original image reportedly measured 2.9 GB. The recursive ownership change after copying the virtual environment could duplicate much of that layer; no measured size reduction is claimed. Run `sh scripts/audit-image.sh <image>` before and after the build. Native scientific wheels may remain large. Split serving/training dependency groups only after measuring runtime imports and preserving a reproducible lock. The optional Ollama image/weights are separate, and local image size is not compressed registry download size.

Normal CI runs a subset of frontend tests that does not require the ignored snapshot; integration reproduces data and runs all Python and frontend tests. Real-data integration runs on main/feature pushes and main PRs and can use substantial CI time. Install the Git hook separately per clone; branch protection is a GitHub setting, not automatically applied. GHCR publication remains manual opt-in.

## Future scope (deliberately not implemented)

Linked maps, lowest-component regional map, multi-candidate comparison tray, input/criteria maps, drawn region analysis, new geological datasets and a full multi-layer guided map tour are valuable but separate tasks. Start with actual build verification, then linked maps and limiting-component view. Do not imply real subsurface depth or measured geological movement from these two-dimensional proxies.

## Local integration

Read `.agents/prompts/context/geomine-product-sync.md`. Compare changed files with the actual local branch before merging; preserve working data and local changes. The donor ZIP is not a replacement for a complete generated data installation. Use the screenshots as component-level visual references and repeat browser QA against the deployed local application.

## Local integration addendum (2026-12-06)

The donor was merged into branch `enh/ai-analyst-chat-interface` from `enh/ghcr`, preserving
the newer GHCR release-tag workflow, release guide, canonical `.agents/prompts/` paths and
the local README dashboard image. Donor duplicate paths and the package version bump were
not imported.

The merged code passed the locked Python environment, Ruff, the dataset-independent Python
subset and full data-dependent suite (119 tests plus 7 subtests), TypeScript, 178 frontend
tests, frontend integration tests and the production build. The app image built without a
`/app/src` copy, imported the installed package as the non-root user, and ran against the
existing validated read-only bundle: 30,380 cells, `phase-b3-v1`, zero and positive cell
explanations, 20 candidates, and a grounded deterministic answer. Browser QA covered
desktop and mobile widths, Settings/Info, timestamp disclosure, provider-gated composer,
session-key non-persistence, and snapshot mode without `/api/` requests.

This is not a live LLM acceptance, a fresh pipeline reproduction, a GitHub Actions run or a
published image. The full commands, screenshots and limitations are in
[local integration QA](qa/local-integration/README.md).
