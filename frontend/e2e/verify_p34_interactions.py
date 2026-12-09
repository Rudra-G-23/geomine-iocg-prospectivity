#!/usr/bin/env python3
"""Optional real-app P34 checks not covered by verify_map_workflows.py.

Requires a running GeoMine app with the real serving bundle and Playwright.
No model data, API responses, or production settings are modified. The only
synthetic event is one aborted canonical-detail request used to exercise retry.
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

CELL_ID = re.compile(r"r-\d+_c\d+")


def nav(page, name: str) -> None:
    page.get_by_role("navigation", name="Main navigation").get_by_role(
        "button", name=name, exact=True
    ).click()


def button(page, name: str):
    return page.get_by_role("button", name=name, exact=True)


def wait_ready(page) -> None:
    page.wait_for_function(
        'document.querySelector(".gm-map")?.dataset.ready === "true"', timeout=120_000
    )


def set_range(page, name: str, value: float) -> None:
    page.get_by_role("slider", name=name, exact=True).evaluate(
        """(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,String(v));el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));}""",
        value,
    )


def map_value(page, attribute: str) -> str | None:
    return page.locator(".gm-map").first.get_attribute(attribute)


def external_requests(requests: list[str], origin: str) -> list[str]:
    return sorted(
        {
            value
            for value in requests
            if value.startswith(("http://", "https://")) and not value.startswith(origin)
        }
    )


def verify_guide(browser, url: str, destination: Path) -> None:
    requests: list[str] = []
    page = browser.new_page(
        bypass_csp=True,
        viewport={"width": 1440, "height": 900},
        reduced_motion="no-preference",
    )
    page.on("request", lambda request: requests.append(request.url))
    page.goto(url, wait_until="domcontentloaded")
    wait_ready(page)

    page.get_by_role("tab", name="Candidates").click()
    rows = page.locator(".target-list .target-row")
    rows.first.wait_for()
    first_row = rows.first.inner_text()
    second_row = rows.nth(1).inner_text()
    first_match = CELL_ID.search(first_row)
    second_match = CELL_ID.search(second_row)
    assert first_match and second_match, "Could not read real candidate cell IDs"
    first_id, other_id = first_match.group(0), second_match.group(0)
    assert first_id != other_id

    rows.first.click()
    assert map_value(page, "data-selected-id") == first_id
    nav(page, "Explore")
    button(page, "Map options").click()
    set_range(page, "Minimum visible value", 0.3)
    set_range(page, "Maximum visible value", 0.8)
    page.wait_for_function('document.querySelector(".gm-map")?.dataset.range==="0.3,0.8"')
    page.keyboard.press("Escape")
    assert map_value(page, "data-range") == "0.3,0.8"

    nav(page, "Explain")
    button(page, "Start explanation").click()
    page.get_by_text("Step 1 of 5", exact=True).wait_for()
    assert map_value(page, "data-range") == "0,1"
    button(page, "Play").click()
    page.get_by_text("Step 2 of 5", exact=True).wait_for(timeout=15_000)

    button(page, "Find a location").click()
    search = page.get_by_role("combobox")
    search.fill(other_id)
    page.get_by_role("option").first.wait_for()
    page.get_by_role("option").first.click()
    page.get_by_text("Start explanation", exact=True).wait_for()
    page.wait_for_function(
        'id=>document.querySelector(".gm-map")?.dataset.selectedId===id',
        arg=other_id,
        timeout=15_000,
    )
    assert map_value(page, "data-selected-id") == other_id
    assert map_value(page, "data-range") == "0.3,0.8"
    assert button(page, "Pause").count() == 0
    page.screenshot(path=str(destination / "p34-guide-invalidated.png"))
    print("PASS auto-play and selection invalidation stops guide")
    print("PASS restore prior layer/filter on invalidation")

    button(page, "Start explanation").click()
    page.get_by_text("Step 1 of 5", exact=True).wait_for()
    assert map_value(page, "data-range") == "0,1"
    button(page, "Return to previous map").click()
    page.wait_for_function('document.querySelector(".gm-map")?.dataset.range==="0.3,0.8"')
    assert map_value(page, "data-range") == "0.3,0.8"
    print("PASS restarted guide resets filter and return restores captured filter")
    assert not external_requests(requests, url.rstrip("/"))
    assert not any("/api/ask" in value for value in requests)
    page.close()


def verify_pins_and_failure(browser, url: str, destination: Path) -> None:
    requests: list[str] = []
    page = browser.new_page(
        bypass_csp=True,
        viewport={"width": 1440, "height": 900},
        reduced_motion="reduce",
    )
    page.on("request", lambda request: requests.append(request.url))
    page.goto(url, wait_until="domcontentloaded")
    wait_ready(page)

    page.get_by_role("tab", name="Candidates").click()
    rows = page.locator(".target-list .target-row")
    rows.first.wait_for()
    assert rows.count() >= 5, "Need at least five real candidates"
    for index in range(4):
        rows.nth(index).click()
        button(page, "Pin to compare").click()
    assert page.locator(".candidate-tray-heading span").inner_text() == "4 / 4 pinned"

    rows.nth(4).click()
    fifth = button(page, "Pin to compare")
    fifth.wait_for()
    assert fifth.is_disabled()
    assert page.get_by_text("Remove a pinned candidate to add another.", exact=True).is_visible()
    page.screenshot(path=str(destination / "p34-fifth-pin-disabled.png"))
    print("PASS fifth pin disabled at cap four")

    page.locator(".candidate-pills button").first.click()
    assert page.locator(".candidate-tray-heading span").inner_text() == "3 / 4 pinned"
    assert not button(page, "Pin to compare").is_disabled()
    print("PASS pin removal frees capacity")

    state = {"fail_next": True}

    def abort_one(route) -> None:
        if state["fail_next"]:
            state["fail_next"] = False
            route.abort()
        else:
            route.continue_()

    page.route("**/api/explain?*", abort_one)
    button(page, "Review 3 candidates").click()
    page.get_by_role("dialog", name="Compare 3 candidates").wait_for()
    error = page.locator(".candidate-detail-error")
    error.wait_for(timeout=30_000)
    assert "original candidate values remain available" in error.inner_text()
    page.screenshot(path=str(destination / "p34-candidate-detail-error.png"))
    print("PASS canonical detail failure is visible; ranked values remain")

    button(page, "Retry details").click()
    page.wait_for_function(
        '()=>!document.querySelector(".candidate-comparison-table")?.textContent.includes("Checking…")',
        timeout=30_000,
    )
    page.wait_for_timeout(300)
    assert page.locator(".candidate-detail-error").count() == 0
    assert page.locator(".candidate-comparison-table thead th").count() == 4
    page.screenshot(path=str(destination / "p34-candidate-detail-retry.png"))
    print("PASS canonical detail retry restores table")
    assert not external_requests(requests, url.rstrip("/"))
    assert not any("/api/ask" in value for value in requests)
    page.close()


def verify(url: str, destination: Path, executable: str | None) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as tools:
        browser = tools.chromium.launch(executable_path=executable)
        verify_guide(browser, url, destination)
        verify_pins_and_failure(browser, url, destination)
        browser.close()
    print(f"P34 interaction acceptance PASS: screenshots in {destination}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8000/")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--chromium", default=None, help="Optional path to installed Chromium")
    args = parser.parse_args()
    verify(args.url, args.out, args.chromium)
