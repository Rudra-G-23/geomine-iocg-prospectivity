# GeoMine — dataset and product guide

**Prepared:** 2 December 2026 | **Track recommendation:** AI/ML | **Status:** public metadata and supplied workbook inspected; extracted main geodatabase still needs local inventory.

## 1. What we are building

An exploration decision-support prototype for iron oxide copper-gold (IOCG) deposits in the Tennant Creek–Mount Isa region of northern Australia. It ranks equal-area cells, shows the geological evidence behind scores, measures performance on geographically held-out known deposits, and answers grounded questions via an API. A score is a relative ranking, not a discovery probability, reserve estimate or proof of ore. The map is the user interface, not the whole project.

Six required components (brief pp. 4–6): (A) reproducible feature/label pipeline, (B) transparent baseline and data-driven model, (C) cell-level explanations and coverage, (D) typed API, (E) map with deposit overlay, selectable component layers and target list, (F) tool-calling AI analyst with number verification and ten-question evaluation.

## 2. Source manifest and verification status

| Source | Publisher | Format | Role | Verification |
|---|---|---|---|---|
| `130587_00_1.zip` | Geoscience Australia (GA), Murr et al., September 2019 | ZIP containing Esri File Geodatabase (.gdb), advertised 98 MB | Input and proxy layers; GA expert maps for comparison | Catalogue metadata and assignment verified; archive contents not directly inspected |
| `149917_01_1.xlsx` | GA, 2024 major Australian mineral deposits compilation, Appendix A | Excel workbook | Known deposit labels | Actual supplied workbook inspected |
| Appendix C | GA deposit classification | Companion documentation | Validate classification and any broader IOCG inclusion criteria | Not inspected; obtain from GA compilation catalogue |
| IOCG assessment criteria table | GA main dataset documentation | Metadata/criteria documentation | Understand layer definitions, preprocessing and scientific weighting | Existence confirmed from catalogue; contents not inspected |

### Dataset Download link  
Download main: https://d28rz98at9flks.cloudfront.net/130587/130587_00_1.zip

Download labels: https://d28rz98at9flks.cloudfront.net/149917/149917_01_1.xlsx

Catalogue: https://pid.geoscience.gov.au/dataset/ga/130587 ; https://researchdata.edu.au/iron-oxide-copper-geospatial-data/3440193 ; DOI https://doi.org/10.26186/5D6C90EBB0AE9

Label catalogue: https://pid.geoscience.gov.au/dataset/ga/149917 ; 2024 compilation listed at https://www.ga.gov.au/scientific-topics/resourcing-australias-prosperity/data-and-publications and https://www.ga.gov.au/data-pubs/library/legacy-publications/records/digitised-records-2020s (Record 2024/61).

Required README and app footer attribution: **Contains data from Geoscience Australia, licensed under CC BY 4.0.**

## 3. What is a File Geodatabase?

A `.gdb` is a directory interpreted as one GIS database, containing vector feature classes (points, lines, polygons with columns), rasters (georeferenced pixel grids) and tables. Internal files such as `.gdbtable`, `.gdbtablx`, `.gdbindexes`, `.spx` are implementation details, not separate feature datasets; check presence and exact names locally. Do not rename or individually parse them; use the directory with GDAL OpenFileGDB and keep it intact.

Advertised archive ~98 MB compressed. User reports ~5 GB extracted; unverified. Disk size ≠ RAM needed; raster-heavy archives expand. Exact compression ratio must come from ZIP inventory, not assumption.

The public catalogue documents two GA assessments, both produced by weighting evidence for the four mineral-system components: a comprehensive assessment (benefits from exposed, well-mapped geology) and a consistently mapped assessment (largely geophysics, reduces coverage bias). The GA component and final maps are comparison baselines only under the brief's leakage rules; never use them to train a model or construct labels. Raw and eligible proxy layers are permitted, subject to provenance checks. No deposit-derived model features.

### Geographic coverage

Catalogue bounding box (GDA94, EPSG:4283): west 130.2539, east 142.1191, south -22.5531, north -13.1116. Longitude is x; latitude is y. Confirm actual valid analysis mask and each layer's CRS/extent locally. Use EPSG:3577 (GDA94 / Australian Albers, metres) for equal-area grid and distances; EPSG:4326 for display/API coordinates with explicit transforms. Verify the label workbook's coordinate datum from documentation rather than silently assuming it matches the main dataset.

### Scientific evidence and feature candidates

Evidence families and candidate engineered features, **not confirmed exact geodatabase layer names**. Original methodology sources source, energy, fluid pathways and deposition criteria (Skirrow et al. 2019, Table 2 and Appendix A); brief gives candidate examples below.

