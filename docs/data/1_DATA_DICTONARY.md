# GeoMine data dictionary

Status: Phase 0 local inventory, generated 2026-12-02. Local observations are labelled `VERIFIED_LOCAL`; catalogue and methodology claims in the earlier guide remain `VERIFIED_SOURCE` only where cited there. This document does not approve a production feature set.

## Inputs and storage

| Source | Relative path | Local fact | Role |
| --- | --- | --- | --- |
| GA assessment archive | `data/raw/zip/130587_00_1.zip` | 1,008 ZIP members, 102,321,657 bytes on disk | Preserve as received |
| Extracted assessment | `data/raw/TISA_IOCG_Prospectivity/` | 4.8 GB on disk, including two File Geodatabases, criteria workbook and DOCX statement | Evidence and comparison maps |
| Deposit catalogue | `data/raw/149917_01_1.xlsx` | 1,052,874 bytes | Label source only |
| Criteria table | `data/raw/TISA_IOCG_Prospectivity/IOCG Assessment Criteria Table.xlsx` | 19,392 bytes, one populated sheet | Provenance and interpretation |

The archive members total 5,293,311,299 uncompressed bytes and 102,291,621 compressed bytes. The apparent difference between archive and extracted sizes is normal ZIP compression plus filesystem allocation. `file_inventory.csv` is the authoritative per-member inventory.

An Esri File Geodatabase is a directory-level database. Its `.gdbtable` files hold physical tables or raster tile storage; `.gdbtablx`, `.gdbindexes`, `.atx` and `.spx` support lookup/indexing; `.cdf` can hold compressed data. They are not individually named logical layers. A GIS driver resolves the directory into logical rasters, feature classes and tables. Do not rename or manipulate any internal member.

## Logical raster inventory

`scripts/inspect_data.py` used GDAL 3.12.2 and `gdalinfo -json` only. It found 32 `IOCG_Input_Data` raster subdatasets and 10 `IOCG_Prospectivity` raster subdatasets. Every readable input raster has 10,464 columns by 9,006 rows, Int32 pixels, a 0.0008333333333468 degree grid, GDA94 / EPSG:4283, and the approximately 132.79468 to 141.51468 E, -21.69049 to -14.18549 N rectangular raster extent. Pixel values, units, valid coverage and NoData semantics are not documented in GDAL metadata. No full raster values or statistics were read.

The assessment outputs have the same grid. `IOCG_Final` is Float32 and declares NoData `3.4e+38`. It and the named component maps are GA expert outputs. They are comparison-only: never features or labels.

The complete logical IDs, dimensions, extents, types, driver warnings and access results are in `layer_inventory.csv` and `inventory.json`. A portable open pattern is:

```sh
gdalinfo -json 'OpenFileGDB:"data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data.gdb":D3_norm_int'
```

### Criteria-table provenance

`TISA IOCG ASSESSMENT` in the local criteria workbook maps the code families to mineral-system components. The following is `VERIFIED_LOCAL` metadata, not permission to fit the GA's pre-normalised evidence maps into a new model:

| Codes present locally | Component | Example documented criterion | Current status |
| --- | --- | --- | --- |
| `S1b`, `S2`, `S3a`, `S3b`, `S4`, `S5`, `S6` | Source | evaporites, igneous and Fe-rich sources | Excluded pending value/coverage review |
| `D1a`-`D1c`, `D2a`-`D2d`, `D3` | Energy / drivers | felsic or mafic heat sources | Excluded pending value/coverage review |
| `P1`, `P2a`, `P2b`, `P3`, `P4` | Pathway | faults, crustal boundaries or conductivity | Excluded pending value/coverage review |
| `T1a`, `T1b1`-`T1b4`, `T1c1`-`T1c4`, `T2`, `T3` | Deposition | Fe redox, hematite/magnetite, potassic alteration | Excluded pending value/coverage review |

The `Blank_raster` layer is an Int8 same-grid raster. Its purpose is not defined by the criteria table, so it is not yet a valid coverage or study-mask layer. `TISA_Investigation_Area` appears in a driver warning but its CDF encoding cannot be decoded by this OpenFileGDB build. It is `EXCLUDED_PENDING_READ`; a FileGDB-capable reader is needed before it can validate the study footprint.

## Deposit workbook

The `Australia` worksheet has 306 non-empty column headers and 1,098 physical rows. Of the 1,097 rows after the header, 1,094 have a `Deposit` value and 1,069 have numeric `Longitude` and `Latitude`. The workbook is a ZIP-based OOXML spreadsheet; sheets, cells and shared strings are stored as XML inside the `.xlsx` container.

The filter below is reproducible from the supplied worksheet and the brief bounds only:

| Step | Count | Status |
| --- | ---: | --- |
| Named deposit records | 1,094 | VERIFIED_LOCAL |
| Numeric longitude and latitude | 1,069 | VERIFIED_LOCAL |
| Within 130.25..142.12 E and -22.55..-13.11 N | 178 | VERIFIED_LOCAL |
| Exact `Principal deposit group = Iron oxide copper-gold` | 29 | VERIFIED_LOCAL |
| Tennant Creek-type | 19 | VERIFIED_LOCAL |
| Ernest Henry-type | 10 | VERIFIED_LOCAL |
| In valid assessment footprint | unknown | Blocked on readable mask |
| Unique 5 km EPSG:3577 positive cells | unknown | Requires datum confirmation, mask and grid snap |

`Deposit`, `ENO`, coordinates, group and type identify or describe labels and must never become predictors. All non-positive cells are unlabelled, not negatives. The workbook's coordinate datum is not established in this pass, so do not silently assign GDA94 or WGS84.

`References` has 1,862 physical rows and one header; `TISA IOCG ASSESSMENT` contains the local criteria table. The exact original spellings, roles and source paths for all 307 inventoried headers are in `field_inventory.csv`. The CSV deliberately records columns rather than copying the full workbook. For Phase 1, normalised aliases may use lower snake case such as `deposit_name`, `longitude_deg`, `latitude_deg`, `principal_deposit_group`; retain original names in provenance.

## Allowlist, exclusions and conventions

Current reviewed feature allowlist: **empty**. The input rasters are assessment-derived, normalised criterion outputs. The criteria table confirms their scientific meaning, but their use in a data-driven model needs an explicit leakage and provenance decision. Until that review, all are excluded. GA `IOCG_Final`, component maps, and all deposit attributes are categorically excluded as training features or labels beyond approved positive-cell construction.

Future processed artifacts should use `data/processed/`, snake_case names, a stable `cell_id` derived from EPSG:3577 grid origin, `coverage_<feature>` flags, a source manifest, units and source version. Keep raw material in `data/raw/`, compact reproducible teaching artifacts in `data/samples/`, and never alter raw names or geodatabase internals.

## Access and limitations

The project environment now has Polars 2.2.0, Pyogrio 0.13.0, GeoPandas 1.2.0, Rasterio 1.5.2, PyProj 3.8.0 and OpenPyXL 3.1.5. GDAL CLI reads raster metadata, but both `ogrinfo` and Pyogrio cannot open the geodatabase as a vector datasource and specifically report CDF handling limits for `TISA_Investigation_Area`. This is a verified environment limitation, not evidence of no vectors. The DOCX metadata statement and Appendix C classification have not been read in this workstream.

GA attribution required by the project brief: `Contains data from Geoscience Australia, licensed under CC BY 4.0.` Catalogue URLs and source-methodology references are recorded in `GEOMINE_DATASET_GUIDE.md`; access date for this local pass is 2026-12-02.
