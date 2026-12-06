# GeoMine: Knowledge Source

**From zero geology and GIS to a mineral prospectivity machine-learning system**  
Beginner's reference for `geomine-iocg-prospectivity` | AI/ML track | 2 December 2026

> Start here before changing any model or pipeline code. You already understand tabular machine learning. This guide teaches the unfamiliar world that comes before the training table: geology, geographical data, file formats, raster processing, labels and scientific validation.

**Evidence key:** **REAL** = observed in the supplied workbook, repository inventory or saved notebook output; **CONCEPT** = general explanation; **EXAMPLE** = invented teaching numbers, not measurements; **PROPOSED** = design choice still to be implemented or approved; **UNKNOWN** = evidence not yet available. The original guide reviewed an earlier uploaded snapshot at commit `d07c52b`. The 2026-12-02 audit used the live repository at `01cd1eb` in a separate `fix/phase0-audit` worktree, read the original brief/JD under `.venv/problem-statement/`, reopened the local workbook/criteria metadata, and re-executed all four bounded notebooks. It did not build a full raster pipeline. See [scientific audit](../../phases/p0/audit/SCIENTIFIC_AUDIT.md) for new evidence and unresolved decisions.

## Reading order

1. The story and the final product
2. Mining and geology from first principles
3. IOCG, Tennant Creek-type and Ernest Henry-type
4. How geologists measure hidden evidence
5. Coordinates, datum, CRS and projections
6. Raster, vector, pixel, cell, layer and mask
7. The exact datasets and their file formats
8. All raster layer families and naming conventions
9. The actual Excel label dataset
10. One worked example: raw maps to a training table
11. What the model learns and how we validate it
12. Python libraries: who does what and why
13. Your notebooks, current blockers and next milestone
14. Dictionary and self-test
15. Sources and optional sample files

---

## 1. The story: what are we trying to do?

Imagine you own a mining exploration company. You have money to investigate only a small portion of a huge region. You suspect there are copper and gold deposits beneath the ground, but a normal photograph cannot show rocks buried hundreds of metres below the surface. You cannot simply dig a hole everywhere.

Geologists have collected information about rock formations, Earth's magnetic field, gravity, faults and the chemistry of rocks. They also have a catalogue of places where valuable mineral deposits have already been discovered. Some of that information is packaged as maps rather than rows in a CSV.

Your job is to combine these sources to answer: **Which parts of the region have the most promising geological evidence for IOCG deposits, why, and how reliable is that ranking?**

This is called **mineral prospectivity mapping**. Prospectivity means relative geological favorability for a specified type of mineral deposit. It is not a guarantee of a discovery, a probability of mining success, or an estimate of profit.

Our location is northern Australia, the Tennant Creek–Mount Isa region. Tennant Creek is in the Northern Territory; Mount Isa and Cloncurry are in Queensland. TISA is the name used for this regional assessment. GA means Geoscience Australia, the public scientific agency that published our inputs.

### The end product

The user is an exploration geologist, not a Python developer. The assignment asks for six connected parts, not simply a dashboard:

| Part | Purpose | What is produced |
|---|---|---|
| Data pipeline | Turn heterogeneous geographical data into aligned cells | Per-cell Parquet table, grid metadata, label and coverage reports |
| Models | Rank cells based on geological evidence | Knowledge-driven baseline and learned ML score |
| Explanations | Make the scores understandable | Component scores, percentile, three drivers, missing-data flags |
| API | Make data and predictions accessible | Typed endpoints such as `/cell`, `/explain`, `/targets`, `/meta` |
| Map UI | Let a geologist explore the scores | Heatmap, known-deposit markers, four layer toggles and ranked targets |
| AI analyst | Answer questions from the API | Tool-grounded chat responses, evaluation and numeric checks |

A conceptual product (EXAMPLE, not actual findings):

```text
+--------------------- GeoMine IOCG Explorer ---------------------+
| Model: baseline / ML    Layers: S | D | P | T     Coverage     |
|                                                                |
|     PROSPECTIVITY MAP                 SELECTED CELL             |
|     . . . . * . . .                  Score: 72 / 100 (example) |
|     . . + + # # . .                  Why: favourable pathway  |
|     . . + # # # . .                  Coverage: incomplete     |
|     . . . . * . . .                  Rank: high, not proof     |
|     . . . . . . . .                                            |
|     * known discovery                 TOP GREENFIELD TARGETS   |
|     # higher-ranked cell              1. ...   2. ...          |
|                                                                |
| AI analyst: "What is the evidence for this location?"          |
+----------------------------------------------------------------+
```

A high score helps prioritize investigation. A geologist must still examine the area, verify mineralization through fieldwork and assess economics, environmental constraints and permissions. We cannot predict drill-hole counts, depth, tonnage, commodity price or mine profitability from this assignment's inputs.

**One sentence to remember:** geological maps supply X, known deposit locations supply observed positive labels Y, and our model ranks geographical cells.

## 2. Geology and mining from first principles

The Earth contains rocks. Rocks are made of one or more minerals. Some minerals contain valuable elements. Geological processes can concentrate these elements into a deposit. Exploration finds and investigates deposits; mining extracts material from deposits that can be exploited.

| Word | Plain meaning | Why it matters here |
|---|---|---|
| Element | A chemical substance such as copper (Cu), gold (Au), iron (Fe) | The metals of interest |
| Mineral | Naturally occurring substance with characteristic composition and structure | Magnetite and hematite are iron oxide minerals |
| Rock | Material composed of minerals | Rock types provide clues about geological history |
| Mineralization | Geological concentration of minerals | May be present without being economic |
| Mineral occurrence | A recorded indication of mineralization | Not necessarily a large deposit |
| Deposit | A localized natural accumulation of minerals | Known deposit locations are our positive examples |
| Ore | Mineral-bearing material that can be mined economically under relevant conditions | Not every deposit qualifies |
| Orebody | A body of mineralized material considered ore in its economic/geological context | Has a shape, volume and depth; our 2D model does not reconstruct it |
| Mine | An operating or historical extraction site | Different from a deposit; a deposit may never be mined |
| Prospect | An area with evidence worth investigating | Candidate for more exploration |
| Exploration target | A location/area selected for further work | Our ranked list is a screening output, not a resource estimate |
| Greenfield | Exploration away from established discoveries or mines | The brief requests high-scoring targets away from known deposits |
| Brownfield | Exploration in/near known mineralized districts or operations | May extend existing discoveries |
| Grade | Concentration of a metal in material | Workbook describes known deposits; not our prediction target |
| Tonnage | Mass of material | Often expressed in Mt (million tonnes) |
| Endowment | Amount of metal contained in a deposit/region, according to the compilation definition | Known-deposit descriptive data; not a valid predictor for unknown cells |
| Resource / reserve | Formal geological/economic estimates under reporting standards; reserve is the economically mineable portion under specified assumptions | Not inferred from prospectivity scores |
| Assay | Laboratory measurement of sample composition | Requires physical samples; not supplied as per-cell drill assay data |
| Drill hole / drill core | Borehole / recovered cylinder of rock | Used for direct subsurface investigation after screening |

### 2.1 What grade and tonnage mean

EXAMPLE: A rock body has 1 Mt of material with 1% copper. The contained copper before recovery losses is 1,000,000 × 0.01 = 10,000 tonnes. Gold grade may be expressed in grams per tonne (`g/t`); 2 g/t means two grams of gold per tonne of material. `ppm` means parts per million by mass; 1 g/t equals 1 ppm. None of this means we know the economics of extraction.

Our ML assignment **does not regress tonnage or grade**. These columns describe discoveries already made; using them as input to predict whether unexplored areas contain deposits would be leakage and they are unavailable in most cells.

### 2.2 Rocks, structures and geological time

| Term | Explanation |
|---|---|
| Igneous rock | Formed by cooling magma or lava |
| Intrusion / intrusive rock | Magma solidified inside existing rock |
| Extrusive / volcanic rock | Formed from volcanic material at or near the surface |
| Sedimentary rock | Formed from accumulated sediments or chemical precipitation |
| Metamorphic rock | Existing rock changed by heat, pressure or fluids without fully melting |
| Lithology | Description/classification of a rock's physical composition and type |
| Host rock | The rock containing a mineral deposit |
| Formation / stratigraphic unit | A named body of rocks recognizable in geological mapping |
| Mafic | Typically relatively rich in magnesium and iron; e.g. basalt or gabbro |
| Felsic | Typically silica-rich; e.g. granite or rhyolite |
| Crust | Earth's outer solid layer |
| Mantle | Layer beneath the crust |
| Craton | Old, relatively stable part of continental crust |
| Province / district | Geological or geographic grouping of related rocks or deposits |
| Basement | Older rocks beneath younger cover |
| Cover | Younger sediments/rocks concealing older geological units |
| Outcrop | Rock exposed at the surface |
| Regolith | Weathered or loose material over bedrock |
| Fault | Fracture or zone across which rocks have moved |
| Fracture | A break in rock; may or may not involve movement |
| Shear zone | Zone where rocks have been deformed by shearing |
| Lineament | Linear feature visible or inferred from mapped data; may indicate a structure |
| Contact | Boundary between geological units |
| Crustal boundary | Large-scale geological boundary in the crust |
| Breccia | Rock made of angular fragments held together by matrix or cement |
| Tectonics | Large-scale movement and deformation of Earth's crust |
| Orogeny | Mountain-building/deformation episode |
| Metamorphism | Rock transformation by heat/pressure/fluids |
| Alteration | Chemical or mineral changes in rock, often caused by fluids |
| Ma / Ga | Million years / billion years (geological ages here; not the agency GA) |
| Palaeoproterozoic / Proterozoic | Geological time divisions in ancient Earth history |

These words explain the *evidence* behind the maps. They are not necessarily separate files or columns in our training set. In particular, the released package contains transformed criterion rasters, not necessarily the original raw gravity/magnetic/fault surveys.

## 3. What is IOCG? What is Tennant Creek-type copper-gold?

IOCG = **Iron Oxide Copper-Gold**. It describes a diverse family of mineral deposits, often associated with abundant iron oxides (magnetite and/or hematite), copper and gold mineralization, and hydrothermal processes. Some members are gold-dominant; others copper-dominant. Iron oxides alone are not proof of IOCG.

- **Magnetite (Fe3O4):** iron oxide with strong magnetic properties.
- **Hematite (Fe2O3):** another iron oxide; its magnetic response usually differs from magnetite.
- **Ironstone:** iron-rich rock. It can be mineralized or barren.
- **Chalcopyrite (CuFeS2):** important copper-bearing sulphide mineral.
- **Pyrite (FeS2):** iron sulphide; sometimes associated with mineralization.
- **Bismuth (Bi):** another element found in some deposits, including Tennant Creek-style systems.
- **Hydrothermal fluid:** hot water-rich fluid moving through rocks, often carrying dissolved substances.
- **Ligand:** chemical species that binds a metal ion and can help transport it in fluid.
- **Precipitation/deposition:** dissolved material becomes solid mineral when conditions change.

