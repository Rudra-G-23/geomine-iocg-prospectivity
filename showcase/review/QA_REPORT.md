# GeoMine reviewer website — implementation and verification

## Delivered scope

Six responsive static pages, independent from the original application. The reviewer is guided from the exploration problem to evidence, case review, historical model performance, grounded Analyst transcripts, and reproducibility. The color system uses deep geological teal, restrained copper, and light editorial sections. Hierarchy, readable typography, clear captions, low-noise navigation and progressively disclosed technical evidence are intentional. Motion is limited to entry transitions, a subtle map marker pulse, layer changes and component bars; `prefers-reduced-motion` disables motion. The mobile Analyst uses a compact native select rather than a tall desktop list. All interactive content is local and read-only.

## Evidence discipline

- Used the uploaded repository's recorded December 5 local API grid arrays, current HTTP examples, five actual Chromium captures, original scientific figures, historical metrics, and ten original deterministic evaluation transcripts. The site retains source hashes and exact recorded values in `site/assets/provenance.json` and `data.js`.
- The map uses a fixed display palette; zero has a separate swatch and the unrecorded footprint is transparent. Raster output is one pixel per original cell, with no interpolation. It is a projected evidence visualization, not a new production map or live GIS backend.
- Retained the weak transfer results, zero-score ties, sparse positives, post-selection caveat, provisional datum, no calibrated discovery probability, and the blocked Analyst case. No claims of commercial deployment, proven ore, live model acceptance or ROI.
- The current target examples use the captured five-target API response, not the historical top-ten CSV or full local twenty-target list. This distinction avoids inconsistencies across different post-score target requests.

## Test results

| Check | Result |
|---|---|
| Static HTML references | PASS — 6 pages, 142 local references, 42 original source hash records |
| JavaScript syntax | PASS — both site.js and data.js checked with Node |
| Real HTTP files under project Pages prefix | PASS — all shipped files and default index path served with exact bytes (see browser-results.json) |
| Chromium version | 144.0.7559.96 |
| Responsive page checks | PASS — 24 checks: all six pages at 1440×1000, 768×1024, 390×844, 320×740 |
| Internal page links and images | PASS — local path existence, image loading, one H1, active nav, no document overflow |
| Interaction checks | PASS — 9 groups (see JSON); layers, screenshots, 7 cell choices, 10 exact answers, blocked verdict, disclosures, copy-control feedback, mobile navigation open/close |
| Chromium console/page errors | 0 |
| Full-page screenshots | 12 — each page desktop and mobile |
| Additional interaction screenshots | 7 — layer view, zero cell, blocked Analyst, mobile menu |
| Source integrity | PASS — original ZIP members compared byte-for-byte against untouched extracted checkout; no overlay collisions (see source-integrity.json) |
| Live public Pages deployment | NOT RUN — user must merge, configure Pages and publish |
| Original application or Docker | NOT RUN / NOT MODIFIED — out of scope; historical verification is linked separately |

**Important verification limitation:** Administrator policy in the delivery environment blocked Chromium navigation to localhost and file URLs (`ERR_BLOCKED_BY_ADMINISTRATOR`). The actual final pages were rendered in Chromium using a local-content test fixture with the same HTML, CSS, data and interaction logic; only local image and script/style references were embedded in the fixture. Python independently served every file and checked HTTP 200 and byte identity under the intended project path. This is real Chromium rendering and interaction verification, not an end-to-end browser URL/navigation test. Internal links were checked for existence and relative paths, but mobile link clicks and clipboard contents were not independently verified in normal HTTP mode. The copy handler's feedback and exact command text were tested. Standard `verify.py` mode performs real browser navigation locally. Run it before publishing. No administrative policy was changed. Browser screenshot evidence is labelled as the inline-render mode in the QA JSON.

Visual inspection of the desktop and mobile contact sheets confirmed consistent typography, logical page flow, readable panels and no obvious clipped content. The map palette/legend and compact mobile question selector were refined before the final test pass. Dense scientific tables remain intentionally horizontally scrollable on narrow devices; original application screenshots are preserved and can be opened full-size. These are manual and automated checks, not a formal accessibility audit or physical device test. External links, GHCR tag and source paths on remote main must be checked once synchronized. No multi-subagent orchestration was available; work was separated into source audit, implementation, static checks, browser interaction verification, visual inspection, and release/sync packaging instead.

## Screenshots

Open `index.html` in this review folder to browse all captures, or use the contact sheets. Each full-page PNG was produced by Chromium, not an image generator. The original GeoMine application captures embedded in the website are preserved source evidence, not new application testing.

## Local synchronization re-verification — 6 December 2026

The synchronized worktree was re-checked in standard HTTP-navigation mode with Playwright and Chromium 159.0.8154.6:

```bash
CHROMIUM_PATH=/path/to/chrome \
  uv run --no-project --with playwright --with beautifulsoup4 python showcase/tools/verify.py
```

Result: **PASS** — 24 responsive page checks, 9 interaction groups, 26 HTTP paths verified byte-for-byte, 19 screenshots, and 0 console/page errors. `browser-results.json` and the screenshots in this folder were regenerated by that run. The live GitHub Pages deployment remains untested.

One verifier-only fix was required: after opening the zero-cell criterion disclosure, the selected map marker could sit under the sticky header, so a forced click landed on the header. `showcase/tools/verify.py` now scrolls the marker to the viewport centre before clicking. No website HTML, CSS, data, or scientific values were changed.

