#!/usr/bin/env python3
"""Optional browser acceptance test against a RUNNING, real GeoMine deployment.
Install Playwright in a separate QA environment and its Chromium browser.
No fixture substitutions. Does not rebuild, write or download geological data.
"""

from __future__ import annotations

import argparse
import math
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify(url: str, destination: Path, stage: str, executable: str | None) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as browser_tools:
        browser = browser_tools.chromium.launch(executable_path=executable)
        # The application CSP intentionally blocks eval. Playwright's
        # wait_for_function uses eval in the page, so bypass CSP for this QA
        # browser only; the deployed application keeps its CSP unchanged.
        page = browser.new_page(
            bypass_csp=True,
            viewport={"width": 1440, "height": 900},
            reduced_motion="reduce",
        )
        page.set_default_timeout(30_000)
        errors: list[str] = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url, wait_until="domcontentloaded")
        maps = page.locator('.gm-map[data-renderer="OpenLayers Canvas 2D"]')
        primary = maps.first
        page.wait_for_function(
            'document.querySelector(".gm-map")?.dataset.ready === "true"', timeout=120_000
        )
        assert primary.get_attribute("data-rendered-feature-count") not in (None, "0")

        def screenshot(name: str) -> None:
            page.screenshot(path=str(destination / f"{name}.png"), animations="disabled")

        def button(name: str):
            return page.get_by_role("button", name=name, exact=True)

        def nav(name: str) -> None:
            page.get_by_role("navigation", name="Main navigation").get_by_role(
                "button", name=name, exact=True
            ).click()

        def layer(name: str, label: str, index: int = 0) -> None:
            page.get_by_label(label, exact=True).select_option(name)
            page.wait_for_function(
                '([i,layer])=>document.querySelectorAll(".gm-map")[i]?.dataset.displayLayer===layer',
                arg=[index, name],
            )

        def selected() -> str:
            return primary.get_attribute("data-selected-id") or ""

        def camera(map_locator) -> tuple[tuple[float, ...], float]:
            center = map_locator.get_attribute("data-view-projected-center") or ""
            resolution = map_locator.get_attribute("data-view-resolution") or "nan"
            return tuple(float(value) for value in center.split(",")), float(resolution)

        def linked() -> bool:
            left, right = camera(maps.nth(0)), camera(maps.nth(1))
            return all(
                math.isclose(a, b, rel_tol=1e-8, abs_tol=0.01) for a, b in zip(left[0], right[0])
            ) and math.isclose(left[1], right[1], rel_tol=1e-8)

        def set_range(name: str, value: float) -> None:
            slider = page.get_by_role("slider", name=name, exact=True)
            slider.evaluate(
                """(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,String(v));el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));}""",
                value,
            )

        def wait_range(value: str) -> None:
            page.wait_for_function(
                'v=>document.querySelector(".gm-map")?.dataset.range===v', arg=value
            )

        screenshot("01-explore")
        page.get_by_role("tab", name="Candidates").click()
        first = page.locator(".target-list .target-row").first
        first.wait_for()
        first.click()
        page.wait_for_function('!!document.querySelector(".gm-map")?.dataset.selectedId')
        cell_id = selected()
        screenshot("02-candidates")
        page.get_by_role("tab", name="Inspect").click()
        page.locator(f'[data-inspected-cell="{cell_id}"]').wait_for()
        screenshot("03-inspect")
        button("Explain this cell").click()
        page.get_by_text("Verified cell evidence", exact=True).wait_for()
        screenshot("04-analyst")
        page.get_by_role("tab", name="Inspect").click()
        button("Open settings").click()
        screenshot("05-settings-providers")
        button("Model & data").click()
        screenshot("06-settings-data")
        button("About & help").click()
        screenshot("07-settings-about")
        page.keyboard.press("Escape")
        button("Find a location").click()
        screenshot("08-search")
        page.keyboard.press("Escape")
        nav("Compare")
        maps.nth(1).wait_for()
        page.wait_for_function(
            'document.querySelectorAll(".gm-map")[1]?.dataset.ready==="true"', timeout=120_000
        )
        layer("source", "Left layer")
        layer("deposition", "Right layer", 1)
        page.wait_for_function(
            'Array.from(document.querySelectorAll(".gm-map")).every(m=>m.dataset.viewResolution && m.dataset.viewProjectedCenter)'
        )
        assert linked(), "Linked maps disagree before interaction"
        assert maps.nth(1).get_attribute("data-selected-id") == cell_id
        screenshot("09-compare")
        previous = camera(primary)[1]
        maps.nth(1).get_by_role("button", name="Zoom in", exact=True).click()
        page.wait_for_function(
            'r=>Number(document.querySelector(".gm-map")?.dataset.viewResolution)!==r', arg=previous
        )
        page.wait_for_function(
            '()=>{let a=document.querySelectorAll(".gm-map");return a[0]?.dataset.viewResolution===a[1]?.dataset.viewResolution&&a[0]?.dataset.viewProjectedCenter===a[1]?.dataset.viewProjectedCenter;}'
        )
        assert linked(), "Linked maps disagree after right zoom"
        # Drag in the actual left canvas, avoiding zoom controls and overlays.
        bounds = primary.bounding_box()
        assert bounds is not None
        x, y = bounds["x"] + bounds["width"] * 0.5, bounds["y"] + bounds["height"] * 0.4
        old_center = camera(primary)[0]
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 65, y + 25, steps=8)
        page.mouse.up()
        page.wait_for_function(
            'old=>document.querySelector(".gm-map")?.dataset.viewProjectedCenter!==old',
            arg=",".join(str(v) for v in old_center),
        )
        # Kinetic panning continues after pointer release. Each linked map
        # publishes its camera on its own render cycle, so compare once both
        # maps report that movement has settled and their cameras agree.
        page.wait_for_function(
            '()=>{let a=document.querySelectorAll(".gm-map");return a.length>1&&Array.from(a).every(m=>m.dataset.moving==="false")&&a[0].dataset.viewProjectedCenter===a[1].dataset.viewProjectedCenter&&a[0].dataset.viewResolution===a[1].dataset.viewResolution;}'
        )
        assert linked(), "Linked maps disagree after pan"
        button("Map options").click()
        set_range("Minimum visible value", 0.3)
        set_range("Maximum visible value", 0.8)
        wait_range("0.3,0.8")
        assert maps.nth(1).get_attribute("data-range") == "0.3,0.8"
        screenshot("10-range-settings")
        page.keyboard.press("Escape")
        screenshot("11-filtered-comparison")
        nav("Explore")
        layer("lowest", "Map layer")
        page.locator(".analysis-lowest-legend").wait_for()
        counts = [
            int(value.replace(",", ""))
            for value in page.locator(".lowest-keys strong").all_inner_texts()
        ]
        assert len(counts) == 6 and sum(counts) == int(
            primary.get_attribute("data-cell-count") or "0"
        )
        screenshot("12-lowest-component")
        button("Map options").click()
        assert page.get_by_role("slider", name="Minimum visible value").is_disabled()
        page.keyboard.press("Escape")
        layer("score", "Map layer")
        wait_range("0.3,0.8")
        if stage == "p34":
            nav("Explain")
            screenshot("13-guide-start")
            button("Start explanation").click()
            for index, name in enumerate(("source", "energy", "pathway", "deposition", "score")):
                page.wait_for_function(
                    'v=>document.querySelector(".gm-map")?.dataset.displayLayer===v', arg=name
                )
                page.locator('.guide-map-status[role="status"]').get_by_text(
                    "Map:", exact=False
                ).wait_for()
                assert selected() == cell_id
                screenshot(f"{14 + index:02d}-guide-{name}")
                if index < 4:
                    button("Next").click()
            assert button("Play").is_disabled()
            button("Return to previous map").click()
            wait_range("0.3,0.8")
            page.get_by_role("tab", name="Candidates").click()
            candidate_rows = page.locator(".target-list .target-row")
            assert candidate_rows.count() >= 2, "At least two real candidates are required"
            count = min(4, candidate_rows.count())
            for index in range(count):
                candidate_rows.nth(index).click()
                button("Pin to compare").click()
            screenshot("19-pins")
            button(f"Review {count} candidates").click()
            page.get_by_role("dialog", name=f"Compare {count} candidates").wait_for()
            page.wait_for_function(
                '()=>!document.querySelector(".candidate-comparison-table")?.textContent.includes("Checking…")'
            )
            assert page.locator(".candidate-comparison-table thead th").count() == count + 1
            assert not page.locator(".candidate-detail-error").is_visible(), (
                "Canonical details mismatch or unavailable"
            )
            screenshot("20-candidate-comparison")
            page.get_by_text("Detailed proxy inputs and availability", exact=True).click()
            screenshot("21-candidate-inputs")
            button("Show pinned on map").click()
            page.wait_for_function(
                'n=>(document.querySelector(".gm-map")?.dataset.highlightedTargets||"").split(",").length===n',
                arg=count,
            )
            screenshot("22-pinned-map")
        # Resize down through laptop size without reloading; verify no overflow.
        page.set_viewport_size({"width": 1024, "height": 768})
        nav("Explore")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        screenshot("23-laptop-explore")
        nav("Compare")
        maps.nth(1).wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        screenshot("24-laptop-compare")
        page.set_viewport_size({"width": 390, "height": 844})
        nav("Explore")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        screenshot("25-mobile-explore")
        nav("Compare")
        maps.nth(1).wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        screenshot("26-mobile-compare")
        if stage == "p34":
            nav("Explain")
            screenshot("27-mobile-explain")
        assert not errors, f"Uncaught page errors: {errors}"
        browser.close()
    print(f"Real-map acceptance PASS: screenshots in {destination}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8000/")
    parser.add_argument("--stage", choices=("p12", "p34"), required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--chromium", default=None, help="Optional path to installed Chromium")
    args = parser.parse_args()
    verify(args.url, args.out, args.stage, args.chromium)
