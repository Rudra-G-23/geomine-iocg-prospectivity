# Raw data guide

This directory contains the supplied source files. Treat them as immutable: create derived copies under the appropriate processed-data area and record their lineage. This guide describes what is present locally; filename meanings that are not confirmed by metadata are marked as inferred.

## At a glance

| Path | Observed contents | What it appears to be |
| --- | --- | --- |
| `149917_01_1.xlsx` | Excel workbook, about 1.05 MB | Source spreadsheet. Its exact title and sheets should be checked in the workbook before using it. |
| `zip/130587_00_1.zip` | ZIP archive, about 102 MB | Original packaged source archive. It has been left intact. |
| `TISA_IOCG_Prospectivity/IOCG Assessment Criteria Table.xlsx` | Excel workbook, about 19 KB | Assessment criteria table, based on its filename. |
| `TISA_IOCG_Prospectivity/Metadata Statement180920.docx` | Word document, about 381 KB | Dataset metadata statement. |
| `TISA_IOCG_Prospectivity/IOCG_Input_Data/` | Input raster layers and their sidecars | Raster evidence/input data. |
| `TISA_IOCG_Prospectivity/IOCG_Input_Data.gdb/` | ArcGIS File Geodatabase directory | Tabular, vector, and raster catalog/data storage. Internal filenames are database implementation files, not human-readable layer names. |
| `TISA_IOCG_Prospectivity/IOCG_Prospectivity/` | Final/component map rasters and investigation-area shapefile | Assessment outputs for comparison and geographic context. These are not model input features. |
| `TISA_IOCG_Prospectivity/IOCG_Prospectivity.gdb/` | ArcGIS File Geodatabase directory | Geodatabase-format assessment data/output. Inspect with GIS tools to map internal files to named layers. |
| `TISA_IOCG_Prospectivity/TISA_IOCG_Prospectivity/` | Additional extracted dataset folder | Present locally; its files should be inventoried before assigning meanings. |

The folder and file names suggest that the package concerns Tennant Creek-Isa IOCG prospectivity. That is a filename-based interpretation, not a substitute for the metadata statement or assessment brief.

## `IOCG_Input_Data` raster files

This folder holds raster layers whose names follow patterns such as `D1a_norm_int`, `P3_norm_int`, `S2_norm_int`, and `T1b1_norm_int`, plus `Blank_raster`. The letter and number codes likely refer to criteria/components in the assessment, and `norm_int` likely means normalized integer, but do not decode these abbreviations without matching them to the supplied criteria table and metadata. The TIFF is the actual raster data; similarly named files are companion metadata or display/index files.

### What each file format means

| Suffix | Meaning |
| --- | --- |
| `.tif` | GeoTIFF raster. Stores the pixel values and commonly the CRS, transform, NoData value, and raster dimensions. |
| `.tfw` | TIFF world file with six numbers describing pixel size, rotation, and the map coordinate of a pixel center. It is plain text and does not contain pixel values or the CRS. |
| `.tif.aux.xml` | GDAL PAM sidecar (Persistent Auxiliary Metadata), XML metadata associated with the TIFF. It may store statistics, histograms, and display/classification metadata. It is not the raster pixels. |
| `.tif.ovr` | Raster overviews, lower-resolution pyramid levels used to draw the image faster when zoomed out. They are derived display data, not a separate source layer. |
| `.tif.xml` | XML metadata sidecar, often including descriptive/ArcGIS metadata. Read it for source, purpose, and processing details; the filename alone does not establish those facts. |
| `.tif.vat.dbf` | DBF attribute table associated with raster values (a raster value attribute table). It can associate cell values with classes or counts. |
| `.tif.vat.cpg` | Text encoding declaration for the associated DBF table. |

Keep these companions alongside the TIFF when copying a source layer. Some GIS software can still open the TIFF without every sidecar, but may lose metadata, categorical labels, or fast overview rendering.

### Example: `Blank_raster`

Verified from the local files using `gdalinfo` and direct sidecar inspection:

- `Blank_raster.tif` is a one-band, 10,465-column by 9,007-row GeoTIFF, stored as `Int8` and LZW-compressed.
- Its CRS is GDA94, EPSG:4283, a geographic CRS whose coordinates are degrees.
- Pixel size is approximately 0.000833333333347 degrees east-west and -0.000833333333347 degrees north-south. The negative y size means rows advance southward.
- Band statistics report minimum, maximum, and mean all equal to 1, with standard deviation 0. The NoData value is 127. This indicates a constant-valued raster over its valid cells, not a measured geology layer. Confirm the valid-data mask before using it as a coverage mask or grid template.
- `Blank_raster.tfw` contains these six lines:

  ```text
  0.0008333333
  0.0000000000
  0.0000000000
  -0.0008333333
  132.7949915149
  -14.1857818115
  ```

  In world-file order these are: x pixel size (`A`), row rotation (`D`), column rotation (`B`), y pixel size (`E`), x coordinate of the center of the upper-left pixel (`C`), and y coordinate of that pixel center (`F`). Thus the grid is north-up, has no rotation, and is about 0.0008333 degrees per pixel. The final two numbers are not the upper-left outer corner; half a pixel separates the pixel center from that corner.

