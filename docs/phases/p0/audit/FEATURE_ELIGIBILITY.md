# Feature eligibility and provenance matrix

Status: Phase 0 audit, 2026-12-02. This is an evidence review, **not** a training allowlist. No real model may use a row marked `CANDIDATE` before source-level label independence, coverage and NoData are verified.

## Evidence and interpretation

`data/raw/TISA_IOCG_Prospectivity/IOCG Assessment Criteria Table.xlsx` (`TISA IOCG ASSESSMENT`), `Metadata Statement180920.docx`, and each `IOCG_Input_Data/<layer>.tif.xml` sidecar describe 31 criteria. `docs/data/archive/layer_inventory.csv` verifies the logical FileGDB names. Supplied criterion GeoTIFFs are normalized Int32 assessment proxies, generally documented 0-1000, with declared NoData `2147483647`; the stored values are **unitless scores**, even where a source threshold has physical units. Do not assign a raw survey unit to the stored pixel. Sidecar descriptions and source lineage are local evidence; the cited [2019 TISA paper](https://doi.org/10.1016/j.oregeorev.2019.103011) says known deposits were used after map generation for retrospective checking (accessed 2026-12-02). It does not independently prove each parent dataset or design choice was deposit-independent. The assignment brief, pp. 3 and 7, permits GA input/proxy layers but mandates that GA component/final maps remain comparison-only; its deposit-informed description of those maps differs from the paper's explicit no-deposit-input statement. Follow the brief's restriction. The [GA catalogue mirror](https://researchdata.edu.au/iron-oxide-copper-geospatial-data/3440193) identifies coverage bias in the comprehensive map (accessed 2026-12-02).

Key: `CANDIDATE` means a geological proxy with documented meaning but not yet cleared for modelling; `DESIGN_REVIEW` means criterion parameters explicitly reference known IOCG deposits; `COMPARISON_ONLY` means GA assessment output; `EXCLUDE` means no documented feature semantics. A source name below names the lineage described by the local workbook/sidecar, not an independently audited original survey. Each criterion needs a bounded coverage/NoData check on a common analysis grid. Missing or outside-area pixels must remain missing; valid zero is a low criterion score, not NoData.

| Exact layer | System component | Geological meaning and parent source | Source units / raster generation | Eligibility and specific risk |
|---|---|---|---|---|
| `S1b_norm_int` | source | Evaporite/sulfate-bearing lithologies; Solid Geology/ASUD | Mapped lithology, no buffer; unitless normalized score | CANDIDATE; source mapping and label independence to check |
| `S2_norm_int` | source | I/A-type felsic intrusions; Solid Geology/ASUD/OZCHEM | Mapped/geochemical class, 5 km buffer; unitless score | CANDIDATE; classification provenance to check |
| `S3a_norm_int` | source | Abundant mafic-ultramafic rocks; Solid Geology/ASUD | Mapped rock abundance, 5 km buffer; unitless score | CANDIDATE; abundance and coverage to check |
| `S3b_norm_int` | source | Minor mafic-ultramafic rocks; Solid Geology/ASUD | Mapped rock abundance, 5 km buffer; unitless score | CANDIDATE; abundance and coverage to check |
| `S4_norm_int` | source | Fe-rich sediments, BIF and ironstones; Solid Geology/ASUD | Mapped class, normalized score | CANDIDATE; ironstone mapping may include known mineralization; audit parent source |
| `S5_norm_int` | source | Sodic/Na-Ca alteration; Solid Geology/ASUD | Mapped alteration, 20 km buffer; unitless score | CANDIDATE; alteration may be mapped around known prospects; audit parent source |
| `S6_norm_int` | source | Mantle conductive highs; AusLAMP | Conductivity interpretation projected to 2D, 100 km to Moho; unitless score | CANDIDATE; broad smoothing and coverage to check |
| `D1a_norm_int` | energy | High-temperature I/A felsics; Solid Geology/whole-rock geochemistry | Zircon temperature threshold 850 °C, 10 km buffer; unitless score | CANDIDATE; temperature/classification provenance to check |
| `D1b_norm_int` | energy | High-temperature I/A felsics; same lineage | Zircon temperature threshold 850 °C, 30 km buffer; unitless score | CANDIDATE; buffer/weight subjectively chosen |
| `D1c_norm_int` | energy | Other I-type felsics; same lineage | 10 km buffer; unitless score | CANDIDATE; source classification to check |
| `D2a_norm_int` | energy | Abundant mafic igneous rocks; Solid Geology/ASUD | 10 km buffer; unitless score | CANDIDATE; abundance and coverage to check |
| `D2b_norm_int` | energy | Minor mafic igneous rocks; same lineage | 10 km buffer; unitless score | CANDIDATE; subjective buffer to check |
| `D2c_norm_int` | energy | Abundant mafic igneous rocks; same lineage | 30 km buffer; unitless score | CANDIDATE; abundance and coverage to check |
| `D2d_norm_int` | energy | Minor mafic igneous rocks; same lineage | 30 km buffer; unitless score | CANDIDATE; subjective buffer to check |
| `D3_norm_int` | energy | Fast lower-crust velocity; AusREM seismic tomography | Source Vp >7.1 km/s above Moho; unitless score | CANDIDATE; broad geophysical resolution to check |
| `P1_norm_int` | pathway | Faults; Solid Geology | 2.5 km buffer; unitless score | CANDIDATE; mapped fault coverage and uncertainty to check |
| `P2a_norm_int` | pathway | Hanging-wall side of crustal boundary; Major Crustal Boundaries | Interpreted boundary, 75 km buffer; unitless score | DESIGN_REVIEW; rationale cites known IOCG hanging-wall association in parameter choice |
| `P2b_norm_int` | pathway | Footwall side of crustal boundary; same lineage | Interpreted boundary, 10 km buffer; unitless score | DESIGN_REVIEW; compare to P2a and remove deposit-tuned weighting before validation |
| `P3_norm_int` | pathway | Mantle Vsv horizontal gradient; AusREM tomography | Derived gradient, unitless score | CANDIDATE; resolution/coverage to check |
| `P4_norm_int` | pathway | Crustal conductivity; AusLAMP | Conductive zone to 15 km above Moho projected to 2D; unitless score | CANDIDATE; projection/coverage to check |
| `T1a_norm_int` | deposition | Fe-rich mapped rocks; Solid Geology/ASUD | Mapped class, unitless score | CANDIDATE; parent ironstone mapping may use known prospects |
| `T1b1_norm_int` | deposition | Magnetite-like high density/susceptibility volume; 3D gravity/magnetic inversion | Susceptibility >0.030 SI, density >2.80 g/cm³; projected normalized score | CANDIDATE; inversion ambiguity and false positives |
| `T1b2_norm_int` | deposition | Same inversion, next susceptibility band | 0.026-0.030 SI and >2.80 g/cm³; unitless score | CANDIDATE; inversion ambiguity |
| `T1b3_norm_int` | deposition | Same inversion, next susceptibility band | 0.022-0.026 SI and >2.80 g/cm³; unitless score | CANDIDATE; inversion ambiguity |
| `T1b4_norm_int` | deposition | Same inversion, next susceptibility band | 0.018-0.022 SI and >2.80 g/cm³; unitless score | CANDIDATE; inversion ambiguity |
| `T1c1_norm_int` | deposition | Hematite-like high density/low susceptibility volume; same inversion | Susceptibility <0.01 SI, density >2.85 g/cm³; unitless score | CANDIDATE; inversion ambiguity and false positives |
| `T1c2_norm_int` | deposition | Same inversion, next density band | <0.01 SI, 2.84-2.85 g/cm³; unitless score | CANDIDATE; inversion ambiguity |
| `T1c3_norm_int` | deposition | Same inversion, next density band | <0.01 SI, 2.83-2.84 g/cm³; unitless score | CANDIDATE; inversion ambiguity |
| `T1c4_norm_int` | deposition | Same inversion, next density band | <0.01 SI, 2.82-2.83 g/cm³; unitless score | CANDIDATE; inversion ambiguity |
| `T2_norm_int` | deposition | Intersection of magnetite-like and hematite-like projected zones; T1b/T1c derivatives | 500 m buffer on intersection; unitless score | CANDIDATE; redundant with T1b/T1c, audit parent inversion |
| `T3_norm_int` | deposition | Potassic alteration; Solid Geology/ASUD | Mapped alteration, unitless score | CANDIDATE; known-prospect mapping risk to check |
| `Blank_raster` | none | No criterion definition in workbook | Int8; TIFF NoData 127, purpose unknown | EXCLUDE; not a valid mask by name |

The [original inversion paper](https://doi.org/10.1080/22020586.2019.12073080) interprets high density/high susceptibility as a magnetite proxy and high density/low susceptibility as a hematite proxy, and warns that inversion can produce false positives (accessed 2026-12-02). A sidecar prints a density unit as `g/cm`; physical density is conventionally g/cm³, so preserve the source wording when quoting exact metadata and flag the unit typo for source confirmation. The 2019 TISA product must not be conflated with the distinct [2024 national IOCG potential-map product](https://researchdata.edu.au/iron-oxide-copper-potential-maps/3427737), which has different provenance (accessed 2026-12-02).

## Decision and open checks

- **VERIFIED_LOCAL:** 31 criterion rasters plus `Blank_raster`, 10 GA output rasters; names and local source descriptions above. `IOCG_Final` and all GA component/assessment outputs are `COMPARISON_ONLY`, never labels or model features. Deposit workbook attributes and known-deposit distance/density are label-only or post-score target filters.
- **VERIFIED_SOURCE:** the 2019 paper says known deposits were omitted from its assessment calculations. This weakens a blanket leakage claim, but neither that sentence nor normalization proves source-level independence.
- **INFERRED:** geological/geophysical criteria can be defensible predictors after provenance, coverage and label-independent design review. Highly correlated bands need an explicit model/design choice.
- **UNVERIFIED:** exact source dataset versions, whether parent geologic maps incorporate discovery-driven mapping, per-layer area coverage and appropriate resampling. Keep the training allowlist empty until resolved; review `P2a/P2b` criterion tuning separately.
