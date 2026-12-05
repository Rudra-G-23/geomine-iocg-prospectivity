# GeoMine data introduction

## Start with the geological question

The project asks where an IOCG system might be relatively prospective in the Tennant Creek-Mount Isa region. A map score is a ranking of available evidence, not a discovery probability. The four ideas in the supplied criteria table are sources, energy, pathways and depositional gradients. A defensible workflow must also show where evidence is absent.

```mermaid
flowchart LR
  A[GA input evidence rasters] --> G[Aligned EPSG:3577 grid]
  B[Deposit catalogue] --> L[Deduplicated positive cells]
  G --> F[Features plus coverage flags]
  L --> M[Spatially validated ranking]
  C[GA assessment maps] -. comparison only .-> M
```

## The files in this repository

`130587_00_1.zip` is the preserved GA archive. Its extracted `IOCG_Input_Data.gdb` is a File Geodatabase containing 32 readable raster criteria layers. `IOCG_Prospectivity.gdb` contains 10 GA assessment outputs such as `IOCG_Final`. The latter are useful for a later comparison map, but are never model input. The criteria workbook explains code families such as `S` source, `D` driver, `P` pathway and `T` trap/deposition. The separate `149917_01_1.xlsx` is the deposit catalogue used to construct positive labels only.

Use the entire `.gdb` directory, not an internal `a000...gdbtable` file. System GDAL can read a FileGDB subdataset through an absolute resolved identifier such as `OpenFileGDB:"/absolute/path/IOCG_Input_Data.gdb":D3_norm_int`. This project’s Rasterio build lacks the OpenFileGDB driver even though system GDAL has it, so direct Rasterio FileGDB reads fail. Either open the supplied corresponding `.tif` file with Rasterio or extract only a bounded FileGDB window with `gdal_translate` to a temporary TIFF. The latter is a read-only interoperability fallback, not a raster-stack conversion.

## Coordinates, CRS and grid

Longitude is x and latitude is y. The readable rasters report GDA94 / EPSG:4283 and use degrees. Degrees are not a safe distance unit because their ground distance changes by latitude. EPSG:3577 is the proposed Australian equal-area metre-based analysis CRS: create a stable 5 km grid there, then transform both rasters and label points explicitly. EPSG:4326 is common for map display but is not interchangeable with EPSG:4283 without documenting the datum decision.

A vector point stores a geometry plus attributes. A line might represent a fault, and a polygon a rock unit. A raster stores rows and columns of pixels; its affine transform locates each pixel. The FileGDB input grid is 10,464 by 9,006 pixels at about 0.00083333 degrees. Its matching TIFF export is one row and column larger and offset, so it must not be mixed pixel-for-pixel with FileGDB reads. The TIFF inputs encode NoData as `2147483647`, and `Blank_raster` uses `127`; zero is an observed value. A pixel that is NoData means unavailable or masked evidence, not a zero or unfavourable geological value.

The supplied `TISA_Investigation_Area.shp` is a readable one-polygon EPSG:4283 candidate footprint with bounds 133.5 to 141.0 E and -21.0 to -15.0 N. It is more precise than the brief rectangle, but its `Minerals FutureX focus area` label requires an explicit scope decision before it becomes the final modelling mask.

## Labels are positive-unlabelled

The supplied workbook currently yields 29 exact IOCG-group records inside the broad brief rectangle: 19 Tennant Creek-type and 10 Ernest Henry-type. This is a record count, not a cell count. First verify the workbook datum and a valid study mask, then reproject points, snap them to an EPSG:3577 grid and deduplicate `cell_id`s. Other cells are unlabelled. Do not build a feature such as distance to known deposits, and do not use name, grade, commodity, deposit type or other catalogue attributes to predict labels.

## What the next notebooks should demonstrate

1. Inspect a bounded real raster window and deposit attributes while showing CRS and missing values.
2. Build an aligned metric grid, aggregate each approved raw feature per cell and retain coverage flags.
3. Assign positive cells from verified IOCG records and spatial blocks at least 50 km wide.
4. Compare an explicitly limited knowledge-driven baseline and a small model only when the feature provenance permits it. Validate on held-out spatial blocks, reporting AUC versus unlabelled/background, capture at 5/10/20% valid area and a success-rate curve.

At present the input rasters are excluded pending provenance and leakage review, and the workbook datum is unverified. A teaching notebook may inspect an actual bounded window and the readable candidate footprint, but it must not claim a valid four-component model or real validation metrics.

## Glossary and learning check

- **CRS**: coordinate reference system. It defines what coordinate numbers mean.
- **NoData**: missing or invalid data, distinct from zero.
- **Coverage flag**: a separate indicator that a feature was observed for a cell.
- **Raster resampling**: translating pixels to another grid. Continuous and categorical data need different rules.
- **Spatial validation**: holding out geographic blocks to reduce nearby-data leakage.
- **Positive-unlabelled learning**: positives are known, while remaining records are not confirmed negatives.

Check yourself: Why cannot a degree difference be treated as kilometres? Because it is angular. Why is `IOCG_Final` not a predictor? It is a GA expert assessment output and creates leakage. Why retain a coverage flag? Missing evidence must not become a negative score. What must happen before the 29 records become labels? Datum, footprint, projection, snap and deduplication checks.

Read [the data dictionary](1_DATA_DICTONARY.md) next, then [layer_inventory.csv](../archive/layer_inventory.csv). Recreate inventory with `source .venv/bin/activate && python scripts/inspect_data.py`.