- The TIFF's internal transform reports origin `(132.7945748482, -14.1853651448)`, while the `.tfw` center coordinates imply an outer corner of approximately `(132.7945748482, -14.1853651448)`. These agree to the precision shown.
- `Blank_raster.tif.aux.xml` stores a cached histogram and PAM metadata. `HistMin=-128.5`, `HistMax=127.5`, and `BucketCount=256` describe histogram binning; the 256 pipe-separated `HistCounts` entries are counts per bin. The supplied histogram has one nonzero bin with `94,238,784` cells, which equals 10,465 x 9,007, consistent with every cell being 1. Statistics say min/max/mean = 1 and standard deviation = 0. `RepresentationType=THEMATIC` is a display/data representation hint. `STATISTICS_*` values are cached summaries, not independent evidence about geological meaning.
- `Blank_raster.tif.ovr` is a set of reduced-resolution overviews. `Blank_raster.tif.vat.dbf` and `.cpg` are the raster value table and its encoding declaration. `Blank_raster.tif.xml` is another metadata sidecar.

The `.tfw` is redundant when the GeoTIFF's internal georeferencing is present. If the two ever disagree, investigate which software wrote them and use the authoritative source metadata rather than silently choosing one.

## `IOCG_Prospectivity` folder

This folder contains TIFFs named `IOCG_C.tif`, `IOCG_Final.tif`, and families such as `IOCG_C_D_norm.tif`, `IOCG_Final_P_norm.tif`, plus corresponding `.tfw`, `.aux.xml`, `.ovr`, and `.xml` files. The names suggest component (`C`) and final assessment maps, with D/P/S/T subcomponents and normalized versions. This interpretation is provisional until checked against the metadata and criteria table. Per project rules, GA component/final potential maps are for comparison only: do not use them as model features or labels.

`TISA_Investigation_Area/` is an ESRI Shapefile dataset. A shapefile is a set of files sharing a basename:

- `.shp` contains geometry, `.shx` its geometry index, and `.dbf` its attribute table.
- `.prj` describes the coordinate reference system; `.cpg` declares DBF text encoding.
- `.sbn` and `.sbx` are spatial indexes; `.shp.xml` is metadata.

Do not copy only the `.shp`; keep the shapefile components together. Confirm its CRS and geometry before spatial analysis.

## `.gdb` directories

An ArcGIS File Geodatabase is a directory that must be kept together. Files such as `.gdbtable`, `.gdbtablx`, `.gdbindexes`, `.atx`, `.spx`, `.freelist`, and `timestamps` are internal storage tables, lookup/index files, or bookkeeping. Their hexadecimal-looking names (for example `a00000001.gdbtable`) are generated internal IDs, not meaningful layer names. Do not rename, edit, or selectively remove them. Use ArcGIS, QGIS, GDAL's OpenFileGDB driver, or compatible GIS software to list the named feature classes and tables.

The `.gdb` suffix identifies the container format, not a single file. `IOCG_Input_Data.gdb` and `IOCG_Prospectivity.gdb` are separate geodatabases and may contain different layers. A geodatabase can contain rasters, vectors, tables, or related metadata; inspect its catalog rather than guessing from its folder name.

## Safe inspection commands

From the repository root, list raster metadata without extracting or rewriting source data:

```bash
gdalinfo data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data/Blank_raster.tif
ogrinfo -ro -so data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data.gdb
```

For geospatial analysis, verify each layer's CRS, extent, pixel size, NoData value, data type, and valid-cell mask. Do not assume missing values are zero. Transform geographic degree coordinates to a suitable metric CRS (typically EPSG:3577 for this project) before calculating distances or areas.

## Evidence and limits

Local raster facts in the `Blank_raster` example were checked with `gdalinfo` and the raw sidecars. The inventory above lists locally observed files and folder types. Precise meanings, provenance, dates, units, classification codes, and eligibility of the other layers still need confirmation from their XML metadata, the metadata statement, the criteria workbook, the assignment brief, and official source records. Unknown fields should stay unknown until verified.
