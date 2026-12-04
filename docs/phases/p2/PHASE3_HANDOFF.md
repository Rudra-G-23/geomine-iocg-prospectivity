# Phase 3 map handoff

Build the map against the Phase 2 API contract. Show the selected E2 score and four component layers, known-deposit overlay, cell click explanation, and a ranked target list that pans to the selected cell. Use WGS84 coordinates at the browser boundary; the service owns the EPSG:3577 grid lookup. The map must present zero scores and missing or thin coverage distinctly. A tied zero percentile is a rank convention, not moderate prospectivity.

The default map must identify E2 `phase-b3-v1` as the serving ranking. The exploratory bagged and logistic results may be linked as validation context but must not replace E2 metrics, explanations, or target ranking. GA expert comparison is a separate reference layer. The map must not display scores as discovery probabilities.

Use `/meta` for model and layer descriptions, `/layers/...` for bounded map data, `/cell` and `/explain` for click details, and `/targets` for live greenfield filtering. Keep visual rendering and layout decisions in Phase 3. The AI analyst `/ask` remains a later phase.

Before release, check the map at locations near Cloncurry and Tennant Creek, zoom boundaries, NoData/zero symbology, coordinate precision, target spacing, and mobile readability. Do not claim a map or analyst has been delivered by Phase 2.
