# GeoMine data dictionary

Status: Phase 0.5 local inventory, updated 2026-12-02. Local observations are labelled `VERIFIED_LOCAL`; official GA material read on 2026-12-02 is `VERIFIED_SOURCE`. This document does not approve a production feature set.

## Inputs and storage

| Source | Relative path | Local fact | Role |
| --- | --- | --- | --- |
| GA assessment archive | `data/raw/zip/130587_00_1.zip` | 1,008 ZIP members, 102,321,657 bytes on disk | Preserve as received |
| Extracted assessment | `data/raw/TISA_IOCG_Prospectivity/` | 4.8 GB on disk, including two File Geodatabases, criteria workbook and DOCX statement | Evidence and comparison maps |
| Deposit catalogue | `data/raw/149917_01_1.xlsx` | 1,052,874 bytes | Label source only |
| Criteria table | `data/raw/TISA_IOCG_Prospectivity/IOCG Assessment Criteria Table.xlsx` | 19,392 bytes, one populated sheet | Provenance and interpretation |

The archive members total 5,293,311,299 uncompressed bytes and 102,291,621 compressed bytes. The apparent difference between archive and extracted sizes is normal ZIP compression plus filesystem allocation. [file_inventory.csv](../archive/file_inventory.csv) is the authoritative per-member inventory.

An Esri File Geodatabase is a directory-level database. Its `.gdbtable` files hold physical tables or raster tile storage; `.gdbtablx`, `.gdbindexes`, `.atx` and `.spx` support lookup/indexing; `.cdf` can hold compressed data. They are not individually named logical layers. A GIS driver resolves the directory into logical rasters, feature classes and tables. Do not rename or manipulate any internal member.

### Machine-readable inventory schema

The CSV headers are stable and use only project-relative paths. `logical_id` is the durable dataset-and-layer key; `source_path` is its source container; `identifier` is the driver subdataset identifier; `dataset_type`, `geometry_type`, `field_names`, `crs`, `extent`, `dimensions`, `resolution`, `data_type`, `units`, and `nodata` report observed structure. `role`, `component`, `provenance`, and `eligibility` record scientific handling. `accessible_status`, `method`, `sample_full`, and `error` record exactly how much was read and any driver limitation. `file_inventory.csv` describes physical archive members, `field_inventory.csv` describes workbook columns, and `layer_inventory.csv` describes logical GIS layers.

## Logical raster inventory

`scripts/inspect_data.py` used GDAL 3.12.2 and `gdalinfo -json` only. It found 32 `IOCG_Input_Data` raster subdatasets and 10 `IOCG_Prospectivity` raster subdatasets. Every readable input raster has 10,464 columns by 9,006 rows, Int32 pixels, a 0.0008333333333468 degree grid, GDA94 / EPSG:4283, and the approximately 132.79468 to 141.51468 E, -21.69049 to -14.18549 N rectangular raster extent.

Phase 0.5 read a bounded 256 by 256 window of `D3_norm_int` through the absolute FileGDB subdataset with system GDAL. It contained real values 516 through 658. This is a successful access test, not a full raster statistic. Rasterio 1.5.2's bundled GDAL reports no `OpenFileGDB` driver in `rasterio.Env().drivers()`, so direct Rasterio opening of the same correctly resolved URI fails. The same release contains supplied GeoTIFF counterparts that Rasterio can read directly. For code that must begin at a FileGDB subdataset, use a bounded `gdal_translate -srcwin` extraction to a temporary GeoTIFF, then open only that temporary window with Rasterio. Do not materialise a full raster stack.

The GeoTIFF counterpart grid is 10,465 by 9,007 and is offset slightly from the FileGDB grid. It must not be silently mixed with FileGDB pixels in a feature table. Select one canonical source and resample/reproject explicitly after an eligibility decision. The GeoTIFFs declare input NoData `2147483647` and `Blank_raster` NoData `127`; zero is therefore a real observed raster value, not a missing-value code. `IOCG_Final` declares `3.4e+38` NoData. Preserve masks and coverage flags separately.

The assessment outputs have the same grid. `IOCG_Final` is Float32 and declares NoData `3.4e+38`. It and the named component maps are GA expert outputs. They are comparison-only: never features or labels.

The complete logical IDs, dimensions, extents, types, driver warnings and access results are in [layer_inventory.csv](../archive/layer_inventory.csv) and [inventory.json](../archive/inventory.json). A reproducible absolute-path access pattern is:

```sh
gdb="$(realpath data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data.gdb)"
gdal_translate -of GTiff -srcwin 4000 4000 256 256 \
  "OpenFileGDB:\"${gdb}\":D3_norm_int" /tmp/d3_window.tif
```

### Per-layer provenance and eligibility

`TISA IOCG ASSESSMENT` in the local criteria workbook maps the code families to mineral-system components. The metadata statement says the 32 input rasters are mappable proxies transformed to a uniform ESRI Raster format for this knowledge-based assessment. It also says that derivative products include subjective buffer distances and cut-offs. That establishes assessment derivation, while it does not establish whether labels or known deposits were used to create any particular proxy. Normalisation alone is not evidence of leakage. The documented derivation and unresolved label-dependence are why these are excluded from a new data-driven model pending a source-by-source decision.

