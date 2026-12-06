# GeoMine reviewer showcase

**A separate, static GitHub Pages website.** This is an additive website for the AI/ML engineering review, not a replacement for the GeoMine application, a commercial landing page, or a live inference service.

## 1. Quick preview (no build, Docker, data download, or npm)

Extract the delivery ZIP. From its root (or from the repository root after synchronization):

```bash
python3 -m http.server 8080 --directory showcase/site
```

Open <http://localhost:8080/> in a browser. On Windows, use `python` in place of `python3` if necessary. Press Ctrl+C to stop the server. The static assets are self-contained; a normal browser needs no backend or internet to use the recorded interactions. External repository links require internet. For phone testing on a trusted local network, run the server with `--bind 0.0.0.0`, open `http://<your-computer-LAN-IP>:8080/`, and stop it afterward; do not expose it publicly. After publishing, simply share the GitHub Pages URL.

Alternatively, open `showcase/site/index.html` in a normal desktop browser; the HTTP server is recommended for realistic navigation and clipboard behavior.

## 2. Pages

| Page | Reviewer goal | Genuine evidence used |
|---|---|---|
| Overview | Understand the problem, value and scientific boundary quickly | E2 grid, December 5 local screenshot, verified run counts |
| Solution | Understand inputs → assessment → serving | Five actual recorded API layer grids and four real application screenshots |
| Case study | Follow a real location through the geology | Five captured API targets, two acceptance-point explanations, exact components and original footprint figure |
| Evidence | Review model selection, results and limitations | Historical metrics CSV, selected E2 figure and success curves |
| Analyst | See actual grounded behavior without setup | All ten original deterministic evaluation transcripts, facts, tool returns and verdicts |
| Deployment | Reproduce the original application | Existing pipeline/Compose commands, verification records and user-reported GHCR 0.0.1 option |

The site contains no artificial scientific values, generic product screenshots, invented live model answers, fabricated customer claims, or commercial purchase controls. A score is not a discovery probability; the case-study grid is a read-only visualization derived from recorded API arrays, not a replacement GIS application. Candidate points are screening locations. The five captured targets are from a specific API query; they are not the entire 20-target local application list. Analyst scenarios are recorded, not new inference.

## 3. Install into the existing repository safely

The ZIP is an **additive overlay**, not a replacement repository. Only these new paths are supplied:

```text
.github/workflows/pages-showcase.yml
showcase/
  README.md
  LOCAL_SYNC_PROMPT.md
  site/                         # ONLY this directory is published
    index.html
    solution.html
    case-study.html
    evidence.html
    analyst.html
    deployment.html
    .nojekyll
    assets/
  tools/
    build.py                    # Optional source-derived regeneration
    check_static.py             # Offline validation, no extra packages
    verify.py                   # Playwright/Chromium verification
  review/
    QA_REPORT.md
    browser-results.json
    screenshots/                # Desktop/mobile originals + interaction states
    desktop-contact-sheet.jpg
    mobile-contact-sheet.jpg
    index.html                  # Local screenshot gallery; not published
```

1. Make a clean checkpoint or create a new branch in the existing checkout. Preserve all untracked work. Do not copy over the entire checkout.
2. Copy **only** `showcase/` and `.github/workflows/pages-showcase.yml` from the delivery. Check for a pre-existing directory or workflow first. If present, stop and merge carefully; never overwrite it blindly.
3. Run `python3 showcase/tools/check_static.py`. Preview the site using the command above. Review the original source links against the branch that will be merged. Run the optional full browser verification below.
4. Review `git status --short`, `git diff --stat`, and the staged file list. The application (`frontend/`, `src/`, `models/`, data, Docker files, existing workflows and root README) must remain unchanged. Only stage the newly approved paths. Create a PR and merge once reviewed.

The supplied `LOCAL_SYNC_PROMPT.md` is ready to give to a local coding agent. No change to the root README is required. You can add a link to the deployed showcase later as a separate, explicitly approved change.

## 4. Deploy GitHub Pages

The independent workflow `pages-showcase.yml` follows GitHub's documented custom Pages workflow (https://docs.github.com/en/get-started/start-your-journey/deploying-your-website-automatically). It checks static references, publishes **only** `showcase/site`, and deploys on `main` pushes affecting the site, or a manual dispatch on `main`. Pull requests run the static check without publishing. It does not invoke, modify or publish the Docker image.

- Open the GitHub repository → **Settings → Pages → Build and deployment → Source → GitHub Actions**.
- Confirm `main` is the desired production branch. If the actual default branch differs, update the new workflow's branch and condition together after review; keep the existing workflows untouched.
- Merge the website branch into `main`. Or run **Actions → Deploy GeoMine reviewer showcase → Run workflow**, selecting `main` if this is already merged.
- Check the deployment run and open its actual environment URL. Expected project URL: `https://rudra-g-23.github.io/geomine-iocg-prospectivity/`.
- Visit each page, exercise the layers, choose a cell and an Analyst question, and test on a phone. Only after verifying the public URL, share it. This delivery has not published or verified the live GitHub Pages URL.

GitHub Pages cannot run FastAPI, Docker or an LLM. All public interactions are static. No API keys, raw geospatial input archive, model bundles, evaluation secrets, or original repository files are uploaded by this workflow. Only the source-derived, public-facing assets and pages in `showcase/site` are published. GitHub's current workflow actions are major-version tags; pin them to verified SHAs if the repository's policy requires it.

## 5. Update content or evidence

The prepared site is already deployable. No dependency install is needed to serve or publish it. To regenerate with the exact recorded evidence in the uploaded source tree:

```bash
python3 -m pip install Pillow
python3 showcase/tools/build.py --repo .
python3 showcase/tools/check_static.py
```

`build.py` regenerates HTML, source-derived raster maps, WebP screenshot/figure derivatives, data.js, and provenance.json. Hand-authored `site.css`, `site.js`, and `favicon.svg` remain in `site/assets/`. Edit the HTML templates in `build.py` if you plan to regenerate. The recorded run is explicitly pinned to December 5, 2026; a newer model run should be adopted deliberately (update evidence paths, numbers, captions, limitations and tests together), not silently substituted. `assets/provenance.json` lists each used source path and SHA-256. The map images use exact row/column cells, north-up in EPSG:3577, with a display-only palette; no interpolation. The prepared source ZIP need not be shared or published.

The repository snapshot still describes registry publication as planned in a few guides; the user's latest statement indicates a published image. The website labels the 0.0.1 tag as user-reported and directs readers to verify the package. Do not claim successful fresh-container or live-provider runs from this delivery. Source links target `main`; verify the links after merging because the source ZIP may include changes not yet on that branch.

## 6. Browser verification (optional, local)

```bash
python3 -m pip install playwright beautifulsoup4
python3 -m playwright install chromium
python3 showcase/tools/verify.py
```

This script hosts the site under `/geomine-iocg-prospectivity/` using a temporary symlink and a local HTTP server (WSL/Linux is recommended). On Linux, install browser system dependencies if required by Playwright. Set `CHROMIUM_PATH` to the local Chromium binary if needed. It checks four viewport sizes, captures all six pages at desktop and mobile sizes, checks interactions, and writes screenshots plus machine-readable results. The standard mode tests actual browser navigation. The current delivery environment blocked local URL navigation in Chromium; the provided `--inline` fallback renders the same content with only local asset URLs embedded, and separately tests real HTTP paths via Python. Run standard mode in your unrestricted local environment before publishing.

The screenshots and QA record are in `showcase/review/`, excluded from the deployed site. See [QA report](review/QA_REPORT.md).