### 3.1 Two styles in our actual workbook

| | Tennant Creek-type copper-gold | Ernest Henry-type copper-gold |
|---|---|---|
| Type name | Named after the Tennant Creek district | Named after the Ernest Henry deposit near Cloncurry |
| General geological character | Often compact ironstone-associated Au–Cu–Bi mineralization; magnetite/hematite and fluid-related alteration | Often Cu–Au mineralization associated with magnetite-rich alteration, including breccia-hosted mineralization at Ernest Henry |
| Geographical context | Especially Tennant Creek district, but classification can occur elsewhere | Especially Cloncurry / eastern Mount Isa region |
| Actual examples in Appendix A | Argo, Juno, Peko, Warrego, White Devil; Osborne is classified this way in the workbook despite its Queensland location | Ernest Henry, Rocklands, SWAN, Eloise, E1 |
| Candidate records in brief rectangle (REAL) | 19 | 10 |

The geological descriptions are generalizations, not a definition that every deposit must satisfy. The regional research explicitly treats Tennant Creek deposits as variants in a diverse IOCG family [S3]. Do not classify a deposit based only on its town or whether its commodity field says Cu/Au. The workbook's actual `Principal deposit group` and `Principal deposit type` fields are the starting point.

**Why both?** The brief wants IOCG prospectivity, and our preliminary exact group filter includes both subtypes. We are not presently training a multi-class classifier to distinguish the two styles; we are ranking favorability for the combined target group. Sparse data makes two separate models difficult. The detailed Appendix C classification and any expansion need documentation.

### 3.2 The four ingredients of a mineral system (S, D, P, T)

Picture dissolved metal travelling through underground plumbing:

```text
SOURCE: metal-bearing rocks + fluids + ligands
                   |
DRIVER: heat / geological processes give fluids energy
                   |
PATHWAY: faults, fractures, large-scale structures
                   |
TRAP: chemical/physical change causes minerals to precipitate
                   v
              MINERAL DEPOSIT
```

| Component | The question | Example geological evidence (not a promise of a raw layer) |
|---|---|---|
| S — Source | Where can metal, fluid and ligands come from? | Certain rock types, intrusive rocks, mantle-related evidence |
| D — Driver / energy | What makes fluids move? | Heat from magmatism, tectonic processes, mafic intrusions |
| P — Pathway | How can the fluids travel? | Faults, crustal boundaries, structural architecture, conductivity gradients |
| T — Trap / deposition | Where can the minerals accumulate? | Suitable rocks, chemical or redox changes, evidence of iron-rich alteration |

`D` means driver here, not deposit. `T` means trap or deposition, not training. Redox concerns electron transfer/oxidation and reduction; changes in redox conditions, temperature or fluid chemistry can influence whether minerals precipitate.

The underlying theory matters: evidence for one ingredient may not be sufficient if another ingredient is absent. It motivates the geometric mean baseline described later.

## 4. How geologists get evidence from underground

Geophysics is like using indirect sensors to examine Earth rather than opening every location. Geochemistry is about the chemical composition of Earth materials. Geology describes the rocks and their history.

| Term | Meaning | Typical representation |
|---|---|---|
| Magnetic survey / magnetics | Measures variations in Earth's magnetic field associated with magnetic rocks/minerals | Raster of measured or processed values, often nT (nanotesla) for magnetic field |
| Gravity survey | Measures small variations in gravitational acceleration associated with subsurface density contrasts | Raster, often mGal for gravity anomalies |
| Anomaly | Deviation from a reference/background field | Could indicate a geological feature, not necessarily a deposit |
| Gradient | Rate of change over space | High gradient can highlight boundaries |
| Conductivity | Ability to conduct electric current | Geophysical model or raster; can reflect fluids, minerals or other causes |
| Resistivity | Resistance to electrical conduction (reciprocal of conductivity in simple settings) | Geophysical model |
| Magnetotellurics (MT) | Uses naturally varying electromagnetic fields to infer subsurface electrical structure | Conductivity/resistivity models |
| AusLAMP | Australian Lithospheric Architecture Magnetotelluric Project | Parent source named in criteria documentation |
| Seismic tomography | Uses seismic wave behavior to infer subsurface structure | Velocity models, including crust/mantle evidence |
| AusREM | Australian Reference Earth Model | Parent source named in criteria documentation |
| ASUD | Australian Stratigraphic Units Database | Geological unit names and descriptions |
| Solid geology | Geological interpretation of bedrock, including inferred geology beneath cover | Polygons/maps or rasters derived from them |
| Geochemistry | Chemistry of rock, soil or sediment | Point samples or gridded/anomaly maps |
| Radiometrics | Naturally emitted gamma radiation used to infer near-surface radioelement composition | Often gridded K, U, Th evidence; not confirmed as a separate raw input here |
| Remote sensing | Observing Earth without direct contact, often satellite or airborne | Imagery / derived features; not a required extra dataset here |
| Inversion | Infer possible subsurface physical properties from observed geophysical measurements | Derived model rather than a direct observation |
| Buffer | Region within a specified distance of a feature | Converts proximity to a fault/contact into mapped evidence |
| Cut-off / threshold | A rule dividing values into categories or favorable/unfavorable evidence | Used in some GA derivative criteria |
| Proxy | Indirect measurable clue for a geological process we cannot directly observe everywhere | Our S/D/P/T criteria maps are proxies |

Analogy: a high body temperature can be evidence of illness, but it is not proof of one particular disease. A magnetic anomaly can be evidence of iron-rich rocks, but it is not proof of copper-gold mineralization. Combining multiple proxies is more informative than relying on one alone.

**Important:** do not attach units like nT, mGal or kilometers to a `D3_norm_int` value merely because you know its parent dataset. The stored number is a transformed criterion value. Its meaning, unit, scaling, direction and NoData convention must come from the actual criteria documentation and raster metadata.

## 5. Geospatial coordinates from zero

### 5.1 Longitude and latitude

A GPS point has a position. Longitude measures east/west angular position, latitude north/south. Australia has positive east longitude and negative latitude for southern positions. A real workbook example is Ernest Henry: longitude `140.701647`, latitude `-20.441314`. This is a location, not an input feature value and not a score.

Longitude is normally x and latitude y in GIS calculations with `always_xy=True`. Some services request latitude first, longitude second: always inspect the API contract.

### 5.2 Datum, CRS, projection, EPSG

Earth is curved and not a perfect sphere. A **datum** specifies the reference model/frame used to locate coordinates on Earth. A **coordinate reference system (CRS)** defines the coordinate system and reference needed to interpret the numbers. A **map projection** transforms curved-Earth positions to a planar map. **EPSG codes** identify standardized CRS definitions.

| Code / word | Meaning | Why here |
|---|---|---|
| EPSG:4283 | GDA94 geographic CRS, angular degrees | Verified native input raster and candidate polygon CRS |
| EPSG:7844 | GDA2020 geographic CRS | One plausible datum sensitivity scenario, not established workbook CRS |
| EPSG:4326 | WGS 84 geographic CRS, degrees | Common web map coordinates; not identical to GDA94 |
| EPSG:3577 | GDA94 / Australian Albers, projected metres | Proposed analysis grid, comparable areas across Australia |
| EPSG:3857 | Web Mercator, used by many tiled web maps | Visualization; not suitable for equal-area ranking |
| Reproject | Compute equivalent coordinates in another CRS | Move rasters, vector shapes and points into compatible analysis coordinates |
| Assign CRS | Declare the reference of existing coordinates without moving them | Correct only when original CRS is known; not reprojection |
| Easting / northing | x/y coordinates in projected units (metres here) | Grid construction and joins |
| Extent / bounding box | min/max coordinate rectangle | Quick coarse filtering; not proof of valid data inside |

Do not calculate 5 km by subtracting 5 from a longitude. Degrees are angles and a degree of longitude represents different ground distances at different latitudes. Australian Albers gives comparable cell areas; planar distances are useful approximations at our regional scale, but equal area does not mean perfectly distance-preserving.

REAL from notebook 0: assuming GDA94 for the illustrative point `(136.0, -18.0)`, PyProj transforms it approximately to `(423551, -1928818)` metres in EPSG:3577. Negative northing is valid. The label workbook's datum remains **UNKNOWN**. Do not assume its datum simply because the input rasters are GDA94. A bounded audit treated the 29 candidate IOCG record coordinates as GDA94 and then GDA2020: both choices produced 27 distinct 5 km cells, with zero changed record assignments under the proposed fixed origin. The largest shift was 1.768 m and the nearest point was 85.528 m from a cell edge. That result checks sensitivity to two plausible interpretations; it does not identify the workbook's true datum. WGS84 also needs a stated reference epoch for precise transformations. [Scientific audit](../../phases/p0/audit/SCIENTIFIC_AUDIT.md) records the method and source [S7].

```python
from pyproj import Transformer
transform = Transformer.from_crs('EPSG:4283', 'EPSG:3577', always_xy=True)
x, y = transform.transform(136.0, -18.0)  # teaching example, declared CRS
```

## 6. Raster, vector, cell and mask: the key vocabulary

### 6.1 Raster = a matrix with geographical meaning

You know a NumPy array. A raster is a regular array of values with information about where its pixels are on Earth. A normal PNG may show colors but not have geographical coordinates. In a scientific raster each stored value can be a measurement, a class ID or a processed criterion score.

EXAMPLE: a tiny single-band raster (invented numbers):

```text
        column 0  1   2
row 0         10 20  30
row 1         15 35  40
row 2          0 NA  50
```

Each pixel covers an area; metadata says the coordinates of the raster and the size and orientation of its pixels. A color map renders low/high values with colors; colors are just presentation, not the actual numbers.

| Raster term | Meaning |
|---|---|
| Pixel | One small element of a source raster |
| Row / column | Array indices used to find a pixel |
| Band | One array of values in a raster file; can be one criterion or an image channel |
| Resolution / pixel size | Ground spacing (or angular spacing in a geographic CRS) of the source grid |
| Shape | Number of rows and columns |
| Data type | e.g. Int32 (32-bit integer), Float32 (32-bit floating-point), Int8 (8-bit integer) |
| GeoTransform / affine transform | Rule mapping pixel indices to geographic/projected positions |
| Georeferencing | The information linking data to positions on Earth |
| Window | Small rectangle of rows and columns read without loading the entire image |
| Tile | Stored/rendered subdivision of a large raster |
| Overview | Coarser representation for efficient display/access |
| Raster stack | Multiple aligned rasters representing different features at the same positions |
| Rasterization | Convert vector geometries into raster pixels |
| Warp / resample | Reproject/align values onto another raster grid |