| Component | Geological question | Example input/proxy | Candidate feature |
|---|---|---|---|
| Source | What supplied metal-bearing fluids? | Rock/lithology map or eligible geochemical proxy | Favourable rock fraction or proxy value |
| Energy | What drove fluid movement? | Evidence of geological heat/magmatic/tectonic events | Documented energy proxy, normalized |
| Pathway | Where could fluids flow? | Major faults, crustal boundaries | Distance to fault in metres; proximity score |
| Deposition | Where might metals accumulate? | Gravity, magnetic and alteration proxies; geological traps | Raster mean/gradient or favourable proxy score |

Assign each layer to a component using its criteria-table metadata, not filename alone. Physical signals are ambiguous (magnetics reflects many rock types, not just ore). Do not treat missing coverage as unfavourable without justification. Keep a coverage mask and feature-level provenance.

Scientific methodology: https://doi.org/10.1016/j.oregeorev.2019.103011

GA focus-area overview and actual expert map: https://www.eftf.ga.gov.au/tennant-creek-mt-isa-focus-area

Public map services (catalogue listed, not queried successfully here): https://services.ga.gov.au/gis/mineral-potential/tisa/wms ; https://services.ga.gov.au/gis/mineral-potential/tisa/wcs ; https://services.ga.gov.au/gis/mineral-potential/tisa/gwc/service/wmts . For exploration, not a replacement for prescribed downloads. WMS rendered map ≠ original numeric raster data.

## 4. Actual workbook analysis

`Australia` sheet: 306 columns, 1,094 named records (declared row extent includes additional blank/formatted rows). `References`: 1,862 reference rows. Key exact header names:

- `Deposit`, `Principal deposit environment`, `Principal deposit group`, `Principal deposit type`, `ENO`, `MINLOCNO`, `State`, `Longitude`, `Latitude`, `District`, `Province`, `Subprovince`, `Zone`.
- `Deposit type 1`, `Deposit type 2`, `Deposit type 3` (multiple mineralisation events), `Age 1 (Ma)`, `Tonnage (Mt)`, `Major/co-products`, `Host rock 1 - lithology`.

Initial counts from supplied workbook (named records, numeric coordinates, inclusive catalogue bounding box):

| Filter | Records remaining |
|---|---:|
| Named rows | 1094 |
| Numeric longitude and latitude | 1069 |
| Within catalogue bounding box | 178 |
| `Principal deposit group` exactly equals `Iron oxide copper-gold` | 29 |
| Within that group: `Tennant Creek-type copper-gold` | 19 |
| Within that group: `Ernest Henry-type copper-gold` | 10 |

Last two rows partition the 29 candidates. A substring search for `IOCG` or `iron oxide` in the principal type column alone would miss these categories. NOT final positive-cell counts. Verify Appendix C, any additional relevant occurrence layers, coordinate datum, study mask, coverage, and deduplicate by cell ID. Missing coordinates excluded, not imputed. Log each step and decisions. Remaining cells are unlabelled, not confirmed negatives. Do not use deposit tonnage, type, age, name or distance to known deposits as cell model features. The deposit-distance field may be used after scoring to select greenfield targets, never as a predictive feature.

Reproduce preliminary counts:

```python
import pandas as pd
p = pd.read_excel('data/raw/149917_01_1.xlsx', sheet_name='Australia')
p = p[p['Deposit'].notna()].copy()
print('named', len(p))
for k in ['Longitude', 'Latitude']:
    p[k] = pd.to_numeric(p[k], errors='coerce')
p = p.dropna(subset=['Longitude','Latitude'])
print('coordinates', len(p))
p = p[p.Longitude.between(130.2539,142.1191) & p.Latitude.between(-22.5531,-13.1116)]
print('bbox',len(p))
p = p[p['Principal deposit group'].eq('Iron oxide copper-gold')]
print('candidate IOCG',len(p))
print(p['Principal deposit type'].value_counts())
```

## 5. Local inventory: first task (do not upload 5 GB)

Run from project root in WSL/Linux; adjust paths. GDAL >= 3.7 with OpenFileGDB raster support needed; 3.8+ supports older FileGDB raster versions. Use a consistent environment (recent conda-forge/micromamba with GDAL/PROJ); inspect actual version first. No paid ArcGIS license. Do not commit large raw datasets; share text/JSON inventory outputs instead of the full database.

**GDAL not installed in WSL or not in `PATH`?** Install and verify (Ubuntu/WSL; GDAL 3.7+ needed because the dataset contains Esri File Geodatabase raster layers):

```bash
sudo apt update
sudo apt install -y gdal-bin libgdal-dev
gdalinfo --version
ogrinfo --version
```

| WSL Ubuntu version | Default GDAL | Suitable? |
| --- | --- | --- |
| 22.04 | 3.4.1 | No |
| 24.04 | 3.8.4 | Yes |
| 26.04 | 3.12.2 | Yes |

