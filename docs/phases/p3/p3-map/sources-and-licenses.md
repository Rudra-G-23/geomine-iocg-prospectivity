# Sources and licences

## Project and scientific data

This Phase 3 package was built from the supplied Phase 2 archive. The archive comment identifies revision `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58`; it was not a live Git checkout or an independently verified current remote head. The existing project source is covered by the included root `LICENSE` (Apache License 2.0). Canonical explanation and validation modules remain attributable to the original GeoMine project. The package adds the map, export adapter, tests and documentation without fitting another model.

**Contains data from Geoscience Australia, licensed under CC BY 4.0.**

The underlying geological assessment is the [Tennant Creek–Mount Isa IOCG mineral potential assessment, GA record 130587](https://pid.geoscience.gov.au/dataset/ga/130587). Deposit records originate from the [2024 major Australian mineral deposits workbook, GA record 149917](https://pid.geoscience.gov.au/dataset/ga/149917). The supplied processed artifacts and repository manifests, rather than a fresh raw-data extraction, are the sources used for this website. The applicable [CC BY 4.0 licence](https://creativecommons.org/licenses/by/4.0/) permits reuse with attribution; the local maps and summaries are derived presentation products, not GA endorsement of this prototype.

| Supplied artifact | SHA-256 |
| --- | --- |
| `phase_b3_cells.parquet` | `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a` |
| `phase1b_deposit_audit.parquet` | `49ec65c8a09392eaf5f089b3196cd24215ff50dc49fec589544f57d0b625ff52` |
| Reviewed `greenfield_targets.csv` | `72af0c528206383effb6a70da5b29ea6445af92f5d185fb234920d4d04068fb4` |

The saved targets inherit distances calculated by the existing producer against all 1,069 coordinate-valid workbook deposits. Those distances were not recomputed from the smaller IOCG overlay. The complete distance Parquet and original workbook were not supplied for this build. Input hashes, generation details and individual output checksums are recorded in the snapshot manifest.

## Natural Earth local basemap

Made with [Natural Earth](https://www.naturalearthdata.com/). Natural Earth's [terms of use](https://www.naturalearthdata.com/about/terms-of-use/) place its map data in the public domain. The full retrieved upstream notice is included at `frontend/public/basemap/NATURAL_EARTH_LICENSE.md` and in the built preview's `basemap/` folder.

Source repository: [nvkelso/natural-earth-vector](https://github.com/nvkelso/natural-earth-vector). The download is pinned to commit `ca96624a56bd078437bca8184e78163e5039ad19`, whose repository `VERSION` file reads `5.2.0-pre`. This is the exact downloaded revision, not a claim to be the latest stable Natural Earth release. Sources and terms were accessed on 4 December 2026.

| Upstream layer | Use | Upstream SHA-256 |
| --- | --- | --- |
| `geojson/ne_50m_land.geojson` | Land polygons and original coastline at 1:50 million scale | `e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b` |
| `geojson/ne_50m_admin_1_states_provinces_lines.geojson` | Australian state and territory boundaries at 1:50 million scale | `72cca93c850d412628a5da4bc5ebfe21ba4d376eb34611bde6b623ee73f0fdcf` |
| `geojson/ne_10m_populated_places_simple.geojson` | Ten town label locations at 1:10 million scale | `fd3fa867a320cbd5c5b6bb5bc550afeec2939fb2cef688e508007282a55ac42f` |

The reproducible builder is `scripts/build_phase3_basemap.py`. It intersects the land and Australian boundary geometries with `[126, -26, 147, -8]` in longitude/latitude order. Coastline is derived from original land boundaries before clipping, so the rectangle's edges do not become invented shoreline. It selects ten named Australian towns. It preserves source coordinates and does not add geometric simplification or draw substitute outlines. Shapely 2.2.0 performed the intersections; GeoJSON remains EPSG:4326.

| Town | Longitude | Latitude |
| --- | ---: | ---: |
| Alice Springs | 133.880034 | -23.700996 |
| Burketown | 139.566612 | -17.716090 |
| Camooweal | 138.116675 | -19.916731 |
| Cloncurry | 140.499992 | -20.699991 |
| Darwin | 130.850039 | -12.425354 |
| Karumba | 140.833409 | -17.483340 |
| Katherine | 132.266593 | -14.466625 |
| Mount Isa | 139.490028 | -20.723865 |
| Tennant Creek | 134.200015 | -19.650029 |
| Winton | 143.033274 | -22.399629 |

These are context label points. They are distinct from workbook deposit coordinates, model cell centroids and the exact acceptance-test bookmarks. Natural Earth is generalized geography, so close zoom does not reveal street-level or survey-level detail. Basemap geometry is not a model feature.

The four small GeoJSON outputs total 46,189 bytes. `frontend/public/basemap/manifest.json` records source URLs, input hashes, output hashes, bounds and transformations. The application reads only local bundled assets during ordinary snapshot viewing. Canvas town labels use system fonts and require no remote map glyph server.

## Frontend software

The installed versions below come from the included lockfile and installed package metadata. Exact transitive resolution is preserved in `frontend/package-lock.json`; runtime notices are collected in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

| Package | Version | Role | Licence declaration |
| --- | --- | --- | --- |
| React | 19.3.1 | Interface components and state | MIT |
| React DOM | 19.3.1 | Browser rendering | MIT |
| OpenLayers (`ol`) | 10.11.0 | Canvas map, grid styling and interaction | BSD-2-Clause |
| Proj4js | 2.23.0 | Browser transformation for the fixed analysis grid | MIT |
| Vite | 8.4.1 | Local dev server and static production bundle | MIT |
| TypeScript | 7.0.2 | Static interface and adapter checks | Apache-2.0 |
| Vitest | 5.1.2 | Adapter and projection tests | MIT |
| Vite React plugin | 6.3.1 | React integration in the build | MIT |

The package targets the Node 24 runtime family; the build environment used Node 24.22.3. System fonts are used for ordinary interface and local Canvas town labels. There is no paid map service, external analytics, CDN font, remote tile service or account requirement in the snapshot interface.

Official implementation references reviewed on 4 December 2026:

- [OpenLayers vector layer documentation](https://openlayers.org/en/latest/apidoc/module-ol_layer_Vector-VectorLayer.html), [quick start](https://openlayers.org/doc/quickstart.html), and [upstream BSD-2-Clause licence](https://github.com/openlayers/openlayers/blob/main/LICENSE.md).
- [MapLibre GL JS documentation](https://maplibre.org/maplibre-gl-js/docs/) was consulted for the initial renderer investigation. The actual test browser disabled WebGL2 and MapLibre raised `GPUInitializationError`. The brief permitted a tested compatibility fallback; the delivered single renderer is OpenLayers Canvas, and MapLibre is not a runtime dependency.
- [Vite getting started](https://vite.dev/guide/) and [static deployment guide](https://vite.dev/guide/static-deploy.html).
- [Proj4js documentation and source](https://github.com/proj4js/proj4js).
- [React documentation](https://react.dev/).
- [Playwright testing documentation](https://playwright.dev/docs/intro), where browser checks are available. The actual executed checks and any blocked browser operations belong in [PHASE3_VALIDATION.md](PHASE3_VALIDATION.md).

Python dependencies are installed separately for snapshot regeneration. Their exact versions are recorded by the supplied dependency files; their binaries are not redistributed inside this delivery ZIP. Ordinary viewing of the prebuilt snapshot requires only an existing Python 3 HTTP server and a modern browser.