For the common north-up raster, x increases with column, y decreases with row. The general affine formula is `x = c + a*col + b*row`, `y = f + d*col + e*row`. Pixel centers use half-pixel offsets. Do not confuse the top-left corner with the pixel center.

### 6.2 Vector = geometry + attributes

A vector object represents a specific shape in space. Think of a table with a special geometry column.

```text
Point:       *          (one deposit location)
Line:        ----/--    (a fault or river)
Polygon:     +-----+    (study region or geological unit)
             |     |
             +-----+
```

| Example | Geometry | Attributes |
|---|---|---|
| Known deposit | Point | Name, group, coordinates |
| Fault | LineString | Fault type, identifier |
| Geological formation | Polygon | Rock type, age |
| Study footprint | Polygon | Region name |

`Point`, `LineString`, `Polygon` and their multi-geometry variants are geometry types. WKT is a text representation of geometry or CRS depending on context; WKB stores binary geometry; GeoJSON stores geographic features in JSON. A GeoDataFrame is a spatial table with geometries and a CRS. Our known-deposit workbook initially has longitude/latitude columns, not native geometries; construct points explicitly.

### 6.3 Cell and cell ID are our invention, not original source pixels

The user heard "sale"; the word is **cell**. A cell is a small square of the analysis grid. We choose cells of 5 km × 5 km, each full cell covering 25 km². The input pixels are much smaller (about 0.0008333 degrees, roughly 85–93 m ground spacing in this region, varying by latitude). A 5 km cell summarizes many original pixels from each eligible raster.

```text
SOURCE raster pixels                 ANALYSIS grid cells
+--+--+--+--+--+--+                 +----------+----------+
|11|12|13|28|29|30|                 |          |          |
+--+--+--+--+--+--+                 |  Cell A  |  Cell B  |
|10|14|15|27|31|32|   aggregate ->  |  mean    |  mean    |
+--+--+--+--+--+--+                 |          |          |
|12|13|14|29|30|33|                 +----------+----------+
+--+--+--+--+--+--+                 (schematic, not scale)
```

A **cell ID** is a stable unique primary key for one square, like `customer_id` in a normal table. The same `cell_id` appears in every feature table, label table, predicted score and map. It is not a mineral measurement, and not normally a model predictor.

The proposed grid contract from notebook 2 is EPSG:3577, spacing 5,000 m, fixed origin `(-2500000, -2500000)` metres. For a point `(x,y)`:

```text
column = floor((x - origin_x) / 5000)
row    = floor((y - origin_y) / 5000)
cell_id = epsg3577_{column:05d}_{row:05d}
```

REAL code example from notebook 2: `(-1000000, -1500000)` gives column 300, row 200, ID `epsg3577_00300_00200`. Here analysis rows increase northward, unlike the usual north-up raster row order. Derive both the polygon and ID from exactly the same origin. A consistent convention assigns boundary points to one cell (e.g. half-open intervals), not two. If we change resolution or origin, version the grid contract so IDs cannot be accidentally reused.

### 6.4 What is a mask? (The word is mask, not marks.)

A mask tells us where an operation is permitted or where values are valid. Three different masks are relevant:

1. **Study-area/footprint mask:** which geographical region is within the project scope.
2. **Raster validity/NoData mask:** which individual source pixels actually have valid values.
3. **Model coverage mask:** which cells have adequate eligible evidence to calculate a score or enter a particular comparison.

```text
Example 4 x 5 grid              + = inside study area
                                . = outside study area
. . + + .                       ? = inside but missing evidence
. + + ? +                       * = known positive cell
. + * + +
. . + + .
```

A cell outside the study scope is not a low-score cell. A cell inside with missing data is not necessarily unfavorable. NoData (e.g. the special number `2147483647` in supplied input TIFFs) must be treated as missing, not a giant measurement. Zero may be a meaningful valid value. FileGDB can expose a validity mask instead of a scalar NoData value; `nodata=None` does not establish that every pixel is valid.

### 6.5 Canonical raster / grid alignment

Canonical means the one explicitly selected, trusted representation for an analysis. It does not mean circular or conical! The FileGDB and supplied GeoTIFF versions have slightly different dimensions/offsets. If we mix array row/column values from them directly, we may combine measurements from different real-world locations.

Choose a canonical source for each logical layer, retain provenance, and reproject/aggregate onto a shared canonical analysis grid (PROPOSED: 5 km EPSG:3577). A continuous feature may be aggregated by a mean or area-weighted statistic; a categorical map may use nearest neighbor, majority class or class fractions. Choose per-layer rules based on what the numbers mean. Do not interpolate class IDs as if they were temperatures. Keep masks aligned as well.

---

## 7. The actual data on disk: what each file contains

### 7.1 Source package and roles (REAL repository inventory)

```text
data/raw/
  zip/130587_00_1.zip                      # original geological archive
  149917_01_1.xlsx                          # known deposit catalogue
  TISA_IOCG_Prospectivity/
    IOCG_Input_Data.gdb/                    # 32 logical input rasters
      a000...gdbtable, ...                  # internal storage; DO NOT rename
    IOCG_Prospectivity.gdb/                  # 10 GA outputs + vector footprint
    IOCG Assessment Criteria Table.xlsx    # criteria definitions and weights
    Metadata Statement180920.docx           # scientific/data metadata
    ...                                    # inspect actual local exported counterparts
    IOCG_Prospectivity/
      TISA_Investigation_Area/
        TISA_Investigation_Area.shp         # readable supplied polygon counterpart
```

The snapshot records supplied TIFF counterparts and the Shapefile fallback. The exact full TIFF directory tree was not included in the review archive; inspect locally rather than assuming paths. The preserved original ZIP has 1,008 members, 102,321,657 bytes on disk (~102 MB decimal / 97.6 MiB), and 5,293,311,299 uncompressed member bytes (~5.29 GB decimal / 4.93 GiB). The repository reports roughly 4.8 GB extracted disk usage. Compression and filesystem allocation explain why different size tools may show different figures.

| File/container | What is in it? | Why do we have it? | Role in model |
|---|---|---|---|
| `130587_00_1.zip` | Compressed original GA assessment package | Reproducibility and storage | Source container |
| `IOCG_Input_Data.gdb` | 31 named geological criterion rasters + `Blank_raster` | Evidence maps over many locations | Candidates only after eligibility review |
| `IOCG_Prospectivity.gdb` | 10 existing GA assessment raster outputs; a footprint vector is also inventoried | Compare our predictions with expert maps | Outputs comparison only; footprint separately evaluated |
| `IOCG Assessment Criteria Table.xlsx` | 44 rows × 18 columns in `TISA IOCG ASSESSMENT`; criterion codes, parent datasets, derivation, weights | Interpret each layer | Documentation; not the cell-level training table |
| `Metadata Statement180920.docx` | Metadata statement explaining dataset derivation and release context | Provenance and limitations | Documentation only |
| `149917_01_1.xlsx` | Australia-wide deposit compilation and references | Known occurrences and classification | Label source, never deposit attributes as predictors |
| Supplied `.tif` files | GeoTIFF versions of geographical raster data | Alternative accessible representation | Same scientific role as corresponding logical layer, not additional independent evidence |
| `TISA_Investigation_Area.shp` and sidecars | One named polygon, GDA94 | Candidate footprint | Scope mask, not a predictor |

### 7.2 File Geodatabase (`.gdb`): why a folder full of strange files?

Think of a PostgreSQL database on disk. You should query it through its database engine, not rename files in its internal storage. Esri File Geodatabase is similarly a directory-level GIS database. It can store many rasters, vector feature classes and tables. `IOCG_Input_Data.gdb` is one dataset container, not one raster.

The physical filenames `a000...` are internal identifiers allocated by the storage format; they are not useful geological names. Logical names like `D3_norm_int` are the meaningful names exposed by a driver. Do not try to infer geology from an internal file number.

| Extension | Typical storage role |
|---|---|
| `.gdbtable` | Physical table storage, including raster-related data |
| `.gdbtablx` | Table record/index addressing |
| `.gdbindexes`, `.atx` | Index metadata / attribute indexes |
| `.spx` | Spatial index |
| `.cdf` | Compressed internal storage in this package; driver support can be limited |
| `.gdbtabidx`, `.freelist` | Internal indexing/storage bookkeeping; leave untouched |

GDAL's `OpenFileGDB` driver discovers logical layers. GDAL raster support was introduced in version 3.7 [S8]. Our system CLI can access raster subdatasets, while the saved notebook's Rasterio driver registry lacked `OpenFileGDB`. Two libraries can report a similar GDAL version but use different compiled driver sets.

### 7.3 GeoTIFF (`.tif` / `.tiff`)

TIFF is an image/raster format. GeoTIFF includes georeferencing so a program knows where that numerical image belongs, including CRS and transform information. In our case it stores scientific values, not necessarily a photograph or RGB image. One band can represent a single criterion, and its pixels may be integer values, floating-point values or class codes. Compression and tiling can make it efficient to read parts of the file.

A Cloud Optimized GeoTIFF (COG) is a GeoTIFF organized for efficient partial/remote reads; not every GeoTIFF is a COG. The brief allows serving a GeoTIFF or map tiles later.

The GeoTIFF format is convenient because Rasterio can open supplied copies directly. This does not make it scientifically independent from the corresponding FileGDB raster. Choose one representation and document the resampling.

### 7.4 Shapefile (`.shp` and associated files)

An older vector format. Its logical dataset consists of several related files sharing a base name: `.shp` geometry, `.shx` geometry index, `.dbf` attribute table, `.prj` CRS definition when supplied, and possibly other sidecars. Keep the files together. Opening `.shp` using GeoPandas/Pyogrio gives a spatial table.

Our supplied investigation-area polygon has label `Minerals FutureX focus area`, bounds longitude 133.5–141.0 E, latitude −21.0 to −15.0, CRS EPSG:4283. It is a candidate scope, not yet the final authoritative mask. The FileGDB vector copy could not be decoded in the installed driver; the supplied Shapefile is readable.

### 7.5 Tabular files and documentation

| Format | Explanation | Project use |
|---|---|---|
| XLSX | Excel workbook, ZIP-based OOXML container with sheets and cells | Known deposit data and criteria definitions |
| CSV | Plain-text rows/columns separated by delimiters | Human-readable inventory and compact reports |
| JSON | Structured key/value objects and arrays | Inventory, manifests, API responses |
| Parquet | Columnar binary table with typed columns, compression and selective reads | Recommended ML-ready cell table |
| GeoParquet | Parquet with geospatial metadata and geometry conventions | Optional if storing polygon geometries |
| DOCX | Word document | Metadata statement |
| PDF | Fixed-layout document | Assignment brief and job description |
| IPYNB | JSON Jupyter notebook holding code, Markdown, outputs | Learn and experiment; not the production pipeline |
| MD | Markdown text | Human-readable knowledge, requirements, decisions and reports |
| TOML / lockfile | Project dependency configuration and resolved versions | Reproducible `uv` environment |

