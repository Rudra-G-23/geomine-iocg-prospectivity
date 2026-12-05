# V3 map selection and camera behavior

This note describes the V3 changes in `frontend/src/map/MapView.tsx`, `map.css`, and `viewActions.ts`. The existing OpenLayers 10.11.0 Canvas renderer, local basemap, one map instance, shared polygon source, palettes and fixed value domains remain in use. The EPSG:3577 cell-generation and adapter modules are unchanged by this work.

## Selection without changed geography

The selected feature continues to reference the exact projected polygon from the shared cell source. There is no selection fill, banner, buffered polygon, substituted rectangle or rescaled cell. The larger-scale outline now uses a 5 px white halo under a 2 px dark navy stroke, independently of the active quantitative palette.

When the shortest actual projected cell edge occupies less than 12 CSS pixels, a thinner outline is accompanied by four open locator ticks around the canonical cell centroid. The ticks lie 9–14 CSS pixels from the centre. This small display annotation locates a cell that would otherwise occupy only a few pixels; it is not an additional model feature. It disappears once the true polygon reaches the threshold. Only the selected layer updates during interaction and animation; the full grid retains its existing bounded style cache and rendering policy.

The selection and locator remain at z-index 20, below positive-cell markers (30), deposit records (40), and numbered target markers (50). Record hit priority and original deposit coordinates are unchanged.

## Map controls

North is a passive, accessible north-up indicator at the upper-left. Zoom and study-extent reset stay at the upper-right. Desktop zoom buttons are 36 × 36 CSS pixels; the bordered reset is 38 × 36 px. Coarse-pointer or narrow-screen layouts use 44 px zoom buttons and a 46 × 44 px bordered reset. Visible keyboard focus is retained. Rotation remains disabled.

The lower-right scale remains the real OpenLayers metric `ScaleLine`. Its minimum width is 72 px, with reduced padding and a 12 px label. Attribution remains visible separately. The scale is calculated by OpenLayers from the current view; neither its label nor its displayed distance is hardcoded.

## Explicit focus and camera ownership

`MapFocus` gains an optional `mode: "analyst-local"`. Ordinary focus retains the previous zoom behavior. Saved-target fitting remains a separate request and implementation.

For an explicit single-cell Analyst focus, `analystLocalCamera` projects the requested frozen coordinate and uses `getPointResolution(projection, 1, center, "m")` to derive a local ground resolution of 500 metres per CSS pixel. A 50 km scale interval then spans 100 px; the smaller 20 km interval spans 40 px, below the native 72 px minimum. OpenLayers selects and renders the scale interval itself. This is a scale calculation at the view centre, not a 50 km radius or a statement about the full viewport width.

The public camera contract is:

```ts
interface MapCamera {
  center: [number, number]; // Map view projection: EPSG:3857 in this app.
  resolution: number;      // View projection units per CSS pixel.
}
interface MapRestoreRequest extends MapCamera {
  key: string;
}
```

`onViewStateChange` reports the initial rendered camera and move-end camera with full numerical precision and a fresh centre array. `restoreView` consumes a unique request key, validates finite coordinates and positive resolution, updates the viewport size, then restores the captured resolution and centre without animation. It does not refit the data or rebuild the map. The existing single `ResizeObserver` continues to update the same map instance when panel width changes.

`onUserInteraction` is reserved for trusted pointer-down, wheel, map-navigation keyboard input, and explicit study-extent reset. Tab/focus movement alone, programmatic focus, restoration and resize do not call it. Native navigation also cancels a pending map animation. These callbacks allow the App to own tutorial cancellation and restoration without confusing programmatic movement with a user's decision.

Explicit focus uses a one-shot request key. Reduced-motion preferences make it immediate. A later user navigation cancels the animation. Selection, palette, layer and ordinary panel changes do not issue focus requests.

## Observable browser evidence

The existing map element exposes read-only DOM attributes derived from its actual map object and rendered state:

- `data-map-instance-id`: the actual OpenLayers object identifier.
- `data-view-projected-center` and `data-view-resolution`: the current camera without display rounding.
- `data-view-center`, `data-view-zoom`, and `data-view-bounds`: existing human-readable geographic state.
- `data-true-scale`: the current native `.ol-scale-line-inner` text after rendering.
- `data-selection-locator` and `data-selection-screen-px`: locator visibility and measured shortest cell edge in CSS pixels.

These attributes are not mutable test hooks. They do not manufacture a view, scale, selection or render result. Browser acceptance and screenshots are recorded by the main V3 validation workflow.

## Focused verification

`npm test -- --run src/map/viewActions.test.ts` passed all 17 tests on 4 December 2026. The tests cover local ground scale at the supplied Cloncurry and Tennant Creek review coordinates, latitude-dependent projected resolution, invalid focus rejection, lossless camera copies and invalid restoration values, locator behavior against the supplied true-cell corner fixtures, and navigation-key classification. They do not substitute for browser observation of control layout, palette contrast or the rendered scale label. No full build or broader test suite was run as part of this map-only task.

## Primary references

References inspected on 4 December 2026, alongside the installed OpenLayers 10.11.0 source:

- [OpenLayers projection utilities and getPointResolution](https://openlayers.org/en/latest/apidoc/module-ol_proj.html#getPointResolution): conversion between view resolution and local distance units.
- [OpenLayers ScaleLine](https://openlayers.org/en/latest/apidoc/module-ol_control_ScaleLine-ScaleLine.html): metric distance at the viewport centre and pixel minimum width.
- Installed `node_modules/ol/control/ScaleLine.js`: native 1/2/5 interval selection and actual displayed label calculation.

No dependency, external service, data layer, model calculation or analytical export was added by these changes.
