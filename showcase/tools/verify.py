#!/usr/bin/env python3
"""Chromium verification of the standalone site under a GitHub project Pages prefix.
Requires playwright (pip install playwright) and Chromium; CHROMIUM_PATH optional.
"""

import argparse
import base64
import functools
import http.server
import json
import mimetypes
import os
import shutil
import tempfile
import threading
import urllib.request
from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
site = root / "site"
review = root / "review"
shots = review / "screenshots"
shots.mkdir(parents=True, exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument(
    "--inline",
    action="store_true",
    help="Render local content in Chromium without browser navigation; separately verify HTTP paths",
)
args = parser.parse_args()
PAGES = ["index", "solution", "case-study", "evidence", "analyst", "deployment"]
base_name = "geomine-iocg-prospectivity"
report = {
    "pages": [],
    "interactions": [],
    "errors": [],
    "browser": None,
    "prefix": f"/{base_name}/",
    "mode": "Chromium inline local-content rendering + separate HTTP path checks"
    if args.inline
    else "Chromium HTTP navigation",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with tempfile.TemporaryDirectory() as temp:
    stage = Path(temp)
    (stage / base_name).symlink_to(site, target_is_directory=True)
    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=temp)
    )
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}/{base_name}/"
    # Independent transport check for every publishable path and the default index.
    paths = [""] + [f.relative_to(site).as_posix() for f in site.rglob("*") if f.is_file()]
    for path in paths:
        with urllib.request.urlopen(base + path, timeout=10) as response:
            expected = (site / path if path else site / "index.html").read_bytes()
            assert response.status == 200 and response.read() == expected, path
    report["http_paths_verified"] = len(paths)
    with sync_playwright() as p:
        exe = (
            os.getenv("CHROMIUM_PATH") or shutil.which("chromium") or shutil.which("google-chrome")
        )
        browser = p.chromium.launch(
            executable_path=exe or None, headless=True, args=["--no-sandbox"]
        )
        report["browser"] = browser.version
        # Inline mode is for restricted environments: browser navigation is not attempted.
        # Only the test fixture rewrites local asset URLs to embedded bytes; shipped site is unchanged.
        asset_uris = {}
        for f in (site / "assets").iterdir():
            if f.suffix in (".png", ".webp", ".svg"):
                asset_uris["assets/" + f.name] = (
                    "data:"
                    + mimetypes.guess_type(f.name)[0]
                    + ";base64,"
                    + base64.b64encode(f.read_bytes()).decode()
                )

        def inline_html(name):
            soup = BeautifulSoup((site / (name + ".html")).read_text(), "html.parser")
            for node in soup.select("link[rel=stylesheet]"):
                tag = soup.new_tag("style")
                tag.string = (site / node["href"]).read_text()
                node.replace_with(tag)
            for node in soup.select("link[rel=icon]"):
                node.decompose()
            for node in soup.select("img[src]"):
                node["src"] = asset_uris[node["src"]]
            scripts = []
            for node in soup.select("script[src]"):
                src = (site / node["src"]).read_text()
                node.decompose()
                scripts.append(src)
            for i, src in enumerate(scripts):
                if i == 1:
                    src = (
                        "const QA_ASSETS="
                        + json.dumps(asset_uris)
                        + ";\n"
                        + src.replace(
                            "img.src=`assets/layer-${k}.png`",
                            "img.src=QA_ASSETS[`assets/layer-${k}.png`]",
                        ).replace(
                            "$('#gallery-image').src=`assets/${k}.webp`",
                            "$('#gallery-image').src=QA_ASSETS[`assets/${k}.webp`]",
                        )
                    )
                tag = soup.new_tag("script")
                tag.string = src
                soup.body.append(tag)
            return str(soup)

        def asset_expected(path):
            return asset_uris[path] if args.inline else path

        def get_page(ctx, name, old=None):
            if old:
                old.close()
            page = ctx.new_page()
            page.on("pageerror", lambda ex: report["errors"].append(f"pageerror: {ex}"))
            page.on(
                "console",
                lambda m: (
                    report["errors"].append(f"console: {m.text}") if m.type == "error" else None
                ),
            )
            page.on(
                "requestfailed",
                lambda r: report["errors"].append(f"failed request {r.url}: {r.failure}"),
            )
            page.on(
                "response",
                lambda r: (
                    report["errors"].append(f"HTTP {r.status} {r.url}")
                    if r.status >= 400 and r.url.startswith(base)
                    else None
                ),
            )
            if args.inline:
                with urllib.request.urlopen(base + name + ".html", timeout=10) as r:
                    status = r.status
                    assert r.read() == (site / (name + ".html")).read_bytes()
                page.set_content(inline_html(name), wait_until="load")
            else:
                status = page.goto(base + name + ".html", wait_until="networkidle").status
            return page, status

        for label, width, height in [
            ("desktop", 1440, 1000),
            ("mobile", 390, 844),
            ("tablet", 768, 1024),
            ("small-mobile", 320, 740),
        ]:
            ctx = browser.new_context(
                viewport={"width": width, "height": height},
                device_scale_factor=1,
                reduced_motion="reduce",
                is_mobile=(label in ("mobile", "small-mobile")),
                has_touch=(label in ("mobile", "small-mobile")),
            )
            page = None
            for name in PAGES:
                page, status = get_page(ctx, name, page)
                assert status == 200, (label, name, status)
                page.locator("h1").wait_for()
                page.evaluate(
                    "Promise.all(Array.from(document.images).map(i=>{i.loading='eager';return i.decode().catch(()=>null)}))"
                )
                page.wait_for_timeout(100)
                results = page.evaluate(
                    """()=>({width:document.documentElement.scrollWidth,viewport:window.innerWidth,images:[...document.images].map(i=>({src:i.getAttribute('src'),ok:i.complete&&i.naturalWidth>0})),links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(h=>h&&!h.startsWith('http')&&!h.startsWith('#')),headings:document.querySelectorAll('h1').length,active:document.querySelectorAll('nav a[aria-current="page"]').length})"""
                )
                assert results["width"] <= width + 1, (label, name, results["width"], width)
                assert all(i["ok"] for i in results["images"]), (label, name, results)
                assert results["headings"] == 1 and results["active"] == 1
                for link in results["links"]:
                    assert (site / link).is_file(), (name, link)
                if label in ("desktop", "mobile"):
                    page.screenshot(
                        path=str(shots / f"{label}-{name}.png"),
                        full_page=True,
                        animations="disabled",
                    )
                report["pages"].append(
                    {
                        "page": name,
                        "viewport": label,
                        "width": width,
                        "height": height,
                        "http": status,
                        "overflow": False,
                        "images": len(results["images"]),
                        "internal_links": len(results["links"]),
                    }
                )
            # Interaction checks at both major viewports; other viewports cover layouts.
            if label in ("desktop", "mobile"):
                page, _ = get_page(ctx, "solution", page)
                for k in ["source", "energy", "pathway", "deposition", "score"]:
                    page.locator(f'[data-story="{k}"]').click()
                    assert page.locator("#story-map").get_attribute("src") == asset_expected(
                        f"assets/layer-{k}.png"
                    )
                    assert (
                        page.locator(f'[data-story="{k}"]').get_attribute("aria-pressed") == "true"
                    )
                for k in ["target-selected", "cell-evidence", "analyst", "map"]:
                    page.locator(f'[data-gallery="{k}"]').click()
                    assert page.locator("#gallery-image").get_attribute("src") == asset_expected(
                        f"assets/{k}.webp"
                    )
                page.locator('[data-story="deposition"]').click()
                page.locator("#story-map").scroll_into_view_if_needed()
                page.screenshot(
                    path=str(shots / f"{label}-solution-layer.png"), animations="disabled"
                )
                report["interactions"].append(
                    f"{label}: five solution layers and four real screenshot tabs"
                )
                page, _ = get_page(ctx, "case-study", page)
                assert page.locator("#cell-detail").inner_text().find("84.97") >= 0
                for k in ["source", "energy", "pathway", "deposition", "score"]:
                    page.locator(f'[data-case-layer="{k}"]').click()
                    assert page.locator("#case-map").get_attribute("src") == asset_expected(
                        f"assets/layer-{k}.png"
                    )
                for x in page.evaluate("GEOMINE_DATA.examples"):
                    page.locator("#cell-select").select_option(x["id"])
                    assert x["id"] in page.locator("#cell-detail").inner_text()
                    assert f"{x['score']:.2f}" in page.locator("#cell-detail").inner_text()
                page.locator("#cell-select").select_option("r-451_c175")
                page.locator("#cell-detail summary").click()
                assert "trap_t1b1" in page.locator("#cell-detail").inner_text()
                page.locator("#cell-detail").scroll_into_view_if_needed()
                page.screenshot(
                    path=str(shots / f"{label}-case-zero-cell.png"),
                    full_page=True,
                    animations="disabled",
                )
                page.locator('[data-cell="r-332_c101"]').evaluate(
                    "el=>el.scrollIntoView({block:'center'})"
                )
                page.wait_for_timeout(150)
                page.locator('[data-cell="r-332_c101"]').click(force=True)
                assert page.locator("#cell-select").input_value() == "r-332_c101"
                report["interactions"].append(
                    f"{label}: five map layers, all seven recorded cells, marker and input criteria disclosure"
                )
                page, _ = get_page(ctx, "analyst", page)
                for q in page.evaluate("GEOMINE_DATA.questions"):
                    if page.locator("#question-select").is_visible():
                        page.locator("#question-select").select_option(str(q["id"]))
                    else:
                        page.locator(f'[data-question="{q["id"]}"]').click()
                    assert q["answer"] in page.locator(".answer-text").inner_text()
                    assert q["verdict"] in page.locator("#answer-detail").inner_text()
                if page.locator("#question-select").is_visible():
                    page.locator("#question-select").select_option("8")
                else:
                    page.locator('[data-question="8"]').click()
                assert "BLOCKED" in page.locator("#answer-detail").inner_text()
                page.locator("#answer-detail details").first.locator("summary").click()
                page.locator("#answer-detail").scroll_into_view_if_needed()
                page.screenshot(
                    path=str(shots / f"{label}-analyst-blocked.png"),
                    full_page=True,
                    animations="disabled",
                )
                report["interactions"].append(
                    f"{label}: ten exact transcripts, verdicts and fact disclosure"
                )
                page, _ = get_page(ctx, "deployment", page)
                if not args.inline:
                    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
                    page.locator('[data-copy="local-command"]').click()
                    page.wait_for_timeout(250)
                    assert page.locator('[data-copy="local-command"]').inner_text() == "Copied"
                    assert "python geomine.py pipeline --download" in page.evaluate(
                        "navigator.clipboard.readText()"
                    )
                    report["interactions"].append(f"{label}: command clipboard copy")
                else:
                    assert (
                        "python geomine.py pipeline --download"
                        in page.locator("#local-command").inner_text()
                    )
                    page.locator('[data-copy="local-command"]').click()
                    page.wait_for_timeout(250)
                    assert page.locator('[data-copy="local-command"]').inner_text() in [
                        "Copied",
                        "Select text to copy",
                    ]
                    report["interactions"].append(
                        f"{label}: command copy control feedback (clipboard contents not independently verified)"
                    )
                if label == "mobile":
                    page.locator("#nav-toggle").click()
                    assert page.locator("#site-nav").is_visible()
                    if not args.inline:
                        page.locator('#site-nav a[href="index.html"]').click()
                        assert page.url.endswith("index.html")
                        page.locator("#nav-toggle").click()
                    else:
                        assert (
                            page.locator('#site-nav a[href="index.html"]').get_attribute("href")
                            == "index.html"
                        )
                    page.screenshot(
                        path=str(shots / "mobile-navigation.png"), animations="disabled"
                    )
                    page.keyboard.press("Escape")
                    assert not page.locator("#site-nav").is_visible()
                    report["interactions"].append(
                        "mobile: navigation open, correct relative route, Escape close"
                        if args.inline
                        else "mobile: navigation open, route change, Escape close"
                    )
            ctx.close()
        browser.close()
    server.shutdown()
report["status"] = "PASS" if not report["errors"] else "FAIL"
(review / "browser-results.json").write_text(json.dumps(report, indent=2) + "\n")
print(
    json.dumps(
        {
            "status": report["status"],
            "page_checks": len(report["pages"]),
            "interaction_checks": len(report["interactions"]),
            "screenshots": len(list(shots.glob("*.png"))),
            "errors": report["errors"],
            "browser": report["browser"],
        },
        indent=2,
    )
)
assert report["status"] == "PASS"
