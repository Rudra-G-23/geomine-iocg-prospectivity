# Local integration QA — 6 December 2026

This record covers the product-refinement donor integration on branch
`enh/ai-analyst-chat-interface` (created from `enh/ghcr`). It is separate from the donor's
component-level QA in the parent directory.

## Source handling

- The donor ZIP was extracted to `/tmp/opencode/geomine-donor` and compared file by file;
  it was not copied over the checkout wholesale.
- Newer local work was preserved: GHCR release-tag automation, the release guide, canonical
  `.agents/prompts/` paths, the README dashboard image, and the existing `docs/product/`
  report location.
- Donor duplicate paths such as `.agents/prompt/`, the root `REPORT.md`,
  `requirements-export.txt`, and the donor package version bump were not imported.
- No raw data, generated serving artifact, model registry, `.env`, notebook, or snapshot
  was committed or overwritten.

## Commands and results

| Check | Result |
|---|---|
| `uv sync --frozen` | Passed with the locked environment. |
| `uv run --frozen ruff format --check .` | 77 files already formatted. |
| `uv run --frozen ruff check .` | All checks passed. |
| Dataset-independent `pytest` subset | 65 passed. |
| Full `uv run --frozen pytest -q` | 119 passed, 7 subtests passed, zero failures; temporary copies of the existing validated artifacts and raw inputs were exposed for the run and removed afterwards. |
| `npm run typecheck` | Passed. |
| `npm test` | 178 passed across 12 files. |
| `npm run test:integration` | 178 passed across 12 files. |
| `npm run build` | Passed; 331 modules, production bundle written to `frontend/dist`. |
| `docker compose config --quiet` | Passed. |
| `docker compose build app` | Passed; image `sha256:900eadb6f34d3458d72b2af3b8d4068bdcb71fe42d4cffe12e67545f63716356`, 344,763,457 bytes. No baseline image existed, so no size delta is claimed. |
| Installed-package import in runtime | `from geomine_iocg_prospectivity.web_app import app` passed without `/app/src` or `PYTHONPATH`. |
| Runtime identity and permissions | Non-root `uid=10001`; `/app` and the venv are read-only and root-owned; no raw data or secret environment values are present. |
| Real API with read-only bundle mount | `/api/health` returned `validated`, 30,380 cells, `phase-b3-v1`, run `20261205T091553703264Z`, bundle SHA-256 `4b15486b1745b3a0f9f903db336291ec11eaf45ffbfcf1e37291bbc85be17477`. |
| Real cell checks | `r-451_c175` returned the zero-score tie; `r-332_c101` returned 85.0. Candidate endpoint returned 20 saved targets. |
| Deterministic `/ask` | Grounding passed with 9 checked numeric expressions and one `explain` tool call. |
| Invalid session key | HTTP 400 with a generic message; the submitted value was not echoed. |
| Browser, real API | Desktop workspace, zero-cell and positive-cell Analyst evidence, Settings/Info dialogs, timestamp visible on hover (`opacity: 1`), locked composer without a provider, no console errors, and no horizontal overflow at 1440 px. |
| Browser, mobile | 390×844 width with no horizontal overflow; Analyst panel, evidence and anchored composer rendered. |
| Browser, snapshot | Snapshot build through Vite loaded the same cell evidence with zero `/api/` requests and no console errors. |
| Session key handling | A test key appeared only in the password field; it was absent from local storage, session storage, cookies and the URL, and the field was empty after reload. |

## Screenshots

- [Workspace](workspace-desktop.png)
- [Evidence-only Analyst](analyst-evidence-only.png)
- [Zero-score cell evidence](analyst-zero-cell.png)
- [Positive cell evidence](analyst-positive-cell.png)
- [Mobile Analyst](analyst-mobile.png)
- [Snapshot Analyst](analyst-snapshot.png)

These screenshots were captured from the running application at `http://127.0.0.1:8000`
unless labelled snapshot. They are after-change evidence only; the donor's parent QA images
provide the earlier visual reference.

## Limits and blocked checks

- The pipeline was not rerun because the worktree has no raw downloads or generated bundle.
  Full data-dependent tests and runtime checks used the existing validated bundle from the
  main checkout through temporary read-only mounts/copies, which were removed afterwards.
- No live Groq or Ollama answer was accepted. Provider availability, error/fallback display
  and request-scoped credential handling were checked by unit tests and the invalid-key path;
  that is not a successful LLM evaluation.
- No GitHub workflow was executed, no image was published, and no branch or remote setting
  was changed by this verification.