| Layer family | Component | Parent/source and documented derivation | Role | Eligibility now |
| --- | --- | --- | --- |
| `S1b`, `S2`, `S3a`, `S3b`, `S4`, `S5`, `S6` | Source | Solid Geology/ASUD or AusLAMP mantle; extracted and sometimes buffered or projected | GA assessment mappable proxy | `EXCLUDED_PENDING_PROVENANCE` |
| `D1a`-`D1c`, `D2a`-`D2d`, `D3` | Energy / drivers | Solid Geology or AusREM crust; classification, buffering or tomography threshold | GA assessment mappable proxy | `EXCLUDED_PENDING_PROVENANCE` |
| `P1`, `P2a`, `P2b`, `P3`, `P4` | Pathway | Solid Geology, crustal boundaries, AusREM/AusLAMP; buffers or conductivity gradients | GA assessment mappable proxy | `EXCLUDED_PENDING_PROVENANCE` |
| `T1a`, `T1b1`-`T1b4`, `T1c1`-`T1c4`, `T2`, `T3` | Deposition | Solid Geology or magnetite/hematite inversion; thresholds, buffers and intersections | GA assessment mappable proxy | `EXCLUDED_PENDING_PROVENANCE` |
| `IOCG_Final*`, `IOCG_C*` | GA final/component output | weighted assessment outputs in `IOCG_Prospectivity.gdb` | expert comparison | `COMPARISON_ONLY` |
| Deposit workbook coordinates and attributes | Label source | Appendix A workbook | positive-label construction only | `LABEL_ONLY` |
| `TISA_Investigation_Area.shp` | Study footprint | extracted Shapefile counterpart of CDF-backed FileGDB feature class | mask | `PERMITTED_MASK_PENDING_SEMANTIC_CONFIRMATION` |

The `Blank_raster` layer is an Int8 same-grid raster. Its purpose is not defined by the criteria table, so it is not a valid coverage or study-mask layer. The FileGDB copy of `TISA_Investigation_Area` remains CDF-unreadable, but its supplied extracted Shapefile counterpart is readable: one EPSG:4283 polygon, bounds 133.5 to 141.0 E and -21.0 to -15.0 N, with label `Minerals FutureX focus area`. This resolves a reproducible candidate footprint, but its descriptive scope must be confirmed against the desired modelling footprint before it becomes an analysis exclusion rule.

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
| In candidate focus-area footprint | unknown | Mask geometry is readable; label datum and intended mask semantics remain unresolved |
| Unique 5 km EPSG:3577 positive cells | unknown | Requires datum confirmation, mask and grid snap |

`Deposit`, `ENO`, coordinates, group and type identify or describe labels and must never become predictors. All non-positive cells are unlabelled, not negatives. The workbook's coordinate datum is not established in this pass, so do not silently assign GDA94 or WGS84.

`References` has 1,862 physical rows and one header; `TISA IOCG ASSESSMENT` contains the local criteria table. The actual criteria workbook has 44 rows and 18 columns and directly documents the four component families, parent spatial datasets, extraction descriptions, and weights. The supplied label workbook has only `Australia` and `References` worksheets: Appendix C is not embedded in it. The 2021 GA compilation methodology says Appendix C is the tiered deposit classification and its synonyms; it supports use of the explicit `Principal deposit group` field but does not establish this workbook's horizontal datum. The exact original spellings, roles and source paths for all 307 inventoried headers are in [field_inventory.csv](../archive/field_inventory.csv). The CSV deliberately records columns rather than copying the full workbook.

## Allowlist, exclusions and conventions

Current reviewed feature allowlist: **empty**. The input rasters are assessment-derived, normalised criterion outputs. The criteria table confirms their scientific meaning, but their use in a data-driven model needs an explicit leakage and provenance decision. Until that review, all are excluded. GA `IOCG_Final`, component maps, and all deposit attributes are categorically excluded as training features or labels beyond approved positive-cell construction.

Future processed artifacts should use `data/processed/`, snake_case names, a stable `cell_id` derived from EPSG:3577 grid origin, `coverage_<feature>` flags, a source manifest, units and source version. Keep raw material in `data/raw/`, compact reproducible teaching artifacts in `data/samples/`, and never alter raw names or geodatabase internals.

## Access and limitations

The project environment has Polars 2.2.0, Pyogrio 0.13.0, GeoPandas 1.2.0, Rasterio 1.5.2, PyProj 3.8.0 and OpenPyXL 3.1.5. GDAL CLI 3.12.2 reads FileGDB raster windows. The project Rasterio build cannot read FileGDB because its GDAL driver registry lacks OpenFileGDB, but it reads the supplied TIFF counterparts. The CDF FileGDB feature class is unreadable locally; its supplied Shapefile counterpart resolves that particular footprint access issue. Official GA methodology and the local metadata statement are recorded above; the exact workbook coordinate datum remains unresolved.

GA attribution required by the project brief: `Contains data from Geoscience Australia, licensed under CC BY 4.0.` Catalogue URLs and source-methodology references are in [GEOMINE_DATASET_GUIDE.md](../archive/GEOMINE_DATASET_GUIDE.md). Access date for this local pass is 2026-12-02.