If GDAL < 3.7, use a newer installation method. **Do not install GDAL through `uv add gdal` yet.** Python bindings require compatible native GDAL libraries; verify system installation first.

**Locate dataset / output to send:** `find . -type d -iname "*.gdb"` ; plus `cat /etc/os-release` ; `gdalinfo --version`. Check OS version, GDAL version and `.gdb` location before proceeding.

```bash
mkdir -p data/raw data/inventory data/processed
# Set paths to the downloaded ZIP and extracted directory.
ZIP=data/raw/130587_00_1.zip
EXTRACTED=data/raw
python -m zipfile -l "$ZIP" > data/inventory/archive_files.txt
python - "$ZIP" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    entries = z.infolist()
    print('entries:', len(entries))
    print('compressed bytes:', sum(x.compress_size for x in entries))
    print('uncompressed bytes:', sum(x.file_size for x in entries))
PY
find "$EXTRACTED" -type d -iname '*.gdb' -print
gdalinfo --version
gdalinfo --formats | grep -i OpenFileGDB
ogrinfo --formats | grep -i OpenFileGDB
```

For **each** `.gdb`, set `GDB` to actual directory. Metadata-only commands; no feature/pixel dumps; unique output filenames for multiple databases:

```bash
GDB='data/raw/REPLACE_WITH_ACTUAL_NAME.gdb'
# List vector feature classes and geometry types.
ogrinfo -ro "$GDB" > data/inventory/vector_layers.txt 2> data/inventory/vector_errors.log
# Detailed schema, counts, CRS and extents; no individual geometries.
ogrinfo -ro -al -so -json "$GDB" > data/inventory/vector_metadata.json 2>> data/inventory/vector_errors.log
# List raster subdatasets, or describe a single raster.
gdalinfo -json "$GDB" > data/inventory/raster_index.json 2> data/inventory/raster_errors.log
```

If raster subdatasets exist, read `metadata.SUBDATASETS` keys ending `_NAME` in raster_index.json; pass each connection string verbatim to `gdalinfo -json`, one at a time, recording width, height, bands, data types, CRS, geotransform/pixel resolution, extent, NoData, overviews. Example syntax (placeholder only):

```bash
gdalinfo -json 'OpenFileGDB:"data/raw/REPLACE_WITH_ACTUAL_NAME.gdb":REPLACE_WITH_ACTUAL_RASTER_NAME'
```

On GDAL errors, keep error logs, check driver/version, record unreadable layers as the brief permits. A layer listing is not proof it can be decoded. Avoid `-stats` or full-resolution `read()` in first pass. Do not interpret an empty raster index as no rasters. Review accompanying README/criteria metadata before classification. QGIS optional (modern version, compatible GDAL).

GDAL documentation: https://gdal.org/en/stable/drivers/raster/openfilegdb.html ; https://gdal.org/en/stable/drivers/vector/openfilegdb.html ; https://gdal.org/en/stable/programs/ogrinfo.html

### Inventory schema to fill

One row per logical dataset or layer: source_path, layer_name, type (raster/vector/table), geometry_type, field_names, feature_count, native_crs, bounds, raster_width_height, pixel_size, units, nodata, coverage, scientific_component, role (input/proxy/GA_baseline/labels/metadata/excluded), leakage_review, read_status, error. Leave unknown fields unknown. Store complete inventory artifact; summarize in REPORT.md (4 pages max per brief).

## 6. From geodata to ML features on an 8 GB laptop

**Recommended initial grid:** 5 km square cells in EPSG:3577. Approx. cell count using brief's 1,250 × 1,050 km rectangular area: 52,500 at 5 km, 328,125 at 2 km; actual count differs by projected extent and mask. 5 km cell = 25 km²; coarse cells trade local detail for speed/memory. Repeat at 2 km if performance/resolution permit. Recommendation, not hardware benchmark or employer approval.

Read one layer at a time. Use Rasterio windows or WarpedVRT/warp to analysis grid with bounded memory; nearest-neighbour for categories, appropriate aggregation/resampling for continuous. Reproject vectors before metric distances; spatially index or rasterize distance transforms where justified; avoid cross-joining every cell with every polygon. Persist each feature to Parquet or aligned raster with matching cell IDs, transform and mask. float32 where appropriate; preserve missing indicators. Limit workers and GDAL cache; avoid massive geometry or loading complete `.gdb`; keep intermediates on disk; track peak RAM, disk, runtime. 16 GB / 30-minute reference is assignment target only, not a claim about your machine.

Illustrative per-cell schema (not actual measured values):

| cell_id | fault_dist_m | magnetic_mean | gravity_mean | source_proxy | energy_proxy | observed_label | coverage |
|---|---:|---:|---:|---:|---:|---|---|
| c_001 | 3000 | 120 | 8.2 | 0.8 | 0.6 | positive | adequate |
| c_002 | 17000 | 65 | 3.1 | 0.3 | 0.5 | unlabelled | adequate |
| c_003 | 9000 | missing | 4.5 | 0.7 | 0.4 | unlabelled | thin |