**Tabular format** means rows and columns, exactly what you know from Polars and machine learning. The final feature table will be one row per analysis cell and columns containing aggregated geological evidence. We cannot simply `pl.read_csv()` a `.gdb` folder: use the appropriate GIS reader to extract/aggregate geography first.

### 7.6 Are our local names correct?

Keep the original filenames, internal `.gdb` members, ZIP and source documents unchanged under `data/raw`. They preserve provenance. `130587` and `149917` are GA catalogue record identifiers (the filename suffix identifies a downloadable resource in that catalogue; its exact naming algorithm is not needed). Use clear derived names such as `cells_epsg3577_5km_v1.parquet` and `features_epsg3577_5km_v1.parquet`; those are proposals, not existing real files. Keep a manifest linking each derived feature to its source, criterion, unit, transformation, coverage and version.

## 8. The exact logical raster inventory

REAL: the inspected `layer_inventory.csv` lists 32 input raster layers, 10 assessment raster layers, and an investigation-area vector. The 31 criteria fall into these families (suffix `_norm_int` on all 31):

| Family | Count | All actual criterion IDs (append `_norm_int` for layer name) |
|---|---:|---|
| Source S | 7 | S1b, S2, S3a, S3b, S4, S5, S6 |
| Driver D | 8 | D1a, D1b, D1c, D2a, D2b, D2c, D2d, D3 |
| Pathway P | 5 | P1, P2a, P2b, P3, P4 |
| Trap/deposition T | 11 | T1a, T1b1, T1b2, T1b3, T1b4, T1c1, T1c2, T1c3, T1c4, T2, T3 |
| Other | 1 | `Blank_raster` (no `_norm_int` suffix) |

The number and letters distinguish documented subcriteria. `norm` indicates a normalized/processed criterion by naming convention and `int` agrees with the observed integer storage. The exact numeric scaling formula and physical meaning cannot be recovered from the filename. Do not divide by 1,000 merely because the stored values look like hundreds. Look at the criteria workbook and source methodology.

### 8.1 What the four families actually describe

The reviewed repository dictionary records these parent data families and derivations from the criteria workbook and metadata:

| Group | Documented parent sources / transformations | How to think about it |
|---|---|---|
| S | Solid Geology/ASUD or AusLAMP mantle; extracted units, sometimes projected or buffered | Evidence that a metal/fluid source was available |
| D | Solid Geology or AusREM crust; classifications, buffers, tomography thresholds | Evidence of potential drivers for fluid movement |
| P | Solid Geology, crustal boundaries, AusREM/AusLAMP; buffers or conductivity gradients | Evidence that fluids could move through structures |
| T | Solid Geology or magnetite/hematite inversion; thresholds, buffers and intersections | Evidence for deposition conditions |

**Specific confirmed example:** `D3_norm_int` is documented in notebook 1 as a mafic intrusive heat-source proxy (the criteria row mentions mafic underplates). A mafic underplate is a body of mafic magmatic material emplaced near the base of the crust, potentially relevant to heat supply. The exact units/scaling remain unverified. `P3_norm_int` belongs to pathways, but I will not invent a more specific meaning from the name. The same applies to other individual IDs until the actual criteria rows are supplied.

### 8.2 What real data looks like inside `D3_norm_int`

REAL metadata and bounded notebook output:

| Property | Observed |
|---|---|
| Native raster CRS | EPSG:4283 (GDA94) |
| FileGDB width × height | 10,464 × 9,006 |
| Number of source pixels | 94,238,784 per same-size raster |
| Data type | Int32 |
| Approx. source resolution | 0.0008333333333468 degrees |
| Approx. extent | 132.79468–141.51468 E, −21.69049–−14.18549 |
| GeoTIFF counterpart dimensions | 10,465 × 9,007, with slight offset |
| Input GeoTIFF NoData | 2147483647 |
| FileGDB bounded extraction 1 | 256 × 256 window; observed min 516, max 658 |
| FileGDB bounded extraction 2 | Window `[5120, 4400, 256, 256]`; 65,536 unmasked values, min 337, max 404, sample 5th/50th/95th percentiles 337/404/404 |

Those are actual saved sample statistics, not the distribution of the entire layer or proof of complete coverage. The raw pixel-by-pixel values were not included in the review ZIP. A small invented 3×3 matrix would look like `[[337, 404, 404], [404, 337, 404], [404, 404, 337]]` — **EXAMPLE ONLY**, using values within the observed range, not a copied raster patch.

One full Int32 array takes 94,238,784 × 4 = 376,955,136 bytes (~377 MB). All 31 simultaneously would require about 11.7 GB just for arrays. This is why even a 5 GB compressed/extracted dataset cannot be blindly loaded on an 8 GB laptop. Windowed processing, one layer at a time, and compact Parquet outputs are important.

### 8.3 GA's existing answer maps (DO NOT TRAIN ON THESE)

The 10 actual assessment outputs are:

```text
IOCG_Final
IOCG_Final_S_norm   IOCG_Final_D_norm   IOCG_Final_P_norm   IOCG_Final_T_norm
IOCG_C
IOCG_C_S_norm       IOCG_C_D_norm       IOCG_C_P_norm       IOCG_C_T_norm
```

The brief describes comprehensive and consistently mapped assessments (the latter relies more on geophysics and behaves more evenly under cover). The exact mapping of each filename to those modes should be confirmed from source metadata rather than guessing from `C`. The final/component outputs are comparison maps only. `IOCG_Final` is Float32 with a declared NoData near `3.4e+38`. `Blank_raster` is Int8, its TIFF NoData is `127`, and its purpose has not been verified; do not use it as a validity mask or predictor by default.

Why exclude assessment outputs? Imagine using a teacher's existing exam answers as input to predict the student's answers and then claiming the model discovered the solution. The brief prohibits these final/component outputs as features or labels; they can only be compared on a shared area. It explicitly permits independent GA input/proxy layers. Input rasters require per-layer provenance review: being normalized alone is not evidence of leakage, but a known-deposit-derived predictor is disallowed. The current repository allowlist is empty; it does not mean every input is permanently unusable.

## 9. The actual deposit workbook: our labels, not our features

REAL: I opened `149917_01_1.xlsx` again. The `Australia` sheet has 306 non-empty headers. It describes known Australian mineral deposits with identifiers, geographical classifications, geological settings, ages, commodities, grades, tonnage and other attributes. `References` contains source citations; it is not a second deposit feature table.

### 9.1 Real sample rows from the file

| Deposit | Longitude | Latitude | Principal deposit group | Principal deposit type | Major/co-products |
|---|---:|---:|---|---|---|
| Argo | 134.218782 | -19.668548 | Iron oxide copper-gold | Tennant Creek-type copper-gold | Au |
| Juno | 134.2407 | -19.7033 | Iron oxide copper-gold | Tennant Creek-type copper-gold | Au |
| Peko | 134.2835096222 | -19.6751078013 | Iron oxide copper-gold | Tennant Creek-type copper-gold | Cu-Au |
| Ernest Henry | 140.701647 | -20.441314 | Iron oxide copper-gold | Ernest Henry-type copper-gold | Cu-Au |
| Rocklands | 140.363019 | -20.67809 | Iron oxide copper-gold | Ernest Henry-type copper-gold | Cu |
| SWAN | 140.49 | -21.55 | Iron oxide copper-gold | Ernest Henry-type copper-gold | Cu-Au |

These are the original stored coordinates (datum not established). They are not assigned to grid cells yet. The commodity field can vary even inside the same IOCG group.

| Actual column | Meaning / use |
|---|---|
| `Deposit` | Name of deposit; identification/reporting |
| `Principal deposit environment` | Broad geological formation setting |
| `Principal deposit group` | Broad deposit classification; use exact IOCG group filter |
| `Principal deposit type` | Specific style/subclass; e.g. two styles above |
| `ENO`, `MINLOCNO` | Catalogue identifiers; preserve but don't train on them |
| `State`, `District`, `Province`, `Subprovince`, `Zone` | Geographical/geological grouping |
| `Longitude`, `Latitude` | Stored location to convert to point after datum decision |
| `Age 1 (Ma)`, `Error 1 (Ma)`, `Age basis 1` | Geological event age estimate and its uncertainty/basis |
| `Tonnage (Mt)`, `Cu (%)`, `Au (g/t)` | Size and grade descriptions for known deposits |
| `Major/co-products` | Main economic commodities |
| `Host rock 1 - unit name`, `Host rock 1 - lithology` | Named geological unit and rock type hosting mineralization |
| Other repeated columns | Multiple age events, host rocks, commodities, resources and source details; full headers in `field_inventory.csv` |

The 306 columns are not 306 ML predictors. Most describe things known only after discovery. For labels, start with name/ID, coordinates, group and subtype. Preserve other information for reporting/context, not the training input.

### 9.2 How we get 29 candidate known deposits

The observed notebook count is:

```text
1,094 named records across Australia
    -> 1,069 with numerical longitude and latitude
    ->   178 inside the assignment bounding rectangle
    ->    29 exact Principal deposit group = Iron oxide copper-gold
             19 Tennant Creek-type + 10 Ernest Henry-type
    ->    ? inside final analysis footprint with valid data
    ->    ? unique 5 km positive cells after snapping and deduplication
```

Filtering text for `IOCG` in the subtype name would miss the actual wording. Filter the group. The assignment rectangle is longitude 130.25–142.12 and latitude −22.55–−13.11. Source raster extent and candidate polygon are smaller, so some of the 29 may not have valid features. Counts after those steps are UNKNOWN in this snapshot.

Example Polars pipeline (illustrative code, source headers are real):

```python
import polars as pl
from openpyxl import load_workbook

wb = load_workbook('data/raw/149917_01_1.xlsx', read_only=True, data_only=True)
ws = wb['Australia']
ws.reset_dimensions()
rows = iter(ws.values)
headers = next(rows)
fields = ['Deposit', 'Longitude', 'Latitude', 'Principal deposit group',
          'Principal deposit type']
idx = [headers.index(c) for c in fields]
# Read just the fields we need; use strings for mixed Excel cells.
raw = pl.DataFrame([[None if r[i] is None else str(r[i]) for i in idx]
                    for r in rows], schema=fields, orient='row')
wb.close()
named = raw.filter(pl.col('Deposit').is_not_null())
numeric = named.with_columns(pl.col('Longitude', 'Latitude').cast(pl.Float64, strict=False))
numeric = numeric.filter(pl.col('Longitude').is_finite() & pl.col('Latitude').is_finite())
brief = numeric.filter(pl.col('Longitude').is_between(130.25, 142.12) &
                       pl.col('Latitude').is_between(-22.55, -13.11))
iocg = brief.filter(pl.col('Principal deposit group') == 'Iron oxide copper-gold')
print(iocg.group_by('Principal deposit type').len())
```

