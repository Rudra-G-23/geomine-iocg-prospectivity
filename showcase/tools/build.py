#!/usr/bin/env python3
"""Create the static reviewer showcase from the recorded repository evidence.
Requires Pillow only to regenerate raster and screenshot assets; prebuilt site is included.
Run from repo root: python showcase/tools/build.py --repo .
"""

import argparse
import csv
import hashlib
import html
import json
from pathlib import Path

from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("--repo", type=Path, required=True)
args = parser.parse_args()
repo = args.repo.resolve()
root = Path(__file__).resolve().parents[1]
site = root / "site"
assets = site / "assets"
assets.mkdir(parents=True, exist_ok=True)
run = "docs/engineering/local-sync/20261205T091428Z"
http = f"{run}/http"
report = "docs/phases/p1/phase-b3"
ev = "eval/phase4_results/20261205T063535933002Z-deterministic"
repo_url = "https://github.com/Rudra-G-23/geomine-iocg-prospectivity"
records = {}


def source(p):
    f = repo / p
    b = f.read_bytes()
    records[p] = {"sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b)}
    return f


def load(p):
    return json.loads(source(p).read_text())


def e(s):
    return html.escape(str(s), quote=True)


def copy_img(p, name):
    f = source(p)
    im = Image.open(f).convert("RGB")
    im.thumbnail((1650, 1200))
    im.save(assets / (name + ".webp"), quality=92, method=6)
    return f"assets/{name}.webp"


for name in ("map", "target-selected", "cell-evidence", "cloncurry", "analyst"):
    copy_img(f"{run}/browser-{name}.png", name)
copy_img(f"{report}/figures/selected_baseline_map.png", "original-score")
copy_img(f"{report}/figures/success_curves.png", "success-curves")
copy_img("docs/phases/p1/phase-b2/figures/footprint_deposit_subtypes.png", "footprint")
for p in [
    "README.md",
    "docs/product/PROJECT_STORY.md",
    "docs/product/REPORT.md",
    "docs/engineering/VERIFICATION.md",
    f"{run}/SYNC_REPORT.md",
    "docs/phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md",
    f"{report}/MODEL_IMPROVEMENT_REPORT.md",
    f"{report}/MODEL_SELECTION.md",
    "docs/phases/p3/p3-analyst/PHASE4_TEST_REPORT.md",
    "deploy/README.md",
    "compose.registry.yaml",
    "docs/phases/p3/p3-map/sources-and-licenses.md",
    "LICENSE",
]:
    source(p)
health = load(f"{http}/health.json")
meta = load(f"{http}/meta.json")
targets = load(f"{http}/targets.json")
cl = load(f"{http}/explain_cloncurry.json")
tc = load(f"{http}/explain_tennant.json")
layers = {
    k: load(f"{http}/layers_{k}.json")
    for k in ["score", "source", "energy", "pathway", "deposition"]
}
# Render exact cell indices in projected space. Values are not recomputed or interpolated.
cellset = {(r, c) for r, c, v in layers["score"]["cells"]}
assert len(cellset) == 30380
rmin = min(r for r, c in cellset)
rmax = max(r for r, c in cellset)
cmin = min(c for r, c in cellset)
cmax = max(c for r, c in cellset)
w = cmax - cmin + 1
h = rmax - rmin + 1
stops = [(60, 105, 105), (42, 122, 121), (69, 157, 148), (204, 176, 112), (255, 220, 157)]


def rgb(v):
    if v is None:
        return (108, 114, 125, 255)
    if v == 0:
        return (48, 65, 75, 255)
    pos = max(0, min(1, v)) * 4
    i = min(3, int(pos))
    t = pos - i
    return (*[round(stops[i][j] * (1 - t) + stops[i + 1][j] * t) for j in range(3)], 255)


for k, d in layers.items():
    assert (
        d["count"] == 30380
        and d["model_version"] == health["selected_model_version"]
        and {(r, c) for r, c, v in d["cells"]} == cellset
    )
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    p = im.load()
    for r, c, v in d["cells"]:
        p[c - cmin, rmax - r] = rgb(v / 100 if k == "score" and v is not None else v)
    im.save(assets / f"layer-{k}.png", optimize=True)


def position(cell):
    r, c = map(int, cell[1:].split("_c"))
    return [(c - cmin + 0.5) / w * 100, (rmax - r + 0.5) / h * 100]


examples = []
for t in targets:
    examples.append(
        dict(
            id=t["cell_id"],
            name=f"Candidate {t['rank']:02d}",
            kind="candidate",
            score=t["score"],
            lat=t["latitude"],
            lon=t["longitude"],
            distance=t["nearest_known_deposit_km"],
            components=t["components"],
            reason=t["geological_reason"],
            pos=position(t["cell_id"]),
        )
    )
for d, name in [(cl, "Cloncurry review point"), (tc, "Tennant Creek review point")]:
    examples.append(
        dict(
            id=d["cell_id"],
            name=name,
            kind="review",
            score=d["score"],
            lat=d["latitude"],
            lon=d["longitude"],
            components=d["components"],
            criteria=d["criteria"],
            reason=d["zero_score_explanation"],
            coverage=d["complete_coverage"],
            pos=position(d["cell_id"]),
        )
    )
questions = []
for i in range(1, 11):
    p = f"{ev}/q{i:02d}.json"
    d = load(p)
    r = d["response"]
    q = d["request"]
    v = d["evaluation"]
    questions.append(
        dict(
            id=i,
            question=q["question"],
            answer=r["answer"],
            provider=r["provider"],
            status=r["status"],
            verdict=v["verdict"],
            grounding=r["grounding"],
            tools=r["tool_calls"],
            facts=r["facts"],
            source=p,
        )
    )
metrics = list(csv.DictReader(source(f"{report}/results/metrics.csv").open()))
data = {
    "examples": examples,
    "questions": questions,
    "metrics": metrics,
    "layerBounds": {"rows": [rmin, rmax], "columns": [cmin, cmax]},
    "meta": {
        "run": health["run_id"],
        "model": health["selected_model_version"],
        "cells": health["cells"],
    },
    "features": meta["feature_definitions"],
}
(assets / "data.js").write_text(
    "window.GEOMINE_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
)
# Provenance manifest is published beside the static data; no raw files, secrets or full repo copied.
(assets / "provenance.json").write_text(
    json.dumps(
        {
            "source_snapshot": "uploaded geomine-ghcr-for-website.zip",
            "recorded_run": health,
            "analyst_record": ev,
            "sources": records,
            "derivations": {
                "layer PNGs": "One pixel per recorded EPSG:3577 cell, fixed palette, north-up. Transparent outside recorded footprint; no interpolation.",
                "screenshots": "Resized if needed and encoded as WebP from exact recorded Chromium captures.",
                "data.js": "Selected recorded HTTP records and historical deterministic transcripts; original numeric values retained.",
                "metrics": "Exact historical CSV records; display rounding only.",
            },
        },
        indent=2,
    )
    + "\n"
)

nav = [
    ("index.html", "Overview"),
    ("solution.html", "Solution"),
    ("case-study.html", "Case study"),
    ("evidence.html", "Evidence"),
    ("analyst.html", "Analyst"),
    ("deployment.html", "Deployment"),
]


def a(path, label, cls=""):
    return f'<a class="{cls}" href="{path}">{label}</a>'


def section(k, title, desc=""):
    return f'<div class="section-head"><p class="eyebrow">{k}</p><h2>{title}</h2>{f"<p class=lead>{desc}</p>" if desc else ""}</div>'


def figure(name, alt, caption, cls=""):
    return f'<figure class="{cls}"><a href="assets/{name}.webp" target="_blank" rel="noopener" aria-label="Open full-size figure: {e(alt)}"><img src="assets/{name}.webp" alt="{e(alt)}" loading="lazy"></a><figcaption>{caption} <span class="zoom-hint">↗</span></figcaption></figure>'


def doc(path, label):
    return f'<a href="{repo_url}/blob/main/{path}" target="_blank" rel="noopener">{label} ↗</a>'


def action(path, label, secondary=False):
    return a(
        path,
        label + ' <span aria-hidden="true">↗</span>',
        "button " + ("secondary" if secondary else "primary"),
    )


def pagehero(k, title, desc, extra=""):
    return f'<section class="page-hero"><div class="wrap"><p class="eyebrow">{k}</p><h1>{title}</h1><p class="lead">{desc}</p>{extra}</div></section>'


def write(name, title, description, body):
    n = "".join(
        f'<a href="{path}"' + (' aria-current="page"' if name == path else "") + f">{label}</a>"
        for path, label in nav
    )
    text = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="{e(description)}"><meta name="theme-color" content="#10262b"><title>{e(title)} · GeoMine</title><link rel="icon" href="assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="assets/site.css"><script src="assets/data.js" defer></script><script src="assets/site.js" defer></script></head><body><a class="skip" href="#main">Skip to content</a><header class="topbar"><div class="wrap nav-wrap"><a class="brand" href="index.html" aria-label="GeoMine overview"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" width="30" height="30"><path d="M3 23 13 5l6 10 5-8 6 16M8 23l5-9 5 9m-15 4h27" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>GeoMine<span class="brand-sub">EXPLORATION INTELLIGENCE</span></span></a><button id="nav-toggle" class="nav-toggle" aria-label="Toggle navigation" aria-expanded="false" aria-controls="site-nav"><span></span><span></span><span></span></button><nav id="site-nav" aria-label="Primary">{n}<a class="repo-link" href="{repo_url}" target="_blank" rel="noopener">Repository ↗</a></nav></div></header><main id="main">{body}</main><footer><div class="wrap footer-grid"><div><a class="footer-brand" href="index.html">GeoMine<span>.</span></a><p>IOCG prospectivity · AI/ML engineering project<br>Reviewer showcase, not a commercial service.</p></div><div><h3>Explore</h3>{"".join(a(path, label) for path, label in nav)}</div><div><h3>Evidence & attribution</h3><p>Contains data from Geoscience Australia, licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Application basemap: Natural Earth, public domain.</p><a href="assets/provenance.json">Source provenance (JSON)</a><a href="{repo_url}" target="_blank" rel="noopener">Project repository ↗</a></div></div><div class="wrap footnote"><span>Reference evidence · 5 December 2026 · phase-b3-v1</span><span>Static, read-only website · No live API or LLM</span></div></footer></body></html>'''
    (site / name).write_text(text)


home = (
    """<section class="hero dark"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow light"><span class="status-dot"></span> RESEARCH & ENGINEERING SHOWCASE</p><h1>Know where to look next.<br><em>Understand why.</em></h1><p class="hero-lead">GeoMine turns public geological evidence into transparent exploration priorities for the Tennant Creek–Mount Isa IOCG region.</p><p class="hero-note">A reviewer-ready mineral exploration decision-support prototype. Not a discovery probability or an operational drilling recommendation.</p><div class="actions">"""
    + action("case-study.html", "Explore the regional case study")
    + action("evidence.html", "Review the science", True)
    + """</div></div><div class="hero-visual"><div class="map-frame"><div class="map-top"><span><span class="status-dot"></span> E2 PROSPECTIVITY</span><span>5 km grid · EPSG:3577</span></div><div class="hero-map"><img src="assets/layer-score.png" alt="Recorded E2 prospectivity cells on a north-up equal-area grid"><span class="north">N ↑</span><span class="map-pin hero-pin" style="left:"""
    + f"{examples[0]['pos'][0]:.3f}%;top:{examples[0]['pos'][1]:.3f}%"
    + """" aria-hidden="true"></span></div><div class="map-bottom"><span><i class="zero-swatch"></i> Zero <i class="ramp"></i> Higher response</span><span>Actual recorded layer</span></div></div><div class="hero-caption"><span>01 / REGIONAL ASSESSMENT</span><span>Source: recorded API · 05 Dec 2026</span></div></div></div></section><section class="stat-band"><div class="wrap stats"><div><strong>30,380</strong><span>Modelled 5 km cells</span></div><div><strong>8</strong><span>Geological criteria</span></div><div><strong>25</strong><span>Known positive cells</span></div><div><strong>4</strong><span>Interpretable components</span></div></div></section><section class="section wrap">"""
    + section(
        "01 / THE EXPLORATION CHALLENGE",
        "Prioritize investigation, not just pixels.",
        "Large regional datasets can reveal geological patterns, but a score alone cannot tell a geologist why a location warrants review.",
    )
    + """<div class="three"><article class="minimal-card"><span class="index">01</span><h3>Evidence is fragmented</h3><p>Different geological proxy rasters and known-deposit records have different roles, spatial support and provenance.</p></article><article class="minimal-card"><span class="index">02</span><h3>Labels are sparse</h3><p>Unlabelled ground is not confirmed barren ground. Regional transfer matters more than optimistic random splits.</p></article><article class="minimal-card"><span class="index">03</span><h3>Decisions need context</h3><p>Teams need the score, underlying geological response, limits and a traceable source before field assessment.</p></article></div></section><section class="section soft"><div class="wrap split"><div>"""
    + section(
        "02 / THE SOLUTION",
        "From geology to an explainable decision.",
        "A reproducible pipeline aligns evidence, ranks relative prospectivity, and exposes the same validated artifacts through the map and Analyst.",
    )
    + """<div class="steps"><div><span>01</span><div><b>Prepare evidence</b><p>Use the approved raster footprint and a common grid.</p></div></div><div><span>02</span><div><b>Assess geological response</b><p>Combine four mineral-system components using E2.</p></div></div><div><span>03</span><div><b>Inspect and prioritize</b><p>Review cells and apply post-score candidate filters.</p></div></div></div>"""
    + action("solution.html", "Understand the workflow")
    + """</div>"""
    + figure(
        "cell-evidence",
        "Actual GeoMine application Inspect panel showing Candidate 01 and four component scores",
        "Actual local Chromium capture · 5 Dec 2026 · Candidate 01",
    )
    + """</div></section><section class="section wrap">"""
    + section(
        "03 / REVIEW THE EVIDENCE",
        "A transparent engineering decision.",
        "The selected geological baseline is interpretable. Data-driven alternatives and their weaker regional transfer are documented, not hidden.",
    )
    + """<div class="split balanced"><div class="science-card"><span class="eyebrow">SPATIAL DEVELOPMENT VALIDATION</span><div class="mini-metrics"><div><strong>0.581</strong><span>West AUC</span></div><div><strong>0.761</strong><span>East AUC</span></div></div><p>Positive-versus-unlabelled discrimination; E2 was chosen after inspecting development outcomes. Independent confirmation remains outstanding.</p>"""
    + action("evidence.html", "See all results")
    + """</div><div class="science-card"><span class="eyebrow">GROUNDED ANALYST</span><h3>Ask why, not just where.</h3><p>Browse actual saved questions and API-grounded deterministic responses, including refusals when evidence is missing.</p><div class="inline-stat"><strong>9</strong> passed <strong>1</strong> blocked <strong>0</strong> accepted live LLM answers</div>"""
    + action("analyst.html", "Explore recorded answers")
    + """</div></div></section><section class="dark closing"><div class="wrap closing-grid"><div><p class="eyebrow light">04 / REPRODUCE THE WORK</p><h2>Built to be inspected.</h2><p>Review source, recorded evidence and the local container workflow independently of this static website.</p></div><div class="actions">"""
    + action("deployment.html", "Reproduce GeoMine")
    + action(repo_url, "Source repository", True)
    + """</div></div></section>"""
)
write(
    "index.html",
    "Mineral exploration intelligence",
    "A scientific reviewer showcase for GeoMine IOCG prospectivity.",
    home,
)

solution = (
    pagehero(
        "01 / SOLUTION WORKFLOW",
        "One evidence pipeline.<br>One interpretable decision.",
        "A regional IOCG screening workflow that connects geological source data, spatial evaluation, cell-level explanations and the local exploration interface.",
    )
    + """<section class="section wrap">"""
    + section(
        "THE WORKFLOW",
        "See how the evidence becomes a ranking.",
        "Switch between the actual recorded component grids and the combined result. Each image is derived from the same API capture, with no new modelling.",
    )
    + """<div class="layer-story"><div class="layer-panel dark"><div class="map-top"><span id="story-map-label">Prospectivity · E2</span><span>EPSG:3577 · north-up</span></div><div class="map-stage"><img id="story-map" src="assets/layer-score.png" alt="Recorded E2 prospectivity grid"></div><div class="map-bottom"><span><i class="zero-swatch"></i> Zero <i class="ramp"></i> Higher response</span><span id="story-scale">0–100</span></div></div><div><div class="tablist" id="story-tabs" aria-label="Select a geological layer">"""
    + "".join(
        f'<button type="button" data-story="{k}" aria-pressed="{str(k == "score").lower()}">{label}</button>'
        for k, label in [
            ("source", "Source"),
            ("energy", "Energy"),
            ("pathway", "Pathway"),
            ("deposition", "Deposition"),
            ("score", "E2 score"),
        ]
    )
    + """</div><div id="story-description" class="story-description" aria-live="polite"><p class="eyebrow">COMBINED RESPONSE</p><h3>Relative prospectivity</h3><p>Four component maxima are combined with a geometric mean. A genuine zero in any component makes the score zero.</p></div><div class="formula">100 × (S × E × P × D)<sup>¼</sup></div><p class="small">Each component is the maximum of two normalized inputs, divided by 1,000. Score range 0–100; not calibrated probability.</p></div></div></section><section class="section soft"><div class="wrap">"""
    + section("FROM PUBLIC INPUTS TO SERVING", "A reproducible workflow, not a black box.")
    + """<div class="process"><article><span>01</span><h3>Acquire</h3><p>GA TISA normalized criterion rasters and the Australian mineral deposits workbook.</p></article><article><span>02</span><h3>Align & audit</h3><p>5 km equal-area grid, approved raster coverage, label deduplication and leakage controls.</p></article><article><span>03</span><h3>Compare & select</h3><p>Buffered regional development evaluation; E2 retained, ML alternatives documented.</p></article><article><span>04</span><h3>Serve & explain</h3><p>Versioned artifacts → FastAPI → React / OpenLayers map and grounded Analyst.</p></article></div><div class="callout"><strong>Separation of evidence:</strong> GA component/final maps are comparison-only; known-deposit distances are applied after scoring. P2a/P2b were excluded for deposit-informed design.</div></div></section><section class="section wrap">"""
    + section(
        "THE ACTUAL APPLICATION",
        "A workspace for exploration review.",
        "Browse screenshots recorded in the source repository; these are not newly invented application screens.",
    )
    + """<div class="gallery" id="gallery"><div class="tablist" aria-label="Choose application screenshot"><button data-gallery="map" aria-pressed="true">Regional map</button><button data-gallery="target-selected" aria-pressed="false">Candidates</button><button data-gallery="cell-evidence" aria-pressed="false">Inspect</button><button data-gallery="analyst" aria-pressed="false">Analyst</button></div><figure><a id="gallery-link" href="assets/map.webp" target="_blank" rel="noopener"><img id="gallery-image" src="assets/map.webp" alt="Actual GeoMine regional map"></a><figcaption id="gallery-caption">Regional map · local Chromium, 5 Dec 2026 · recorded application capture.</figcaption></figure></div><div class="actions">"""
    + action("case-study.html", "Inspect the recorded regional evidence")
    + """</div></section>"""
)
write(
    "solution.html",
    "Solution workflow",
    "Actual geological evidence layers and the GeoMine exploration workflow.",
    solution,
)

case = (
    pagehero(
        "02 / REGIONAL CASE STUDY",
        "Tennant Creek–Mount Isa",
        "A read-only exploration of genuine recorded E2 cells and saved API responses. This is a static reviewer experience, not the local map application.",
    )
    + """<section class="section wrap"><div class="case-top"><div><p class="eyebrow">REFERENCE RUN · 05 DEC 2026</p><h2>Follow the evidence.</h2><p class="lead">Choose a layer or a recorded location to see the geological response that supports its score.</p></div><span class="pill">Recorded snapshot</span></div><div class="explorer"><div class="explorer-map dark"><div class="tablist map-tabs" aria-label="Select map layer">"""
    + "".join(
        f'<button type="button" data-case-layer="{k}" aria-pressed="{str(k == "score").lower()}">{label}</button>'
        for k, label in [
            ("score", "Score"),
            ("source", "Source"),
            ("energy", "Energy"),
            ("pathway", "Pathway"),
            ("deposition", "Deposition"),
        ]
    )
    + """</div><div class="map-stage case-stage"><div class="map-overlay" id="case-map-overlay"><img id="case-map" src="assets/layer-score.png" alt="Recorded prospectivity cells, north-up in EPSG:3577"><div id="markers"></div></div><span class="north">N ↑</span></div><div class="map-bottom"><span><i class="zero-swatch"></i> Zero <i class="ramp"></i> Higher</span><span id="case-scale">0–100</span></div><p class="map-foot">Projected cell grid, not a basemap. Outside footprint is transparent. <span class="legend-marker"></span> Candidate <span class="legend-marker review"></span> Review point. Marker centres use recorded cell IDs.</p></div><aside class="inspect" aria-label="Recorded cell evidence"><label for="cell-select">Select a recorded location</label><select id="cell-select">"""
    + "".join(
        f'<option value="{e(x["id"])}">{e(x["name"])} · {e(x["id"])}</option>' for x in examples
    )
    + """</select><div id="cell-detail" aria-live="polite"></div></aside></div><div class="callout"><strong>Interpretation:</strong> candidates are screening priorities, not proven deposits. The five recorded API targets use at least 10 km exclusion from coordinate-valid workbook deposits and 20 km spacing. The two review points score zero through deposition nonresponse. No drilling, assay, tenure or economic data are available.</div></section><section class="section soft"><div class="wrap split"><div>"""
    + section(
        "A CRITICAL DATA DECISION",
        "The footprint changed the result.",
        "The initial supplied polygon excluded all ten Ernest Henry-type candidate records. The recorded reviewer clarification approved the full input-raster coverage instead.",
    )
    + """<p>Historical development: 29 exact IOCG records in the brief bounding box; 27 covered records; 25 unique positive cells after deduplication. The display overlay has 28 IOCG records, not the same count as positive cells.</p><p class="small">Unlabelled cells are not confirmed mineral absences. GDA94 remains a provisional workbook datum assumption; the tested alternatives changed no candidate assignment at 5 km.</p>"""
    + doc("docs/phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md", "Read the scientific decision record")
    + """</div>"""
    + figure(
        "footprint",
        "Preserved figure of frozen geological footprint and IOCG deposit subtype locations",
        "Historical source figure · footprint/deposit subtype comparison",
    )
    + """</div></section><section class="section wrap"><div class="split balanced"><div>"""
    + section(
        "WHY ZERO MATTERS",
        "A zero response is not mineral absence.",
        "The Cloncurry and Tennant Creek acceptance points both have a zero deposition component. The geometric mean therefore returns zero, even when other components respond.",
    )
    + """<p>GeoMine exposes this limiting evidence rather than treating tied percentiles as moderate prospectivity.</p>"""
    + action("analyst.html", "Read the recorded Cloncurry answer")
    + """</div>"""
    + figure(
        "cloncurry",
        "Actual GeoMine screenshot for Cloncurry review point with score zero",
        "Actual local Chromium capture · Cloncurry review point",
    )
    + """</div></section>"""
)
write(
    "case-study.html",
    "Regional case study",
    "Interactive recorded grid layers and cell evidence for Tennant Creek–Mount Isa.",
    case,
)

# Render exact metrics, rounded solely for display.
labels = {
    "e0_baseline": "E0 baseline",
    "e2_baseline": "E2 selected",
    "e3_logistic": "E3 logistic",
    "e3_bagged": "E3 bagged",
    "ga_expert": "GA expert comparison",
}
rows = "".join(
    f'<tr class="{"selected-row" if m["model"] == "e2_baseline" else ""}"><td>{m["fold"].title()}</td><th scope="row">{labels[m["model"]]}</th><td>{float(m["auc"]):.3f}</td><td>{float(m["capture_5"]) * 100:.1f}%</td><td>{float(m["capture_10"]) * 100:.1f}%</td><td>{float(m["capture_20"]) * 100:.1f}%</td></tr>'
    for m in metrics
)
evidence = (
    pagehero(
        "03 / SCIENTIFIC EVIDENCE",
        "The evidence behind the decision.",
        "What was tested, why E2 was selected, where it fails, and what remains unverified. Results are historical development evaluation, not independent discovery validation.",
    )
    + """<section class="section wrap"><div class="split balanced"><div>"""
    + section(
        "MODEL SELECTION",
        "Interpretable over unstable transfer.",
        "E2 combines eight normalized proxies into four geological components. The expanded logistic alternatives showed weak regional transfer and were not selected for serving.",
    )
    + """<p>West capture at 10% of area improves from 9.8% (E0) to 25.1% (E2); east decreases from 61.0% to 60.0%. AUC compares positives to unlabelled cells, not true absences.</p><div class="callout"><strong>Critical limitation:</strong> E2 was chosen after inspecting development labels. Only 25 positive cells across 12 positive-bearing blocks support the historical assessment.</div></div><div class="science-card chart-card"><p class="eyebrow">AUC · SPATIAL DEVELOPMENT</p><h3>Regional comparison</h3><div class="bar-group"><b>West</b><div class="bar-row"><span>E0</span><i style="--value:49.9%"></i><strong>0.499</strong></div><div class="bar-row e2"><span>E2</span><i style="--value:58.1%"></i><strong>0.581</strong></div></div><div class="bar-group"><b>East</b><div class="bar-row"><span>E0</span><i style="--value:77.3%"></i><strong>0.773</strong></div><div class="bar-row e2"><span>E2</span><i style="--value:76.1%"></i><strong>0.761</strong></div></div><p class="small">Scale 0–1. Source: historical metrics.csv (4 Dec 2026).</p></div></div></section><section class="section soft"><div class="wrap">"""
    + section(
        "ALL COMPARED RANKINGS",
        "Buffered east/west evaluation.",
        "At least 50 km separation, common support: west 16,982 cells / 15 positives; east 13,398 cells / 10 positives.",
    )
    + """<div class="table-wrap" tabindex="0" aria-label="Scrollable validation metrics"><table><thead><tr><th>Fold</th><th>Ranking</th><th>AUC</th><th>Capture 5%</th><th>Capture 10%</th><th>Capture 20%</th></tr></thead><tbody>"""
    + rows
    + """</tbody></table></div><p class="small">GA expert is a comparison with its own construction history, not an independently trained competitor. Fractional capture accounts for tied scores.</p>"""
    + figure(
        "success-curves",
        "Historical west and east capture-versus-area curves for all compared rankings",
        "Preserved scientific result · success curves, model improvement report",
        "wide-figure",
    )
    + """</div></section><section class="section wrap">"""
    + section("LIMITATIONS & SCIENTIFIC CONTROLS", "What the result does not establish.")
    + """<div class="three"><article class="minimal-card"><span class="index">92.3%</span><h3>Zero-score cells</h3><p>28,040 of 30,380 cells have zero response. Ties reduce discrimination, and genuine zero is not NoData or proof of absence.</p></article><article class="minimal-card"><span class="index">25</span><h3>Sparse positives</h3><p>Known deposits are spatially clustered. Unknown cells are unlabelled; independent model-selection evidence is needed.</p></article><article class="minimal-card"><span class="index">0</span><h3>Calibrated probabilities</h3><p>The ranking is not a prediction of discovery, grade, tonnage, drill success or financial return. Coverage is not confidence.</p></article></div><div class="split balanced evidence-bottom">"""
    + figure(
        "original-score",
        "Preserved original E2 geological score raster and scale",
        "Original selected E2 baseline figure · historical scientific output",
    )
    + """<div><h3>Trace the method.</h3><p>Inspect the original report, model decision and feature definitions for exact methodology and evidence provenance.</p><div class="source-links">"""
    + doc(f"{report}/MODEL_IMPROVEMENT_REPORT.md", "Model improvement report")
    + doc(f"{report}/MODEL_SELECTION.md", "Model selection decision")
    + doc(f"{report}/results/metrics.csv", "Machine-readable metrics")
    + doc("docs/product/REPORT.md", "Scientific validation report")
    + """<a href="assets/provenance.json">Local asset provenance (JSON) ↗</a></div></div></div></section>"""
)
write(
    "evidence.html",
    "Scientific evidence",
    "Historical spatial validation, model selection and scientific limitations.",
    evidence,
)

analyst = (
    pagehero(
        "04 / GROUNDED ANALYST",
        "Ask a geological question.<br>Follow the evidence.",
        "Explore the ten saved acceptance scenarios. Answers and tool records come from the source repository’s deterministic evaluation—not from a live model.",
    )
    + """<section class="section wrap"><div class="analyst-layout"><aside class="question-panel"><p class="eyebrow">RECORDED QUESTIONS</p><h2>Choose a scenario</h2><p class="small">No prompt is sent to a server. Select a saved question to review the actual answer.</p><label for="question-select" class="mobile-q-label">Choose a question</label><select id="question-select" class="mobile-q-select">"""
    + "".join(
        f'<option value="{q["id"]}">{q["id"]:02d} · {e(q["question"])}</option>' for q in questions
    )
    + """</select><div id="question-list" class="question-list">"""
    + "".join(
        f'<button type="button" data-question="{q["id"]}" aria-pressed="{str(q["id"] == 1).lower()}"><span class="qnum">{q["id"]:02d}</span><span>{e(q["question"])}</span></button>'
        for q in questions
    )
    + """</div></aside><div class="answer-panel"><div class="answer-top"><div><span class="status-dot"></span> RECORDED RESPONSE</div><span class="pill">Deterministic · no LLM</span></div><div id="answer-detail" aria-live="polite"></div></div></div><div class="callout"><strong>Evaluation boundary:</strong> 9 passed, 0 failed, 1 blocked; all ten responses passed grounding. The thin-coverage case is blocked because no qualifying positive-score thin cell exists. No accepted live provider answers were established.</div></section><section class="section soft"><div class="wrap split"><div>"""
    + section(
        "THE LOCAL EXPERIENCE",
        "An Analyst connected to the same evidence.",
        "The actual application uses validated API evidence and an optional provider behind a fact-selection and numeric-grounding boundary.",
    )
    + """<p>When evidence is unsupported or the model is unavailable or rejected, the system returns a clearly identified deterministic response or refusal. It does not invent drillholes, copper prices, orebody probabilities or tonnage.</p>"""
    + doc(
        "docs/phases/p3/p3-analyst/PHASE4_TEST_REPORT.md", "Read the historical evaluation report"
    )
    + """</div>"""
    + figure(
        "analyst",
        "Actual local GeoMine Analyst panel and recorded evidence response",
        "Actual local Chromium capture · Analyst · 5 Dec 2026",
    )
    + """</div></section>"""
)
write(
    "analyst.html",
    "Grounded Analyst",
    "Actual saved deterministic analyst scenarios and tool evidence.",
    analyst,
)

deploy = (
    pagehero(
        "05 / REPRODUCIBILITY",
        "Review in the browser.<br>Run locally when needed.",
        "This showcase needs no account, API key, model download or Docker. The working GeoMine application is separate and uses versioned scientific artifacts.",
    )
    + """<section class="section wrap"><div class="two-paths"><article class="science-card"><p class="eyebrow">PATH A / REVIEW</p><h2>This website</h2><p>Static GitHub Pages experience. Browse genuine recorded geological layers, case studies, evidence, application screenshots and saved Analyst answers.</p><div class="tags"><span>Browser only</span><span>No live API</span><span>No keys</span></div>"""
    + action("case-study.html", "Open case study")
    + """</article><article class="science-card"><p class="eyebrow">PATH B / REPRODUCE</p><h2>Local GeoMine</h2><p>The original application uses Python, FastAPI, React/OpenLayers, the validated runtime bundle and an optional LLM provider.</p><div class="tags"><span>Local data</span><span>Docker Compose</span><span>Versioned bundle</span></div>"""
    + action(repo_url, "Open repository")
    + """</article></div></section><section class="section soft"><div class="wrap split balanced"><div>"""
    + section(
        "LOCAL APPLICATION",
        "Rebuild the evidence before running the image.",
        "The container does not contain the raw data or processed runtime artifacts. Follow the repository’s data and operations guides.",
    )
    + """<div class="steps"><div><span>01</span><div><b>Prepare the checkout</b><p>Git, Python 3.10+ for the launcher, Docker with Compose v2.</p></div></div><div><span>02</span><div><b>Build the scientific bundle</b><p>Download the official GA sources and run the pipeline.</p></div></div><div><span>03</span><div><b>Start the app</b><p>Use the local build or the published image once its tag is confirmed.</p></div></div></div>"""
    + doc("deploy/README.md", "Deployment and provider documentation")
    + '''</div><div class="terminal"><div class="terminal-top"><span>LOCAL CHECKOUT</span><button class="copy" data-copy="local-command">Copy</button></div><pre id="local-command">git clone https://github.com/Rudra-G-23/geomine-iocg-prospectivity.git
cd geomine-iocg-prospectivity
python geomine.py pipeline --download
docker compose up --build -d</pre><p>Open <a href="http://localhost:8000">localhost:8000</a> after health checks pass.</p><div class="terminal-top"><span>REGISTRY OPTION · USER-REPORTED 0.0.1</span><button class="copy" data-copy="registry-command">Copy</button></div><pre id="registry-command">docker pull ghcr.io/rudra-g-23/geomine-iocg-prospectivity:0.0.1
GEOMINE_IMAGE=ghcr.io/rudra-g-23/geomine-iocg-prospectivity:0.0.1 docker compose -f compose.yaml -f compose.registry.yaml up -d --no-build</pre><p>WSL/Linux shell. Build local artifacts first. Confirm the tag and availability on the <a href="'''
    + repo_url
    + """/pkgs/container/geomine-iocg-prospectivity">registry page</a>; image execution is not tested by this showcase.</p></div></div></section><section class="section wrap">"""
    + section(
        "REFERENCE VERIFICATION",
        "Recorded engineering checks.",
        "The December 5 local sync report records successful pipeline, tests and browser checks; these are original application results, distinct from this website’s QA.",
    )
    + """<div class="stats verification-stats"><div><strong>117</strong><span>Python tests + 7 subtests</span></div><div><strong>175</strong><span>Frontend tests</span></div><div><strong>13</strong><span>HTTP checks</span></div><div><strong>169.163s</strong><span>Recorded pipeline runtime</span></div></div><p class="small">Historical local execution; timing excludes initial download/setup. Docker Compose was blocked in that recorded environment because WSL integration was disabled. Live provider acceptance remains unverified.</p><div class="source-links">"""
    + doc("docs/engineering/VERIFICATION.md", "Verification report")
    + doc(f"{run}/SYNC_REPORT.md", "Local synchronization report")
    + doc("docs/engineering/ARCHITECTURE.md", "Architecture")
    + doc("docs/product/PROJECT_STORY.md", "Project story")
    + """<a href="assets/provenance.json">Exact source hashes and recorded run identity ↗</a></div></section>"""
)
write(
    "deployment.html",
    "Deployment and reproducibility",
    "Separate static reviewer showcase and local GeoMine application setup.",
    deploy,
)
(site / ".nojekyll").write_text("")
print(
    "Built",
    len(nav),
    "pages;",
    len(records),
    "hashed source files;",
    len(examples),
    "recorded locations;",
    len(questions),
    "transcripts",
)
