# Phase 1A real-data feature table

Status: **provisional engineering dataset**, 2026-12-02. Rebuild with `.venv/bin/python -m geomine_iocg_prospectivity.phase1a`. The source workbook datum, focus-area semantics, and source-level label independence remain unverified; this table is not approved for model training. See [scientific assumptions](4_PHASE_1A_ASSUMPTIONS.md).

## Transformation

```text
Four GA input TIFFs --> EPSG:3577, 5 km area-mean cells --> feature and coverage columns
Focus-area polygon --> fixed-origin cell centroids --> same cell IDs and 50 km blocks
Deposit workbook --> exact IOCG filter --> projected points --> deduplicated positive cells
                                                    |
                                     per-cell Parquet + private label audit
```

Before: 4 geographic Int32 criterion rasters (9,007 by 10,465 pixels each), one EPSG:4283 polygon and a workbook of deposit records. After: `data/processed/phase1a_cells.parquet`, 17,830 rows by 22 columns. One row is one 25 km² cell, with centroid and grid indices. A cell ID `r-430_c34` means row -430 and column 34 from a fixed (0, 0) metre origin; east and north cell boundaries are assigned by mathematical floor. Cells are included when their centroid is inside the assumed focus polygon. `spatial_block_id` is the analogous 50 km by 50 km index. The local Parquet and deposit audit are ignored by Git and regenerated from raw files.

The four numeric features use GDAL's area average during reprojection, ignoring declared NoData. They are normalized criterion values, not physical measurements. These geophysical criteria are continuous or normalized scores, so area mean is suitable for this first 5 km experiment. No categorical criterion was selected; future categorical inputs need a separate mode or fraction rule. `coverage_*` is true where the warped raster supplies a valid value; `missing_*` is its complement. A valid zero stays zero. The build reads one source at a time, and writes no full intermediate raster.

| Predictor | Component | Supplied parent | Valid cells | Observed range |
|---|---|---|---:|---:|
| `source_s6` | source | AusLAMP mantle model | 17,830 | 0 to 1,000 |
| `driver_d3` | energy | AusREM crustal tomography | 17,830 | 0 to 1,000 |
| `pathway_p3` | pathway | AusREM mantle gradient | 17,830 | 0 to 585 |
| `trap_t1b1` | deposition | magnetic/gravity inversion | 17,830 | 0 to 1,000 |

![Four provisional feature maps with coverage counts](../imgs/phase1a/phase1a_feature_coverage.png)

Example from the stored table: cell `r-430_c34` has S6 = 0, D3 = 852, P3 = 255 and T1b1 = 0 in GA normalized criterion units, and has `positive` label status. Those values are a sample row, not a model score.

## Footprint, canonical source and labels

The assignment box spans about 1,311,318 km² and would contain 52,448 centroid cells at 5 km. The supplied `Minerals FutureX focus area` polygon spans about 445,707 km² and contains 17,830 centroid cells. It lies within both the assignment box and the supplied raster rectangle, whose projected polygon area is about 766,389 km². All four chosen TIFFs have valid warped values in all selected cells. The polygon's intended modelling role is an assumption, chosen from supplied geography before looking at deposit locations. These areas are planar EPSG:3577 approximations of reprojected polygon boundaries, not geodesic survey areas.

All selected TIFFs declare EPSG:4283, Int32, NoData 2,147,483,647, scale 1 and offset 0. Their dimensions are 10,465 by 9,007, origin about (132.79457485 E, -14.18536514 N), and resolution about 0.000833333 degrees. Corresponding FileGDB rasters are 10,464 by 9,006, origin about (132.794677734 E, -14.18548584 N), and report no NoData in `gdalinfo -json`. For each selected layer, 4,096 corresponding sample points from a 256 by 256 GDB window matched TIFF values exactly. This is sample agreement, not whole-raster numerical equivalence. The TIFFs were chosen because Rasterio can read their explicit NoData and mask; the two source grids are never mixed.

| Label funnel | Records/cells |
|---|---:|
| Named records | 1,094 |
| Numeric longitude and latitude | 1,069 |
| Inside brief rectangle | 178 |
| Exact `Iron oxide copper-gold` group | 29 |
| Tennant Creek-type / Ernest Henry-type | 19 / 10 |
| IOCG records inside assumed polygon | 16 |
| Unique positive 5 km cells | 14 |

Other 17,816 cells are **unlabelled**, never confirmed negative. Names, original coordinates and group/type classifications are retained in `data/processed/phase1a_deposit_audit.parquet` for local audit, outside the predictor set. The main table includes only the binary positive indicator and status. All 29 IOCG records retained the same cell ID and footprint membership under the three tested datum interpretations. Relative to GDA94, GDA2020 shifted their projected coordinates by at most 1.77 m; the local WGS84 transformation returned zero shift, which may reflect a ballpark/identity operation. These results show cell assignment stability at 5 km, not proof of the workbook datum.

## Validation and limits

Seven automated tests pass for CRS roundtrip, grid origin and boundaries, deterministic IDs, allowlist exclusions, zero versus NoData handling, label deduplication, and stored schema/coverage consistency. The real build took 17.84 seconds wall time, with peak resident memory 868,544 KiB (about 848 MiB), measured by `/usr/bin/time -v` on this laptop. Main Parquet size is 318,057 bytes, separate deposit audit 5,145 bytes. No training, model metrics or probabilities were produced.

The feature allowlist is explicitly `PROVISIONAL_INPUT`. Its physical parent data and criterion descriptions do not explicitly use deposits, but the assessment's subjective thresholds and any hidden label dependence have not been fully audited. Phase 1B must resolve that provenance, the workbook datum and footprint authority before headline model results. It must also evaluate sparse positives through >=50 km spatial folds with fold-local preprocessing and positive-unlabelled metrics.