This reproduces the logic; the supplied notebooks used a Pandas Excel parsing boundary followed by Polars. Do not mistake this filter for a completed spatial join.

---

## 10. Walk through the entire data pipeline with one small example

This chapter is the bridge between GIS and the ML you already know. Every number below is **EXAMPLE** unless explicitly labelled REAL. The point is to understand what the code must eventually do, not to claim a result.

### 10.1 Step 1: Decide which area we are studying

Our sources have three different extents (REAL from inventory and notebook):

| Area | Longitude | Latitude | Meaning |
|---|---|---|---|
| Brief rectangle | 130.25 to 142.12 | -22.55 to -13.11 | Broad study description and preliminary label filter |
| Native input raster rectangle | ~132.79468 to 141.51468 | ~-21.69049 to -14.18549 | Rectangular bounds of the source array, not necessarily valid everywhere |
| Candidate investigation polygon bounds | 133.5 to 141.0 | -21.0 to -15.0 | Bounds of supplied focus-area polygon, not yet final scope |

Reproject the relevant geometry and define the final footprint without choosing it to maximize the number of known deposits or improve the score. Record excluded regions. Compare masks and count label changes. A final analysis mask should distinguish outside scope, valid observations, and missing measurements inside scope.

### 10.2 Step 2: Construct a regular grid

Imagine a 10 km by 10 km region divided into four 5 km squares:

```text
North
  ^
  |   +----------+----------+
  |   |    C     |    D     |
  |   |          |          |
  |   +----------+----------+
  |   |    A     |    B     |
  |   |          |          |
  |   +----------+----------+ --> East

Each square is 25 square kilometres.
```

In the real implementation, these are EPSG:3577 polygons aligned to the fixed origin, not letter IDs. Store the polygon geometry and cell ID; each cell also has a center coordinate. The label and feature pipelines must use the same grid version. A 50 km block contains 10 × 10 full 5 km cells.

### 10.3 Step 3: Convert geographical maps to per-cell features

Imagine an approved source criterion whose four tiny source pixels overlap cell A equally:

```text
         Cell A: source evidence
         +-------+-------+
         |  0.6  |  0.8  |
         +-------+-------+
         |  0.7  |  0.9  |
         +-------+-------+
```

Mean = (0.6 + 0.8 + 0.7 + 0.9) / 4 = 0.75. Valid coverage = 4/4 = 100%. These are teaching values already scaled to [0,1], not the real `_norm_int` encoding.

Cell B has values `[0.4, 0.6, missing, 0.5]`. The valid mean is 0.5, coverage is 3/4 = 75%. Keep both fields. Whether 75% is enough to report a score is a documented design decision. If all four values are missing, the result is missing, not zero.

For real rasters there may be thousands of source pixels in a cell, and they need not align perfectly with the 5 km cell boundary. We choose a documented overlap/aggregation method. For a point vector we may count points; for a fault line we may calculate distance to its geometry; for a rock polygon we may compute proportion of the cell occupied by that rock type. The supplied rasters may already encode these ideas, so do not fabricate extra raw source layers.

Do this separately for each approved layer. After extracting a source feature table and an energy feature table, they look like this:

| cell_id | source_mean | source_coverage |
|---|---:|---:|
| A | 0.75 | 1.00 |
| B | 0.50 | 0.75 |

| cell_id | energy_mean | energy_coverage |
|---|---:|---:|
| A | 0.60 | 1.00 |
| B | 0.80 | 1.00 |

Now the familiar tabular operation is easy: join on `cell_id`, not row position. This is the moment where Polars becomes the main tool. The geographically difficult work happened before the join.

### 10.4 Step 4: Map known deposit coordinates into cells

Imagine two known deposits lie within cell A, one within C, and none are recorded in B or D:

```text
+----------+----------+
| C   *    | D        |
|          |          |
+----------+----------+
| A  *  *  | B        |
|          |          |
+----------+----------+
```

A spatial join answers "which polygon contains this point?" Reproject both to the same CRS before the join. Two deposits in A still produce **one positive cell**, not two training rows. Keep the deposit count for auditing if useful, but never include it in X. Positive cell C is also one training row. No recorded deposit in B or D does not prove mineralization is absent.

| cell_id | number_of_known_deposits | observed_label | Interpretation |
|---|---:|---:|---|
| A | 2 | 1 | Positive |
| B | 0 | 0 | Unlabelled, not confirmed negative |
| C | 1 | 1 | Positive |
| D | 0 | 0 | Unlabelled, not confirmed negative |

The real workbook has 29 preliminary candidate records, not 29 confirmed unique positive cells. Our code must resolve the datum, final footprint, grid membership and duplicate-cell count first.

### 10.5 Step 5: The final ML-ready table

EXAMPLE: one row per cell, four already scaled component features, separate coverage and labels.

| cell_id | source | energy | pathway | deposition | all_components_covered | observed_label |
|---|---:|---:|---:|---:|---|---:|
| A | 0.75 | 0.60 | 0.90 | 0.80 | true | 1 |
| B | 0.50 | 0.80 | 0.40 | 0.30 | true | 0 |
| C | 0.85 | 0.80 | 0.70 | 0.90 | true | 1 |
| D | 0.80 | 0.70 | 0.90 | null | false | 0 |

This example is simplified to four features. A real model may use multiple approved criterion statistics per component, not necessarily exactly 31 columns. The four component scores are particularly useful for the transparent baseline. There may be separate columns for coverage by layer, CRS/version, spatial block, geometry and metadata.

```python
# EXAMPLE: Polars, after the actual GIS extraction work is done
import polars as pl

source = pl.DataFrame({'cell_id': ['A', 'B'],
                       'source_mean': [0.75, 0.50],
                       'source_coverage': [1.0, 0.75]})
energy = pl.DataFrame({'cell_id': ['A', 'B'],
                       'energy_mean': [0.60, 0.80]})
labels = pl.DataFrame({'cell_id': ['A'], 'observed_label': [1]})

cells = (source.join(energy, on='cell_id', how='left', validate='1:1')
               .join(labels, on='cell_id', how='left', validate='1:1')
               .with_columns(pl.col('observed_label').fill_null(0)))
# Here 0 is a known-record indicator, NOT verified absence.
# Missing feature values must remain null.
cells.write_parquet('example_cells.parquet')
```

The desired production feature table will be a real Parquet file produced reproducibly from the original two downloads. At the reviewed commit it does not exist yet. The sample `synthetic_spatial_ml.parquet` produced by notebook 2 is a separate teaching artifact only.

---

## 11. What exactly does machine learning predict?

### 11.1 Define X, Y, and the unit of observation

| Ordinary classification concept | GeoMine equivalent |
|---|---|
| One row / sample | One fixed geographical cell |
| Primary key | `cell_id` |
| Features X | Approved geological evidence extracted from maps for that cell |
| Observed target y | 1 if a known IOCG deposit is recorded in that cell; 0 if unlabelled |
| Model | Geological baseline plus data-driven classifier/ranker |
| Inference | Score every eligible cell using geological evidence, including unlabelled cells |
| Output | Relative prospectivity score, percentile/rank, explanations and coverage |

The desired scientific target is an unknown geological state: does a favorable IOCG mineral system exist here? We do not observe that state everywhere. Our observed label says whether a catalogue records a known IOCG deposit. This distinction is important: a conventional classifier trained against unlabelled background can learn a mixture of geological favorability and where historical exploration occurred. It does not learn a calibrated probability of an undiscovered orebody without additional assumptions and evidence.

**Positive-unlabelled (PU) learning:** known positives exist, but true negatives are not established. Use a transparent background/pseudo-negative sampling policy or a PU-aware method. Report assumptions, try sensitivity to background selection, and interpret the model as a ranking. Never replace `unlabelled` in the report with `confirmed barren`.

### 11.2 Model 1: Geological knowledge baseline (no learning from labels necessary)

The assignment requests a transparent baseline that combines four component scores in [0,1]. Imagine all four are equally important. For complete coverage:

```text
score = 100 * (S * D * P * T) ** (1/4)
```

More generally, `score = 100 * product(component_i ** weight_i)` where the nonnegative weights sum to one. EXAMPLE for A in the previous table:

```text
S=0.75, D=0.60, P=0.90, T=0.80
product = 0.324
geometric mean = 0.75446...
score = approximately 75.45 / 100
```

For B, the product is 0.048 and score is about 46.81. This is a prioritization score, not a 75.45% or 46.81% chance of discovery. If a required valid component is exactly zero and has positive weight, the product becomes zero; missing data must not be silently turned into zero. Cell D lacks deposition evidence, so in this teaching design we would flag insufficient coverage and not issue a complete four-component score.

Why not just add all evidence? Consider S=1, D=1, P=1, T=0. An arithmetic average gives 0.75 despite one missing geological ingredient in the theoretical mineral system (here zero is observed, not NoData). A geometric mean gives 0. Real geological processes and proxy uncertainty are more complicated, but this illustrates the reason for the requested baseline. Component scores and weights must be grounded in documented transformations. Do not choose weights based on test deposit labels.

### 11.3 Model 2: Logistic regression / data-driven ranking

A simple regularized logistic regression is a good starting point because there are few positive cells. It learns coefficients rather than relying entirely on fixed geological weights.

```text
z = intercept + w1*x1 + w2*x2 + ... + wn*xn
raw ranking score = sigmoid(z) = 1 / (1 + exp(-z))
```

With X equal to our approved per-cell features, we train against observed positives and sampled or weighted unlabelled background. The model scores a new cell that may have no recorded deposit. A larger score means the cell resembles conditions associated with the observed positives under the fitted model. Multiplying sigmoid by 100 is merely a display scale, not proof of a probability. A tree/gradient boosting alternative may be explored only if justified and evaluated fairly; a simple model can be preferable with sparse labels.

The assignment requires BOTH the transparent baseline and at least one data-driven model; GA's existing map is a third comparison, not our trained model.

### 11.4 Data leakage: the most important scientific rule

Data leakage means giving the model information that makes evaluation unfairly easy. In this project:

