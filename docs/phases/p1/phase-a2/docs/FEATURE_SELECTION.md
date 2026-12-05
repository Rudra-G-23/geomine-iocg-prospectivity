# Geological feature selection

Review date: 2026-12-02. This review covers all 31 supplied criteria. No training feature is cleared unconditionally. Twenty-nine remain unresolved; P2a and P2b are excluded from training because the documented buffer design explicitly invokes known deposit positions. This is a conservative project decision, not a claim that geological proxy layers are forbidden by the assignment.

The four-feature reference remains useful for reproducible data engineering. Do not choose additional predictors by their response at the 14 positive cells. Candidate additions are P4 for another pathway mechanism, T1c bands for hematite-related traps, and mapped rock proxies S1b/S2/S3 for brine and metal sources. Their outstanding provenance checks remain necessary.

## Evidence and corrections

VERIFIED_LOCAL: the criteria workbook, metadata statement and TIFF sidecars were read directly. The workbook calls D2b minor mafic rocks buffered 10 km, and D2c abundant mafic rocks buffered 30 km. The earlier Phase 0 matrix reverses these descriptions; use the workbook and the table below. Source citations differ between workbook Stewart (2019) and metadata reference Stewart (2018); do not silently treat these as verified identical versions.

The [GA catalogue](https://pid.geoscience.gov.au/dataset/ga/130587) was accessed on 2026-12-02 but redirected to a generic catalogue page, so this session obtained no new catalogue-level provenance confirmation. The [2019 methodology paper](https://doi.org/10.1016/j.oregeorev.2019.103011) documents a mineral-systems approach and geological proxy criteria. This supports the use of input proxies in principle, without establishing that every source is independent of labels. The [GA project page](https://www.eftf.ga.gov.au/tennant-creek-mt-isa-focus-area) identifies the related inversion and assessment publications.

## Reading values correctly

Stored values are unitless normalized scores, generally documented 0-1000. Density, susceptibility and velocity thresholds below describe input physics, not pixel units. Declared TIFF NoData is 2147483647; valid zero must stay zero. A thresholded projection can have zero response without proving an absence of mineralization. For geology maps, an unrecorded unit may reflect incomplete mapping. Exact distinctions remain unresolved until generation logic is recovered.

Metadata reports positional accuracy varying from hundreds of metres to tens of kilometres. The common approximately 0.000833-degree pixel spacing is a storage grid, not evidence of 90-metre geological resolution. Source-specific effective resolution remains unresolved. Mean aggregation over valid pixels is a reasonable continuous-score summary; report fractional coverage separately. These are INFERRED processing recommendations, not verified reconstruction of GA generation code.

## Complete criterion review

Each row below links to a machine-readable record in `../others/feature_eligibility_research.json`, including workbook row, extraction, source reference, encoding, zero, NoData, effective resolution, aggregation and risk.

| Raster | Component | Plain meaning / mapped criterion | Parent | Decision |
|---|---|---|---|---|
| S1b_norm_int | S | S1b: Evaporite-bearing rocks; no buffer | Solid Geology | unresolved |
| S2_norm_int | S | I- and A-type felsic igneous rocks; 5 km buffer | Solid Geology | unresolved |
| S3a_norm_int | S | S3a: Mafic-ultramafic igneous rocks (abundant); 5 km buffer | Solid Geology | unresolved |
| S3b_norm_int | S | S3b: Mafic-ultramafic igneous rocks (minor); 5 km buffer | Solid Geology | unresolved |
| S4_norm_int | S | Fe-oxide-rich (meta)sedimentary rocks incl. BIF, epigenetic ironstones, magnetic rocks, hematitic rocks | Solid Geology | unresolved |
| S5_norm_int | S | Na- and Na-Ca regional alteration zones, affecting any host rock type including mafic igneous; (20km buffer) | Solid Geology | unresolved |
| S6_norm_int | S | Metasomatised lithospheric mantle | AUSLAMP (Mantle) | unresolved |
| D1a_norm_int | D | D1a: A- and high-temperature I-type felsic intrusive and volcanic rocks; 10 km buffer | Solid Geology | unresolved |
| D1b_norm_int | D | D1b: A- and high-temp I-type felsic intrusive and volcanic rocks; 30 km buffer | Solid Geology | unresolved |
| D1c_norm_int | D | D1c Other I-type intrusive (10 km Buffer) | Solid Geology | unresolved |
| D2a_norm_int | D | D2a: Mafic-ultramafic intrusive and extrusive igneous rocks (abundant); 10 km buffer | Solid Geology | unresolved |
| D2b_norm_int | D | D2b: Mafic-ultramafic intrusive and extrusive igneous rocks (minor); 10 km buffer | Solid Geology | unresolved |
| D2c_norm_int | D | D2c: Mafic-ultramafic intrusive and extrusive igneous rocks (abundant); 30 km buffer | Solid Geology | unresolved |
| D2d_norm_int | D | D2d: Mafic-ultramafic intrusive and extrusive igneous rocks (minor); 30 km buffer | Solid Geology | unresolved |
| D3_norm_int | D | Mafic intrusive complexes in crust and/or underplates | AusREM (Crust) | unresolved |
| P1_norm_int | P | Faults; 2.5 km buffer | Solid Geology | unresolved |
| P2a_norm_int | P | P2a: Crustal domain boundaries; 75 km buffer (hanging wall) | Major Crustal Boundaries | excluded |
| P2b_norm_int | P | P2b: Crustal domain boundaries; 10 km buffer (footwall) | Major Crustal Boundaries | excluded |
| P3_norm_int | P | Lithospheric block boundary zones | AusREM (Mantle) | unresolved |
| P4_norm_int | P | Fluid and/or melt pathways mapped by high-conductivity zones in crust | AUSLAMP (Crust) | unresolved |
| T1a_norm_int | T | T1a: Pre- or syn-IOCG iron oxide-rich rocks | Solid Geology | unresolved |
| T1b1_norm_int | T | T1b1: Magnetite-rich rocks - magnetic (>0.030 SI) and dense (>2.80 g/cm) | Magnetite/Hematite Inversions | unresolved |
| T1b2_norm_int | T | T1b2: Magnetite-rich rocks - magnetic (0.026-0.030 SI) and dense (>2.80 g/cm) | Magnetite/Hematite Inversions | unresolved |
| T1b3_norm_int | T | T1b3: Magnetite-rich rocks - magnetic (0.022-0.026 SI) and dense (>2.80 g/cm) | Magnetite/Hematite Inversions | unresolved |
| T1b4_norm_int | T | T1b4: Magnetite-rich rocks - magnetic (0.018-0.022SI) and dense (>2.80 g/cm) | Magnetite/Hematite Inversions | unresolved |
| T1c1_norm_int | T | T1c1: Hematite-rich rocks - low magnetic sus. (<0.01 SI) and dense (>2.85 g/cm) | Magnetite/Hematite Inversions | unresolved |
| T1c2_norm_int | T | T1c2: Hematite-rich rocks - low magnetic sus. (<0.01 SI) and dense (2.84-2.85g/cm) | Magnetite/Hematite Inversions | unresolved |
| T1c3_norm_int | T | T1c3: Hematite-rich rocks - low magnetic sus. (<0.01 SI) and dense (2.83-2.84 g/cm) | Magnetite/Hematite Inversions | unresolved |
| T1c4_norm_int | T | T1c4 Hematite-rich rocks - low magnetic sus. (<0.01 SI) and dense (2.82-2.83 g/cm) | Magnetite/Hematite Inversions | unresolved |
| T2_norm_int | T | Spatial intersection between T1c hematite and T1b magnetite projected areas, each buffered 500 m | Magnetite/Hematite Inversions | unresolved |
| T3_norm_int | T | Potassic alteration (K-feldspar, biotite, sericite) | Solid Geology | unresolved |

## Remaining decision and exclusion rules

GA component and final potential maps remain comparison-only. Blank_raster has no documented predictive meaning and is excluded. Coordinates, cell identifiers, spatial groups, labels and coverage indicators are not geological predictors. Known-deposit distance and density are excluded from predictors.

Specific clarification for GeoMine: can the supplied geological input rasters be accepted with the published parent provenance as fixed expert proxies, and can GA confirm whether their parent inversions or mapped alteration/ironstones used known deposit locations as constraints? Pending that evidence, these records are not a training allowlist. S6/D3/P3/P4 and inversion-derived traps are the first provenance priorities because they offer regionally mapped physical evidence; adding them is not justified merely because they reduce zero scores.

Contains data from Geoscience Australia, licensed under CC BY 4.0.
