# Local agent prompt — integrate the GeoMine reviewer showcase safely

You are working on my existing `geomine-iocg-prospectivity` repository. I have downloaded `geomine-reviewer-showcase.zip`, which contains a standalone, prebuilt static reviewer website and its deployment/verification tools. **Integrate only this website; do not change the existing application, data, model, UI, API, tests, Docker files, CI, GHCR workflow, root README or existing documentation.** The website is an additive overlay, not a replacement checkout.

## 1. Inspect and protect the checkout

- Read the repository's `AGENTS.md` and the delivered `showcase/README.md` and `showcase/review/QA_REPORT.md`. Inspect `git status --short`, current branch, `git remote -v`, default branch and existing worktrees/changes. Do not discard or stash changes without my approval. Do not run a destructive cleanup, reset, or `rsync --delete`.
- Locate the downloaded ZIP (ask only if it truly cannot be found). Extract it into a temporary directory outside the repository. Inspect its file list, reject unsafe paths, and verify it contains only `showcase/` plus the new `.github/workflows/pages-showcase.yml`.
- Create a new feature branch such as `feat/reviewer-showcase` from the appropriate reviewed base only if safe; otherwise explain the branch/worktree situation. Preserve all existing files. If `showcase/` or `pages-showcase.yml` already exists, compare and report conflicts before copying; do not overwrite silently.
- Record the pre-sync status and a hash inventory of existing protected files, or use an equivalent read-only comparison. Do not run the scientific pipeline just to install this site.

## 2. Copy only additive website paths

- Copy the delivery's `showcase/` directory and new `.github/workflows/pages-showcase.yml` to the corresponding paths in the existing checkout. The generated `showcase/site/` is the only public artifact. Do not import the original large repository ZIP, review screenshots into the site folder, raw data, model bundles or secrets.
- Keep the existing frontend intact. Do not merge the website UI into React/OpenLayers, add new runtime services, or connect the website to the local API. Preserve the static recorded-evidence and no-live-LLM labels.
- Compare `showcase/site/assets/provenance.json` source hashes against the local historical records, and report discrepancies instead of changing scientific numbers. The public site references `main`; verify that linked source files exist on the merge target. If necessary, propose a website-only link correction. The 0.0.1 registry tag is user-reported; check the package if accessible. Do not claim live-provider or Docker acceptance without evidence.
- Verify the desired Pages deployment branch. The provided workflow deploys only `main` and does not deploy PRs. If the default production branch is different, propose an edit **only** to the new Pages workflow. Do not alter container/CI/integration workflows.

## 3. Verify the website

Run from the repository root:

```bash
python3 showcase/tools/check_static.py
node --check showcase/site/assets/site.js  # if Node is present
node --check showcase/site/assets/data.js  # if Node is present
python3 -m http.server 8080 --directory showcase/site
```

Preview the site at `http://localhost:8080/`. No npm install, backend, Docker, provider key or new data rebuild is needed. Stop the server after manual checks. Use a separate temporary Python environment if installing optional test packages. If Playwright and Chromium are available, run standard real-HTTP browser verification:

```bash
python3 -m pip install playwright beautifulsoup4
python3 -m playwright install chromium
python3 showcase/tools/verify.py
```

Check all six pages on 1440×1000, 768×1024, 390×844 and 320×740. On desktop and mobile, switch every geological layer, select all seven recorded cells, check the zero-response explanation and criterion disclosure, browse all ten exact Analyst transcripts and the blocked case, switch the application screenshot gallery, use mobile navigation and copy a command. Test the link and image paths under the project Pages prefix. Inspect captured screenshots, note any real flaws, and fix only website paths. If the environment blocks browser navigation, say so and use `--inline` as a partial visual check; never claim full HTTP browser navigation was tested. Retain the new review outputs.

## 4. Review, publish only on my approval

- Compare pre-sync and post-sync file inventories. Confirm existing source files, application UI, model artifacts, data and Docker/GHCR workflows are byte-identical. Review `git status`, `git diff --stat` and the staged file list; stage only the new website and workflow if I ask you to stage. Do not commit, push, open a PR, change repository settings or publish until I authorize that action.
- Explain how to select Settings → Pages → GitHub Actions and use the independent Pages workflow after merging to `main`. The workflow uploads only `showcase/site`. The intended URL is `https://rudra-g-23.github.io/geomine-iocg-prospectivity/`; do not report it live until the actual deployment is verified.
- Return a concise sync report: files copied, collision decisions, source-hash comparisons, validation results, screenshots, any blocker, how to run locally and exact publication steps. Clearly distinguish historical original-app verification, current website verification, and untested live deployment. If I later authorize publication, check the workflow and all six pages on the real URL.
