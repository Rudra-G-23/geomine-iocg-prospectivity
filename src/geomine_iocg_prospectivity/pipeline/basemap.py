"""Build the bounded local context map from pinned public-domain Natural Earth data.

This optional regeneration step needs network access and Shapely. The browser uses
only its small bundled outputs, with no online map requests.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from urllib.request import Request, urlopen

import shapely
from shapely.geometry import box, mapping, shape

REVISION = "ca96624a56bd078437bca8184e78163e5039ad19"
BASE_URL = f"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{REVISION}/"
BOUNDS = (126.0, -26.0, 147.0, -8.0)
SOURCES = {
    "ne_50m_land.geojson": {
        "path": "geojson/ne_50m_land.geojson",
        "sha256": "e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b",
    },
    "ne_50m_admin_1_states_provinces_lines.geojson": {
        "path": "geojson/ne_50m_admin_1_states_provinces_lines.geojson",
        "sha256": "72cca93c850d412628a5da4bc5ebfe21ba4d376eb34611bde6b623ee73f0fdcf",
    },
    "ne_10m_populated_places_simple.geojson": {
        "path": "geojson/ne_10m_populated_places_simple.geojson",
        "sha256": "fd3fa867a320cbd5c5b6bb5bc550afeec2939fb2cef688e508007282a55ac42f",
    },
    "LICENSE.md": {
        "path": "LICENSE.md",
        "sha256": "2631b5b39b6d1acc56de75235109b5af2dbb4b0ac5a127b6f06185977247fd4b",
    },
}
TOWNS = {
    "Darwin",
    "Katherine",
    "Tennant Creek",
    "Mount Isa",
    "Cloncurry",
    "Camooweal",
    "Burketown",
    "Karumba",
    "Winton",
    "Alice Springs",
}


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def read_source(cache: Path, filename: str) -> bytes:
    path = cache / filename
    expected = SOURCES[filename]
    if not path.exists():
        request = Request(BASE_URL + expected["path"], headers={"User-Agent": "GeoMine-Phase3"})
        with urlopen(request, timeout=60) as response:
            content = response.read()
        if digest(content) != expected["sha256"]:
            raise ValueError(f"Downloaded Natural Earth checksum changed: {filename}")
        path.write_bytes(content)
    content = path.read_bytes()
    if digest(content) != expected["sha256"]:
        raise ValueError(f"Natural Earth cache checksum mismatch: {filename}")
    return content


def collection(features: list[dict]) -> dict:
    return {"type": "FeatureCollection", "features": features}


def feature(geometry, properties: dict) -> dict:
    return {"type": "Feature", "properties": properties, "geometry": mapping(geometry)}


def build(cache: Path, output: Path) -> dict:
    cache.mkdir(parents=True, exist_ok=True)
    output.mkdir(parents=True, exist_ok=True)
    source_bytes = {name: read_source(cache, name) for name in SOURCES}
    window = box(*BOUNDS)
    land, coastline, boundaries, towns = [], [], [], []

    for item in json.loads(source_bytes["ne_50m_land.geojson"])["features"]:
        geometry = shape(item["geometry"])
        if not geometry.intersects(window):
            continue
        clipped = geometry.intersection(window)
        coast = geometry.boundary.intersection(window)
        if not clipped.is_empty:
            land.append(feature(clipped, {"kind": "land"}))
        if not coast.is_empty:
            coastline.append(feature(coast, {"kind": "coastline"}))

    for item in json.loads(source_bytes["ne_50m_admin_1_states_provinces_lines.geojson"])[
        "features"
    ]:
        if item["properties"].get("ADM0_A3") != "AUS":
            continue
        geometry = shape(item["geometry"]).intersection(window)
        if not geometry.is_empty:
            boundaries.append(feature(geometry, {"kind": "state_boundary", "country": "Australia"}))

    for item in json.loads(source_bytes["ne_10m_populated_places_simple.geojson"])["features"]:
        props = item["properties"]
        if props["name"] in TOWNS and props.get("adm0name") == "Australia":
            geometry = shape(item["geometry"])
            if not window.covers(geometry):
                raise ValueError(f"Town outside basemap bounds: {props['name']}")
            towns.append(
                feature(
                    geometry,
                    {
                        "name": props["name"],
                        "country": "Australia",
                        "kind": "town",
                        "scalerank": props.get("scalerank"),
                    },
                )
            )
    if {item["properties"]["name"] for item in towns} != TOWNS:
        raise ValueError("A requested town is missing from the pinned Natural Earth source")
    towns.sort(key=lambda item: item["properties"]["name"])

    outputs = {}
    for name, items in {
        "land.geojson": land,
        "coastline.geojson": coastline,
        "boundaries.geojson": boundaries,
        "towns.geojson": towns,
    }.items():
        data = (
            json.dumps(collection(items), separators=(",", ":"), allow_nan=False) + "\n"
        ).encode()
        (output / name).write_bytes(data)
        outputs[name] = {
            "bytes": len(data),
            "sha256": digest(data),
            "features": len(items),
        }
    (output / "NATURAL_EARTH_LICENSE.md").write_bytes(source_bytes["LICENSE.md"])
    manifest = {
        "status": "VERIFIED_SOURCE_AND_LOCAL",
        "source": "Natural Earth",
        "repository": "https://github.com/nvkelso/natural-earth-vector",
        "revision": REVISION,
        "repository_version_file": "5.2.0-pre",
        "accessed": "2026-12-04",
        "license": "Public domain",
        "terms": "https://www.naturalearthdata.com/about/terms-of-use/",
        "crs": "EPSG:4326",
        "coordinate_order": "longitude, latitude",
        "bounds": BOUNDS,
        "transformation": (
            "Intersect Natural Earth 1:50m land and Australia admin-1 lines with the bbox; "
            "derive coastline from ORIGINAL land boundaries before clipping to avoid artificial "
            "bbox edges; select 10 named Australia towns from 1:10m populated places. "
            "No coordinate-system transformation, added simplification, or invented geography."
        ),
        "dependencies": {"shapely": shapely.__version__},
        "sources": {
            name: {
                "url": BASE_URL + props["path"],
                "sha256": props["sha256"],
                "bytes": len(source_bytes[name]),
            }
            for name, props in SOURCES.items()
        },
        "outputs": outputs,
        "limitations": (
            "Generalized cartographic context, not street-level geography or a geological predictor. "
            "Town locations are map label points, not acceptance test locations or deposit records."
        ),
    }
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-dir", type=Path, default=Path(".cache/phase3-basemap"))
    parser.add_argument("--output", type=Path, default=Path("frontend/public/basemap"))
    args = parser.parse_args()
    result = build(args.cache_dir, args.output)
    print(json.dumps(result["outputs"], indent=2))


if __name__ == "__main__":
    main()
