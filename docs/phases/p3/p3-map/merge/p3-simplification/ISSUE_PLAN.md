# V2 issue-to-file plan

4 December 2026. Baseline: previous delivered UI refresh; all 826 manifest payload files match the preserved working folder. Original archive SHA-256 `5e8e24a05ad60598c54c2b9c71e340d98f473c0a2b442da09be4f79629097eee`. No Git checkout or newer changes were found. The connected Chrome tab list initially contained no GeoMine local app; user was asked asynchronously to open/share the current instance. Do not claim to have verified an unseen owner-local server.

| Reported issue / task | Files | Evidence needed |
|---|---|---|
| Search reportedly expands below page; source already native modal | App.tsx, new SearchDialog/localSearch helpers | Baseline served bundle, dialog modal/open/rectangle/page heights; after search, support and keyboard states |
| Selected banner/fill obscures deposits | MapView.tsx, map.css | Same true cell at overview/zoom; explicit layer order and record hit detection |
| Repeated region/footer; crowded controls | App.tsx, app.css | Header once, shared source control, one Map options form, before/after workspace |
| Overlays does not light-dismiss | MapOptions.tsx | Outside-pointer, Escape/focus, internal choices and search opening |
| Palette/background choices | scales.ts, MapView.tsx, MapOptions.tsx | Shared legend contract; same values/geometry/selection/extent; storage fallback |
| Inspect hierarchy and score/layer confusion | CellDetails.tsx | Positive/zero/missing/tied minima, active component, visible data status |
| Candidate comparison and supporting pages | App.tsx, ModelGuide.tsx | Stable saved ranks/rules/scroll; charts/units and details; useful Help |
| Analyst density | AnalystPanel.tsx, EvidenceVisuals.tsx, analyst.css | Ten existing scenarios, immutable context, concise hierarchy and optional finite replay |
| Full processed archive | docs/data/DATA_USAGE.md | Inventory, schema/row counts, provenance and exact current-input parity; Section14 roadmap only |

No data export, new model, live AI, external geocoder/basemap, deployment or Section14 implementation.

Owner clarification during implementation: improve the build previously delivered in this chat; no separate owner-local instance is required. The verified previous final ZIP is the authoritative baseline.
