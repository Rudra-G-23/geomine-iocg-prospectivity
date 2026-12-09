#!/usr/bin/env python3
"""Check publishable content and relative local links (stdlib only)."""

import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

site = Path(__file__).resolve().parents[1] / "site"
pages = {
    "index.html",
    "solution.html",
    "case-study.html",
    "evidence.html",
    "analyst.html",
    "deployment.html",
}
assert {p.name for p in site.glob("*.html")} == pages


class Scan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.h1 = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.h1 += tag == "h1"
        if tag in ("a", "link", "script", "img"):
            for k in ("href", "src"):
                if k in a:
                    self.links.append(a[k])


links = 0
for name in sorted(pages):
    s = Scan()
    s.feed((site / name).read_text())
    assert s.h1 == 1, (name, s.h1)
    for url in s.links:
        u = urlparse(url)
        if u.scheme or u.netloc or not u.path:
            continue
        assert not u.path.startswith("/"), (name, url, "must remain project-prefix safe")
        p = (site / unquote(u.path)).resolve()
        assert p.is_relative_to(site.resolve()) and p.is_file(), (name, url)
        links += 1
manifest = json.loads((site / "assets/provenance.json").read_text())
assert manifest["recorded_run"]["cells"] == 30380
assert (site / ".nojekyll").is_file()
assert all(not p.is_symlink() for p in site.rglob("*"))
for p in site.rglob("*"):
    if p.is_file():
        assert p.suffix in {".html", ".css", ".js", ".png", ".webp", ".svg", ".json", ""}, p
print(
    f"PASS: {len(pages)} pages, {links} relative local references, {len(manifest['sources'])} source hash records, {sum(p.stat().st_size for p in site.rglob('*') if p.is_file()):,} publishable bytes"
)