| Don't do this | Why |
|---|---|
| Train on `IOCG_Final`, `IOCG_C` or their component outputs | Prohibited expert assessment outputs |
| Use distance to a known deposit as a training feature | It is derived from labels and may reveal held-out targets |
| Include deposit name, grade, tonnage, subtype, deposit count | Information available after discovery, not independent geological evidence across cells |
| Learn preprocessing, weights, imputation, sampling or thresholds from test labels | Test fold influences training |
| Report random train/test split as headline validation | Neighboring geological cells and discoveries are correlated |
| Select footprint based on achieving better label metrics | Biases evaluation and area denominator |

The assignment permits eligible GA input/proxy layers, not its assessment outputs. The previous agent's empty allowlist is an unresolved review decision, not an instruction to invent new source data. Review each proxy's provenance and label-dependence. Distance to known deposits may be used **after scoring** to select greenfield exploration targets, not as an ML feature. The same distinction applies to filtering final target lists and evaluating the model itself.

### 11.5 Why spatial cross-validation is different

Nearby places tend to have similar geology (spatial autocorrelation). Randomly dividing rows can put nearly identical neighbors into both training and test data, giving overly optimistic results. Spatial block validation holds out whole geographic regions.

```text
Four 50 km blocks (schematic)
+---------------+---------------+
| TRAIN block A | TRAIN block B |
+---------------+---------------+
| TEST block C  | TRAIN block D |
+---------------+---------------+
Repeat with another held-out block or group of blocks.
```

A `block_id` is not a `cell_id`: one block groups many cells. Build blocks of at least 50 km, choose splits with enough positive cells when possible, and report positive counts per fold. A fold with only one observed class cannot provide a meaningful ROC AUC. Imputation, scaling, supervised feature selection and model fitting must be fold-local. Out-of-fold (OOF) means a cell's prediction came from a model not trained on that cell's held-out block. Be aware of score comparability when pooling independently fitted models. Report per-fold and pooled results with their definitions; do not hide failed folds.

### 11.6 Metrics in simple language

- **AUC / ROC AUC:** the probability that a randomly selected observed positive scores higher than a randomly selected background record (with half credit for ties). In PU data this is positive versus unlabelled/background discrimination, not verified positive-vs-negative accuracy.
- **Capture rate at 5%, 10%, 20% of area:** fraction of held-out positive cells captured by the highest-scoring area fraction. Use the same valid eligible footprint for all comparisons. The simple cell-count approach assumes equal-area full cells; partial cells require a documented area-weighted treatment or a fixed full-cell inclusion rule.
- **Success-rate curve:** plots share of area on the x-axis and fraction of known positives captured on the y-axis. The earlier the curve rises, the more focused the exploration strategy. For held-out evaluation it is also often called a prediction-rate curve.
- **Percentile:** relative position of a score among eligible cells. 95th percentile means it scores as high as or higher than roughly 95% of the reference cells under the documented ranking convention, not a 95% discovery probability.

EXAMPLE: there are 100 equal-area eligible test cells, including 10 held-out positives. Sort them by score, inspect the top 10 cells, and find 6 positives. Capture at 10% area is 6/10 = 60%. This means the ranking concentrates 60% of observed held-out positive cells into 10% of the search area in this example. It says nothing about how many new deposits are guaranteed.

The required evaluation compares our baseline, learned model and GA assessment map on a shared valid footprint, reporting AUC, capture at 5/10/20%, a curve, and failure analysis. Honest lower scores are preferable to inflated ones. The real metrics remain unknown.

### 11.7 Explanations, confidence, targets and the AI analyst

A cell explanation should say what drives its score in geological terms, what evidence is missing, and how the score is constructed. For logistic regression, contributions `w_i * x_i` add to the logit together with the intercept; they do not add directly to the sigmoid score. State the transformation. The baseline is multiplicative, not additive: expose each component and exact formula, or clearly explain the contribution method.

A **coverage flag** describes the completeness of input evidence. It is not automatically a calibrated confidence interval. **Uncertainty** is a separate concept: variability across models/folds/bootstrap runs, sensitivity to choices, measurement limitations and sparse positives. The brief treats more sophisticated per-cell uncertainty as a stretch goal; do not fake it.

A greenfield target is a high-scoring location sufficiently far from known deposits. After fitting and scoring, apply the distance threshold (e.g. 10 km) and minimum separation so that a cluster of adjacent high cells does not fill the whole target list. Report coordinates and reason, not a guarantee of mineral presence.

The AI analyst should not invent geology or produce SQL over raw files. It calls typed tools over the API, retrieves precomputed evidence, and answers in plain language. The brief requires a numeric groundedness checker that confirms numbers in answers are supported by tool outputs, including rounding, and an evaluation script for its ten acceptance questions. If the requested data does not exist, it says so. General geology must be labelled separately from dataset results.

---

## 12. Python libraries and tools: exactly which problem each solves

Do not try to learn every library before doing anything. Libraries are tools for different layers of this workflow. The existing `pyproject.toml` pins Python >=3.13 and the main discovery dependencies. Several future tools below are recommendations, not installed/implemented facts.

### 12.1 The data stack

| Tool / library | What it is | Why we need it here | Typical operation |
|---|---|---|---|
| `GDAL` / `gdalinfo` / `gdal_translate` | Low-level geospatial data engine and CLI programs | Understand and read `.gdb`, enumerate rasters, inspect metadata, export bounded TIFFs | `gdalinfo -json`, `gdal_translate -srcwin` |
| `OpenFileGDB` | GDAL format driver, not a separate Python ML library | Resolves a FileGDB directory into logical layers | `OpenFileGDB:"/path/file.gdb":D3_norm_int` |
| `OGR` / `ogrinfo` | GDAL's vector functionality and inspection tool | Inspect vector layers and geometry/fields | `ogrinfo -so` |
| `Rasterio` | Python interface for raster reading/writing | Read TIFF arrays, masks, transforms, windows, reproject/aggregate rasters | `open`, `read`, `Window`, `warp.reproject` |
| `Pyogrio` | GDAL/OGR-based vector file I/O | Efficiently read/write vector data into a GeoDataFrame | `list_layers`, `read_dataframe` |
| `GeoPandas` | Spatial DataFrame library, built on Pandas | Store vector geometry and CRS, spatial joins, polygon overlay, plotting | `read_file`, `to_crs`, `sjoin` |
| `Shapely` | Geometry operations | Build square polygons/points, calculate intersections, distance, containment | `box`, `Point`, `intersects`, `distance` |
| `PyProj` / PROJ | Coordinate reference system transformations | Transform lon/lat to metres and back correctly | `Transformer.from_crs` |
| `NumPy` | Efficient numerical arrays | Raster pixel arrays, masks, matrix operations, ML input | array slicing, valid means, `np.nan` |
| `Polars` | Fast typed tabular DataFrame engine | Filter Excel-derived rows, join per-cell features, aggregate labels, write Parquet | `filter`, `group_by`, `join`, `scan_parquet` |
| `PyArrow` / Apache Arrow | Columnar interchange and data types | Efficient conversion between Polars, Pandas, GeoPandas; Parquet I/O where needed | Arrow tables, Parquet |
| `openpyxl` | Excel XLSX parser | Read actual workbook sheets, mixed types and exact headers | `load_workbook(read_only=True)` |
| `Pandas` | General DataFrame library | Existing Excel parsing/GeoPandas boundary; not preferred for our normal transformations | `read_excel` only where justified |
| `zipfile`, `pathlib`, `json`, `csv`, `subprocess`, `tempfile` | Python standard library | Archive inventory, safe paths, manifests, GDAL commands, temporary window export | `ZipFile`, `Path.resolve`, `subprocess.run` |

Polars does not replace every GIS library. Use GeoPandas/Shapely for vector geometry, PyProj for CRS, Rasterio/GDAL for pixels, then convert the non-geometry attributes into Polars. This is why a Pandas object may appear at the GIS boundary even in a Polars-first project. Never duplicate geometry tables or convert a full 94-million-pixel raster into a giant DataFrame simply for convenience.

### 12.2 Modelling, plotting and reproducibility

| Library/tool | Role | Where used |
|---|---|---|
| `scikit-learn` | ML models and validation | `LogisticRegression`, `Pipeline`, `SimpleImputer`, `StandardScaler`, `GroupKFold`, `roc_auc_score` |
| `Matplotlib` | Static visualizations | Raster heatmaps, histograms, known deposit points, success-rate curves |
| `ipykernel` | Python kernel for notebooks | Execute teaching examples |
| `nbformat` / `nbclient` | Notebook JSON format and programmatic execution | Read/validate notebooks, execute from clean kernels and verify stored outputs |
| `uv` | Environment and dependency manager | `uv sync`, `uv run ...`; keep lockfile for reproducibility |
| `pytest` (proposed) | Automated tests | Grid alignment, label deduplication, NoData, feature leakage, exact scores |
| `psutil` or OS time utilities (optional) | Runtime/peak memory measurement | Verify resource constraints with actual hardware |

### 12.3 Product libraries (future, not required for learning right now)

| Library/tool | Problem solved |
|---|---|
| `FastAPI` | HTTP endpoints over the precomputed feature/score table |
| `Pydantic` | Typed input/output validation; errors and schemas |
| `Uvicorn` | Local ASGI API server |
| `Streamlit` with a map component, Leaflet or MapLibre | Map UI and interactive cell inspection; choose the simplest suitable one |
| GeoJSON / tiles / COG | Spatial formats for delivering map layers to the UI |
| LLM SDK with tool/function calling (chosen later) | Grounded analyst, tool schemas and reliable responses |
| Docker / Docker Compose | Reproducible local API and UI startup, required by brief |

These are not an excuse to spend the first days building frontend architecture. The first useful artifact is the real cell table. No GPU is needed for the proposed GIS and scikit-learn workflow. A free LLM provider or local option can be chosen later; API keys must stay out of Git.

### 12.4 Tiny recipes you can understand and run locally

These snippets are for learning. They use real names where verified, but were not executed in this review environment. Run inside the project with the actual raw files and your existing `uv` environment. Do not commit temporary data or full raw archives.

**A. Find original files and discover logical layers**

```bash
find data/raw -type d -name '*.gdb'
find data/raw -type f \( -iname '*.tif' -o -iname '*.shp' -o -iname '*.xlsx' \) | head -40
gdalinfo --version
GDB="$(realpath data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data.gdb)"
gdalinfo -json "$GDB"
```

The last command reports logical subdataset identifiers; the internal `a000...gdbtable` files are not your user-facing layer names.

**B. Read a real bounded raster window using the working interoperability approach**

```bash
GDB="$(realpath data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data.gdb)"
gdal_translate -of GTiff -srcwin 5120 4400 256 256 \
  "OpenFileGDB:\"${GDB}\":D3_norm_int" /tmp/d3_teaching_window.tif
```

