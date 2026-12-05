# Map simplification and shared scale notes

Implemented 4 December 2026 in the separate V2 working copy. This work changes presentation and hit detection in the existing OpenLayers 10.11.0 Canvas map. It does not change a dataset, model, coordinate transform, grid polygon or target rule.

## Shared appearance contract

`frontend/src/map/scales.ts` exports:

- `PaletteId = 'blues' | 'cividis' | 'viridis'` and `BackgroundId = 'light' | 'minimal'`.
- `PALETTES`, a readonly list of names and equally spaced hex stops.
- `DEFAULT_PALETTE = 'blues'` and `DEFAULT_BACKGROUND = 'light'`.
- `ZERO_COLOR = '#e2e6eb'`, `MISSING_COLOR = '#d0a3bc'` and `SCALE_OPACITY = 1`.
- `scaleColor(palette, value, layer)` and `scaleGradient(palette)` for the map, legend and previews.
- `scaleBucket` and `SCALE_BUCKET_COUNT = 256` for a bounded renderer style cache.

The domain is always 0–100 for score and 0–1 for components. Exact zero has a separate neutral key. A positive value arbitrarily close to zero retains the positive ramp's first bin. Missing, nonfinite and out-of-domain input receive the missing color rather than a fabricated valid zero or silently clamped high value. Outside support has no model feature. Unknown thin coverage is not a palette category.

Positive colors use 256 display bins, with linear sRGB interpolation between the declared stops. The CSS legend uses the same bin colors and boundaries, including adjacent hard stops. It therefore does not depend on a second gradient, browser color-space interpolation or background blending. The fixed opacity of one makes a value's fill independent of the Light/Minimal basemap. This is display quantization only; stored numbers and their textual precision are unchanged.

The Canvas style cache includes palette, bin and boundary state. Changing `palette` requests a redraw of the existing model layer. Changing `background` updates the existing local context styles. Neither effect clears a source, reconstructs the 30,380 polygons, changes selection, requests data or fits the view. Preference persistence belongs to the App integration.

## Selection, cell edges and records

The persistent selected-cell banner and tinted selection fill are removed. The selection source still references the selected feature's original polygon geometry. Its outline is 1.8 px navy over a modest 3.5 px white halo. It does not resize or move the cell.

Overview cell boundaries are suppressed. A subtle 0.55 px boundary appears only once the shortest actual projected polygon edge occupies at least 12 CSS pixels. Edge length is cached from the rendered EPSG:3857 polygon, then divided by current map resolution. This replaces the old fixed resolution threshold; it does not assume that every projected 5 km square has identical screen dimensions. No interpolation, smoothing or resampling between cells is introduced.

Explicit layer order is:

| Order | Content |
| --- | --- |
| 0 / 2 / 4 / 6 | Land, light-context graticule, coast, administrative boundaries |
| 10 | Actual model-cell values |
| 20 | True selected-cell outline |
| 25 | Local town symbols and labels |
| 30 | Optional positive-cell centroids |
| 40 | Known IOCG record markers |
| 50 | Requested candidate annotations |

This keeps deposit and positive symbols above selection and town-label halos. Candidate badges retain their short leaders and unchanged true-location points.

Visible deposit records receive hit-test priority. The new optional `onDepositSelect` callback receives an exported `DepositSelection` with `latitude`, `longitude`, `name`, optional `cellId` and optional `recordType`. Coordinates come directly from the original loaded GeoJSON record, not a cell centroid or a rounded inverse projection. Its cell ID remains the supplied audit identity even if it lies outside serving support, as with Starra. The App can identify the record and show a truthful support state. If no callback is supplied, the compatible existing `onSelect` path is used.

## Context and orientation

Light and Minimal are styles of the existing bundled land, coastline, boundaries and towns. Minimal uses paler context and hides the decorative graticule. Both preserve model cells, zero/missing distinctions, true points, towns and attribution. No satellite, road, terrain or new geological layer is added.

A static N/arrow indicator sits below the navigation controls. It has an accessible north-up description, no button role, no tab stop and no click action. Rotation and rotation gestures remain disabled. The scale line, native attribution and existing keyboard navigation remain. Control focus and candidate annotation colors follow the navy interface direction.

## Palette provenance and references

The sources below were inspected on 4 December 2026. They inform representation and API use; they are not evidence of geological accuracy.

- **Blues:** the nine-color sequential definition from [ColorBrewer's official export](https://colorbrewer2.org/export/colorbrewer.json). ColorBrewer's [scheme guidance](https://colorbrewer2.org/learnmore/schemes_full.html) explains the role of sequential schemes for ordered values. Palette attribution: this product includes color specifications and designs developed by Cynthia Brewer. Copyright © 2002 Cynthia Brewer, Mark Harrower and The Pennsylvania State University; see the [official license](https://colorbrewer2.org/export/LICENSE.txt) and the delivery's third-party notices.
- **Cividis and Viridis:** nine samples from the already available Matplotlib 3.10.8 definitions, using `matplotlib.colors.to_hex(matplotlib.colormaps[name](i / 8))` for integer `i` from 0 through 8. The 27 local palette stops add no Matplotlib browser or runtime dependency. See the official [colormap guidance](https://matplotlib.org/stable/users/explain/colors/colormaps.html), [license](https://matplotlib.org/stable/project/license.html) and redistribution notices. Sampling/interpolation is documented here; the resulting nine-stop approximation is not claimed to be a newly validated perceptually uniform scale.
- **OpenLayers:** [Map API](https://openlayers.org/en/latest/apidoc/module-ol_Map-Map.html), including `forEachFeatureAtPixel`, layer filters and view access, and [Rotate control API](https://openlayers.org/en/latest/apidoc/module-ol_control_Rotate-Rotate.html). The latter is a rotation-reset button, so a noninteractive north-up indicator is used for this rotation-disabled view. Installed package declarations were checked alongside the official 10.11.0 API documentation.

## Focused verification

The map workstream ran:

```bash
cd frontend
npm test -- src/map/scales.test.ts
npm run typecheck
```

Six scale-contract tests passed in one local run (718 ms reported test-run duration); type checking passed. The tests cover fixed domain equivalence, zero versus missing versus tiny positive, each legend bin's exact Canvas color, palette switching/fallback, bounded display bins and preserved zero/positive membership across all 30,380 actual snapshot rows. Missing/invalid values absent from the real snapshot are checked as separate test fixtures.

No production build or browser acceptance claim is made by this workstream. The coordinator owns the integrated build, actual view-preservation and deposit-click checks, responsive screenshots, data hashes and final [UI_SIMPLIFICATION_REVIEW.md](UI_SIMPLIFICATION_REVIEW.md). In particular, browser inspection of overview/zoomed selection, palette contrast against real data and mobile controls remains required at integration.