## 7. Model, evaluation and explanations

**Baseline:** choose defensible non-leaky proxy transformations to four scores in [0,1]; combine with weighted geometric mean `score = 100 * product(component_i ** weight_i)`, weights nonnegative, sum to 1. Equal weights are a starting hypothesis only. Document missing-data policy; genuine zero and unknown differ. For positive components, log-score decomposition is exact (`log(score/100) = sum(weight_i * log(component_i))`); explain contributions vs final score; test reconstruction with explicit zero handling. A tested exact additive attribution in score space is also allowed. Never present components as adding to the geometric mean.

**Data-driven model:** regularized logistic regression on positives vs sampled unlabelled cells (weak labels, not verified negatives); compare multiple seeded background draws; optional PU bagging or constrained gradient boosting. Output rank scores, not probabilities; don't interpret as true deposit probabilities. Few positives make complex models unreliable. Fit preprocessing/tuning on training blocks only. Split into >=50 km geographic blocks; choose folds with positive support where feasible; report missing/unstable folds. Evaluate both models and GA maps on common held-out cells and area masks; GA is expert comparison that may already know historical deposits, not independently trained on your folds. Report observed-label AUC, capture at 5/10/20% area, success-rate curve, positive counts, failure analysis. AUC is against unlabelled/background, not verified absence. No claim of discovering a new deposit.

**Per scored cell:** score, percentile, four components, faithful attribution, three grounded drivers, coverage flags, model version. Use spatial separation and min distance from known deposits for top 10 greenfield targets. Make low data coverage visible.

## 8. Product interface and architecture

```mermaid
flowchart LR
    A[GA input and eligible proxies] --> B[Grid and features]
    C[Deposit workbook] --> D[Grid labels]
    B --> E[Transparent baseline and ML]
    D --> E
    E --> F[Spatial validation]
    G[GA expert maps] --> F
    E --> H[Stored scores and explanations]
    F --> I[API]
    H --> I
    I --> J[Interactive map]
    I <--> K[Grounded analyst]
```

**Suggested stack:** Python + GDAL/Rasterio/Pyogrio + NumPy/Parquet + scikit-learn + FastAPI/Pydantic + Streamlit/Leaflet map. No complex frontend or GPU. **API (brief):** GET /health, /meta, /cell, /explain, /targets, /layers/... ; POST /ask. Map and assistant use API, not independent direct database access. Render raster/tiles, not hundreds of thousands of individual polygons. **Map:** score colour scale, known deposits, clicked-cell explanation, four component toggles, ranked targets, validation curve + metrics display. **Analyst:** answers only from API results; numbers verified against tool outputs (rounding allowed); unsupported questions refused; provider failure must not disable map; evaluate all ten questions from brief p. 9.

## 9. Day 1 checklist and delivery

- [ ] Check raw ZIP size/hash and expanded size; list files without loading all content.
- [ ] Confirm GDAL OpenFileGDB vector and raster support.
- [ ] Inventory every logical layer, read errors, accompanying documentation.
- [ ] Categorize layers as eligible input/proxy, GA expert comparison, label or metadata; investigate ambiguity.
- [ ] Confirm CRS, valid study mask, grid resolution, label coordinate datum.
- [ ] Reproduce 29 candidate IOCG rows; verify classification; map to unique cells; log counts.
- [ ] Plot quick-look coverage and deposits; decide features for four components.

Then brief sequence: day 2 features + transparent baseline; day 3 data-driven model + spatial validation; day 4 explanations + API; day 5 map; day 6 grounded analyst + evaluation; day 7 clean clone + demo. Deliver repo, README, single-command pipeline, Dockerfile + compose, REPORT.md (max 4 pages), eval/, AI_USAGE.md, unlisted <=5-minute video. Disclose AI usage. Keep credentials and data out of Git. Follow invitation deadline and submission channel.

## 10. Limitations / unresolved checks

Research and engineering guide, not a completed assignment nor inventory of actual `.gdb` layer names. Official ZIP could not be fetched here (DNS/download unavailable): exact expanded size, filenames, number of raster/vector layers, schema and native resolutions unknown. Source catalogue + methodology references establish intended contents, not byte-level inspection. Appendix C not read. Local inventory commands proposed and syntax checked against GDAL documentation, not executed on absent archive. 8 GB plan requires local profiling. UI preview and example features/scores are synthetic; do not report as scientific results.

Primary requirements: supplied `GeoMine_Take-Home_Brief.pdf`, pp. 1–10, especially pp. 2–7 and 9; `GeoMine_JD_AI-ML_Engineer.pdf`, pp. 1–3. Workbook statistics: supplied `149917_01_1.xlsx`.