```python
import rasterio
import matplotlib.pyplot as plt

with rasterio.open('/tmp/d3_teaching_window.tif') as ds:
    arr = ds.read(1, masked=True)
    print('CRS:', ds.crs, 'shape:', arr.shape)
    print('transform:', ds.transform, 'NoData:', ds.nodata)
    print('unmasked sample count:', arr.count())
    if arr.count():
        print('sample range:', arr.min(), arr.max())
    plt.imshow(arr, cmap='viridis')
    plt.colorbar(label='Stored criterion value (units not established)')
    plt.show()
```

The `-srcwin` command specifies x offset, y offset, width and height in original pixels. It extracts a small temporary GeoTIFF, not a full conversion. The saved notebook output for that window shows 337–404, not gold concentration. Always check actual mask semantics; bounded extraction alone is not proof that every original pixel is valid. If working directly on a supplied TIFF, Rasterio's `Window` can do a bounded read without the CLI export.

**C. Read the real polygon and project it**

```python
import geopandas as gpd
from pathlib import Path

path = Path('data/raw/TISA_IOCG_Prospectivity/IOCG_Prospectivity/'
            'TISA_Investigation_Area/TISA_Investigation_Area.shp')
area = gpd.read_file(path)
print(area.crs, area.total_bounds, area.columns.tolist())
assert area.crs is not None
projected = area.to_crs('EPSG:3577')
print(projected.total_bounds)
projected.boundary.plot()
```

This does not decide that the polygon is the correct final modelling footprint; it teaches how it is read and transformed.

**D. Construct one square and test a point (synthetic)**

```python
from shapely.geometry import Point, box

square = box(0, 0, 5000, 5000)
point = Point(1000, 2000)
print(square.area / 1_000_000)  # 25 square km if coordinates are metres
print(square.contains(point))   # True
```

**E. Check raster alignment before merging**

```python
# concept: compare metadata of two opened raster datasets a and b
same_grid = (a.crs == b.crs and a.transform == b.transform
             and a.width == b.width and a.height == b.height)
```

Even if `same_grid` is true, inspect masks, data types, semantics and provenance. If false, reproject/resample into the analysis grid, not just resize array dimensions.

**F. Read the final tabular data (synthetic sample in existing notebooks)**

```python
import polars as pl
lf = pl.scan_parquet('data/samples/synthetic_spatial_ml.parquet')
print(lf.collect_schema())
print(lf.head(5).collect())
```

This is the teaching sample, not a real mineral prospectivity dataset. Your future real file must be explicitly named and validated separately.

### 12.5 Why the laptop can still work with large files

A 5.29 GB dataset on disk does not mean 5.29 GB must sit in RAM. Raster windowed I/O, source tiles, compression, sequential processing and streaming/columnar tables keep working memory bounded. Keep only one raster or bounded window active at a time; use minimal temporary files and clean them up. Avoid spawning many workers on 8 GB. Record actual peak RAM and wall-clock time; the assignment's under-30-minute pipeline target is stated for a 16 GB laptop and is not yet demonstrated. The brief suggests 1–5 km cells; 5 km is a proposed memory-conscious first implementation, not a proven optimal resolution.

---

## 13. What your repository has already accomplished (and what it has not)

Review snapshot: commit `d07c52b`. The following are findings from saved notebook outputs and documentation, not a fresh run against the full raw dataset.

| Notebook | Learn this before moving on | Actual output/state |
|---|---|---|
| `0_basic.ipynb` | Coordinates, CRS, source metadata, Excel filtering, Parquet | Real label counts and bounded raster access |
| `1_geospatial_data_exploration.ipynb` | Real criterion raster, stored values, criteria evidence, label profile | `D3` 256×256 bounded read and plot, 29 candidate records |
| `2_spatial_grid_and_feature_engineering.ipynb` | Projection, geometry, spatial joins, IDs, table construction | Real candidate polygon + bounded, origin-aligned grid demo (342 intersecting cells); 400-row **synthetic** feature table, 20 positive-like cells, 390 covered rows |
| `3_mineral_prospectivity_model.ipynb` | Geometric mean, grouped CV, score/rank explanation | **Synthetic** only: fold-local AUCs 0.966 to 0.994; pooled OOF AUC 0.801 and 25% capture at 5/10/20% area are cross-fold score-comparability diagnostics. No real IOCG validation. |

The synthetic results demonstrate that predictions from separate fold models can have different numerical scales. Fold-local AUCs (0.966 to 0.994) are the teaching validation results; pooled OOF AUC 0.801 and pooled capture 0.25 are now labelled a cross-fold comparability diagnostic. They do not prove geological accuracy, especially because the synthetic labels were constructed from the same proxy columns. All four notebooks were re-executed without stored Python exceptions in the audit worktree; GDAL diagnostic text remains. The mask-only grid demonstration now snaps geometry and IDs to the same fixed origin, and the local explanation now selects a held-out row. See [validation guide](../../phases/p0/audit/SPATIAL_VALIDATION_GUIDE.md).

### 13.1 Status of the real work

| Work item | Status in reviewed snapshot |
|---|---|
| Readable raster metadata and bounded values | REAL, demonstrated |
| FileGDB direct Rasterio reads | Unsupported by that driver's build; use the working alternatives |
| Candidate study polygon | REAL, readable; final scope not confirmed |
| Datum of deposit workbook | UNKNOWN |
| Eligibility of individual criterion proxies | Pending provenance decision; current allowlist empty |
| Canonical raster representation | Proposed, not finalized |
| Actual unique positive cells | UNKNOWN |
| Actual merged feature table | Not built |
| Real baseline/ML scores, validation, ranked targets | Not built |
| API, interactive map and AI analyst | Not built |

The audit completed bounded datum and raster sensitivity checks but did not resolve the authoritative workbook datum, intended study mask or source-level feature independence. The focus-area polygon is stepped, not its bounding rectangle: 16 provisional IOCG records lie inside it, compared with 28 inside the input raster rectangle and 29 inside the broad brief bounds. These counts must not determine footprint choice. The FileGDB and TIFF `D3` grids differ in origin and dimensions, even though a bounded geospatially aligned 32 x 32 comparison matched every checked pixel. Valid zero scores exist, so do not fill missing pixels with zero. Review [scientific audit](../../phases/p0/audit/SCIENTIFIC_AUDIT.md) and [feature matrix](../../phases/p0/audit/FEATURE_ELIGIBILITY.md), then choose a footprint and canonical source based on scientific scope and coverage. If insufficient independent geological evidence remains, document the blocker rather than claim a real validated model.

### 13.2 What you should understand before approving implementation

1. Explain why a source raster is a matrix with coordinates, while a 5 km analysis cell is an aggregation unit we define.
2. Explain why 29 deposits may become fewer than 29 positive cells.
3. Explain why a raster's NoData value is different from an observed zero.
4. Explain which files contain inputs, labels, and prohibited assessment outputs.
5. Explain what score and rank mean, and what they cannot predict.
6. Explain why we use geographic blocks rather than random splits.

The next **implementation** milestone, once you are comfortable, is a real, reproducible, validated per-cell feature table with explicit provenance and coverage. You do not need to build the dashboard before this. Keep the original Phase 0/0.5 documentation intact; this knowledge source is complementary teaching material, not a replacement or authorization to change the project's scientific gates.

## 14. Quick dictionary: terms you may hear from the coding agent

The longer explanations are above. Use this section as a lookup index while reading code. Words like "sale", "marks" and "conical" in voice conversations likely referred to cell, mask and canonical; all three are explained in Chapter 6.

| Word | Meaning in one line |
|---|---|
| GA | Geoscience Australia, data publisher |
| TISA | Tennant Creek–Mount Isa regional assessment |
| IOCG | Iron oxide copper-gold deposit family |
| S/D/P/T | Source / driver / pathway / trap (deposition) |
| Mineral system | Geological ingredients and processes leading to mineralization |
| Prospectivity | Relative geological favorability for a chosen deposit family |
| Mappable proxy | Spatially representable indirect evidence of a process |
| Criterion | Rule/evidence concept used to represent a mineral system ingredient |
| Normalization | Transform values to a common scale; exact source encoding must be documented |
| Metadata | Information describing dataset structure, coordinates, units, origin, limitations |
| Provenance | Where a feature comes from and how it was derived |
| Eligibility / allowlist | Explicit approval of which independent features may enter the model |
| Raw data | Original supplied source, preserved unchanged |
| Derived data | Output of processing a source; not necessarily independent evidence |
| ETL | Extract, transform, load: our GIS-to-feature-table pipeline |
| Logical layer | Named map/table accessed through a GIS driver |
| Subdataset | Individually addressable dataset inside a container |
| Driver | Code supporting a particular file/database format |
| Raster | Georeferenced numerical pixel array |
| Vector | Points, lines, polygons with attributes |
| GeoTIFF | Georeferenced TIFF raster file |
| FileGDB | Esri File Geodatabase directory, a GIS data container |
| Shapefile | Multi-file vector format |
| CRS | System that gives meaning to coordinates |
| Datum | Earth's reference framework for coordinates |
| Projection | Transformation from curved Earth to flat coordinates |
| EPSG | Registry identifier for a coordinate reference system |
| Pixel | Smallest source raster element |
| Cell | Chosen analysis square, 5 km in proposed design |
| Cell ID | Primary key for one analysis cell |
| Grid origin | Fixed reference point from which all square boundaries/IDs are derived |
| Affine transform | Maps array row/column positions to coordinates |
| Resolution | Spacing/size of pixels or cells; distinguish source from analysis resolution |
| Bounding box / bbox | Coordinate rectangle surrounding a region |
| Footprint | Actual spatial region covered by a dataset or selected for analysis |
| Mask | Marks pixels/cells/regions as valid or included |
| NoData | Missing/outside/invalid observation indicator, not ordinary zero |
| Coverage | Extent/completeness of valid evidence |
| Canonical source | The chosen representation used consistently for processing |
| Spatial join | Associate objects by geometric relationships |
| Tabular join | Associate records by key columns, e.g. `cell_id` |
| Snap | Assign a point to a grid cell by a fixed convention |
| Deduplicate | Keep one positive row per cell, while auditing source deposits |
| Zonal statistics | Aggregate raster values within defined regions/polygons |
| Resampling | Translate source raster values to a different grid/resolution |
| Feature engineering | Derive model inputs from source evidence |
| Parquet | Efficient typed columnar file for tables |
| Positive-unlabelled | Known positives plus records not established as negatives |
| Background / pseudo-negative | Unlabelled cells sampled/used as comparison for model fitting |
| Baseline | Transparent reference method against which ML is compared |
| Geometric mean | Product-based averaging of component scores |
| Spatial autocorrelation | Nearby geographical observations tend to be similar |
| Block ID | ID grouping cells in a larger spatial validation region |
| Cross-validation (CV) | Repeated train/test evaluation across disjoint subsets |
| OOF | Out-of-fold predictions from held-out data |
| Leakage | Unfair use of information not available or permitted at prediction/test time |
| AUC | Ranking discrimination between observed classes |
| Capture rate | Share of held-out positives falling in highest-ranked area fraction |
| Percentile | Relative position in score distribution |
| Calibration | Whether predicted probabilities agree with observed event frequency; not established here |
| Explanation / attribution | Why a model produced a score, using its actual features/formula |
| Groundedness | AI responses supported by supplied tool/data evidence |
| API | Interface that returns scores/evidence to other application parts |
| Manifest | Small machine-readable record of source, settings, outputs and status |

### 14.1 Self-test (try before reading answers)

1. Why do we use `cell_id` rather than deposit name as our training-row key?
2. If two known deposits fall in a single cell, how many observed positive cells does it create?
3. Does a cell with no known deposit mean no deposit exists?
4. If `D3_norm_int` has value 404, is that 404 grams of gold?
5. Is the supplied `IOCG_Final` raster a valid training feature?
6. Why are there thousands of small raster pixels per analysis cell?
7. Can we use `gdal_translate` to read a small part instead of materializing a full raster?
8. What does a 75/100 prospectivity score mean? What does it not mean?
9. Why is the GeoTIFF source not an additional independent feature if it represents the same GDB layer?
10. Why would a geologist care about capture at 10% area?
11. Why do we need PyProj, Shapely and Rasterio even though we use Polars?
12. Does the synthetic notebook's AUC tell us how well the real IOCG model works?

**Answers:** (1) each geography cell needs a stable key shared by all layers. (2) one. (3) no, it is unlabelled. (4) no, it is a stored derived criterion value with units/scaling not established. (5) no, comparison only. (6) source resolution is much finer than the 5 km grid. (7) yes, a bounded source window. (8) relative rank/favorability, not a calibrated discovery probability or ore grade. (9) it is another encoding of the same evidence. (10) it measures concentration of known positives into a limited exploration area. (11) coordinate transformation, vector geometry and raster access are spatial problems, not ordinary DataFrame joins. (12) no; it teaches the mechanics only.

---

## 15. Sources, where to look next, and optional samples

### 15.1 Exact source records used for this guide

- **[R1] GeoMine Take-Home Brief**, supplied PDF, pp. 1–10. Problem and concepts pp. 1–3; six parts pp. 4–6; leakage rules and deliverables p. 7; evaluation/plan p. 8; analyst questions p. 9; FAQ and attribution p. 10.
- **[R2] GeoMine AI/ML Engineer job description**, supplied PDF, pp. 1–3. Context on the intended production role; the take-home brief controls this assignment's deliverables.
- **[R3] Repository snapshot** `geomine-phase0-review(1).zip`, [commit d07c52b](https://github.com/Rudra-G-23/geomine-iocg-prospectivity/commit/d07c52befdeffbf1d62535eebc1b8adfde66edeb). Actual files reopened: `docs/data/docs/1_DATA_DICTONARY.md`, `2_DATA_INTRO.md`, `3_NEXT_STEP.md`; `docs/data/archive/layer_inventory.csv`, `field_inventory.csv`, `file_inventory.csv`, `inventory.json`; `.agents/context/GOAL.md`, `WORK_LOG.md`; four notebooks and `pyproject.toml`. Raw criteria workbook/DOCX and full rasters were not included in this ZIP, so their details are based on the repository's inspection evidence, not a new direct inspection.
- **[R4] Original deposit workbook**, supplied `149917_01_1.xlsx`, `Australia` and `References` worksheets. Directly opened using OpenPyXL to check actual headers and IOCG sample records. Raw stored coordinates are quoted without asserting a datum.

### 15.2 Official data and further reading

- **[S1] GA original 2019 dataset:** [catalogue 130587](https://pid.geoscience.gov.au/dataset/ga/130587), [research metadata](https://researchdata.edu.au/iron-oxide-copper-geospatial-data/3440193), [download ZIP](https://d28rz98at9flks.cloudfront.net/130587/130587_00_1.zip).
- **[S2] GA deposit catalogue:** [catalogue 149917](https://pid.geoscience.gov.au/dataset/ga/149917), [2024 Appendix A Excel download](https://d28rz98at9flks.cloudfront.net/149917/149917_01_1.xlsx). Use the compilation report and Appendix C for the detailed classification, not just substring matching.
- **[S3] Skirrow et al., 2019:** [Mapping iron oxide Cu-Au (IOCG) mineral potential in Australia using a knowledge-driven mineral systems-based approach](https://doi.org/10.1016/j.oregeorev.2019.103011). Original geological methodology; includes treatment of Tennant Creek-style deposits within the IOCG family.
- **[S4] GA:** [Using geophysics for mineral exploration](https://www.ga.gov.au/scientific-topics/minerals/mineral-exploration). General geology, geophysics and mineral systems context.
- **[S5] Webb & Rowston:** [The Geophysics of the Ernest Henry Cu-Au Deposit (N.W.) Qld](https://doi.org/10.1071/EG995051). Ernest Henry geological/geophysical context; historical resource numbers are not used in this guide.
- **[S6] University of Adelaide:** [Geological characteristics of the Ernie Junior IOCG orebody, Mount Isa Inlier](https://digital.library.adelaide.edu.au/items/b23d1fc5-8b53-4f00-a32b-73d8415447d0). Background on Ernest Henry-style host rocks, alteration and mineralization.
- **[S7] GA:** [Geocentric Datum of Australia 2020](https://www.ga.gov.au/scientific-topics/positioning-navigation/positioning-australia/geodesy/datums-projections/gda2020). Datum differences; does not establish the workbook datum.
- **[S8] GDAL:** [OpenFileGDB raster driver](https://gdal.org/en/stable/drivers/raster/openfilegdb.html). Format, subdataset connection syntax and mask options.
- **[S9] GA 2024 compilation report:** [Record 2024/61](https://d28rz98at9flks.cloudfront.net/149917/149917_00_0.pdf). Appendix descriptions; no workbook coordinate datum found in its extractable text.
- **[S10] Phase 0 audit:** [scientific audit](../../phases/p0/audit/SCIENTIFIC_AUDIT.md), [eligibility matrix](../../phases/p0/audit/FEATURE_ELIGIBILITY.md), [validation guide](../../phases/p0/audit/SPATIAL_VALIDATION_GUIDE.md). Local evidence and decisions, 2026-12-02.

Software references for when you start implementing: [Rasterio windowed reading](https://rasterio.readthedocs.io/en/stable/topics/windowed-rw.html), [GeoPandas](https://geopandas.org/en/stable/), [PyProj](https://pyproj4.github.io/pyproj/stable/), [Shapely](https://shapely.readthedocs.io/), [Polars](https://docs.pola.rs/), [scikit-learn GroupKFold](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.GroupKFold.html). These are learning resources, not evidence that code in this guide has been run.

### 15.3 What to share only if you want more exact layer-by-layer explanations

You do **not** need to upload the 5 GB data. This guide covers the actual known files, layer families and labels. The missing pieces for an exact per-criterion geological dictionary and real pixel-level walk-through are small:

- `IOCG Assessment Criteria Table.xlsx` (~19 KB according to inventory). This would let us explain every individual S/D/P/T subcriterion, parent source, transformation and weight directly, rather than guessing from filenames.
- `Metadata Statement180920.docx`. This would let us read the source definitions and assessment modes directly.
- A 256×256 `D3_norm_int` GeoTIFF window generated by the command in Chapter 12, plus `gdalinfo -json` output, or a small numerical pixel dump and validity mask. This would let us inspect the actual pixels together and calculate real sample statistics. Any raw sample should preserve CRS, affine transform, pixel type, NoData and source-window coordinates.

The actual 5 GB dataset remains local. Keep the source data unchanged. This knowledge document is `docs/data/docs/0_KNOWLEDGE_SOURCE.md`; update verified facts as the real implementation advances. Do not use this document's teaching numbers as model evidence.

**Attribution required by the assignment:** Contains data from Geoscience Australia, licensed under CC BY 4.0.

## Phase 1A verification update (2026-12-02)

See [final verification](../../phases/p1/phase-a2/docs/PHASE1A_FINAL_REPORT.md). A polygon is not its bounding rectangle: all ten Ernest Henry candidates have input coverage but fall outside the stepped supplied boundary. Valid zero is not NoData and is not proof that a mineral-system ingredient is absent. Multiplying incomplete proxies creates a zero veto. Four adjacent positive blocks do not provide four independent regions. Stored fine pixels do not establish effective source resolution. D2b is minor mafic rocks / 10 km; D2c is abundant mafic rocks / 30 km, corrected against the original workbook. Expert final maps are stored separately and excluded from training.


## Phase 1B authorization update (2026-12-03)

The reviewer permits geological input/proxy rasters and requests the full input-raster study area. Historical approval gates in this teaching guide are superseded by [the scientific decision record](../../phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md). GA component/final maps remain comparison-only. Missing values remain distinct from genuine zeros. The geometric baseline tests whether the four chosen proxies jointly respond; a zero proxy veto is a limitation of the proxy model, not proof that mineralization is impossible. Spatially held-out logistic scores rank known positives against unlabelled cells and are not discovery probabilities. See the Phase 1B report for executed results when available.
# Phase 1B.5 learning note (2026-12-04)

VERIFIED_LOCAL: a zero normalized criterion response means the criterion threshold did not respond, not that an entire mineral-system ingredient is absent. T1b1 is zero in 29,233 of 30,380 cells. A complementary hematite criterion can reduce geometric-baseline vetoes, but shared inversion sources can be correlated. The Phase B3 experiment uses a within-component maximum and a four-component geometric mean; see `docs/phases/p1/phase-b3/MODEL_IMPROVEMENT_REPORT.md`. Expanded logistic regression remained unstable across west-east spatial tests. Its logits and the selected geological baseline are relative rankings, not deposit probabilities. The same positive cells informed exploratory improvement, so new held-out metrics are not an independent final test.

## Phase 2 serving update (2026-12-04)

VERIFIED_LOCAL: the owner selected the expanded geological baseline E2 for the prototype API. Its eight input criteria are stored on a 0 to 1000 scale. Each of source, energy, pathway and deposition takes the larger of its two criterion values divided by 1000. The score is 100 times the fourth root of the product of the four components. This is a deterministic geological ranking with no fitted intercept or probability calibration. The selected artifact is `data/processed/phase-b3/phase_b3_cells.parquet`; the feature configuration and manifest are under `docs/phases/p1/phase-b3/`. See [the explanation contract](../../phases/p2/EXPLANATION_ENGINE.md) for tie behavior, zero interpretation and limitations. The Phase 2 API and map handoff are documented under `docs/phases/p2/`. The full dashboard and grounded AI analyst are later work.
