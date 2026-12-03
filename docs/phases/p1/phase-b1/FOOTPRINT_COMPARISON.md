# Phase 1B footprint comparison

Status: VERIFIED_LOCAL, 2026-12-03. This is a design comparison, not a model result or a change to the Phase 1A table. Reproduce with:

```sh
OPENBLAS_NUM_THREADS=1 POLARS_MAX_THREADS=2 GDAL_NUM_THREADS=1 .venv/bin/python docs/phases/p1/phase-b1/analyze_footprints.py
```

The script writes [footprint_comparison.json](footprint_comparison.json) and [footprint_blocks.csv](footprint_blocks.csv). It reads the original investigation Shapefile, four original input TIFFs, and Appendix A workbook. It holds at most one warped raster in memory at a time. The box is densified at 0.05 degrees before projection so its curved EPSG:3577 boundary is represented more faithfully than a four-corner transform. Both candidates use the Phase 1A 5 km, zero-origin EPSG:3577 grid, cell-centroid inclusion, and 50 km fixed-origin blocks. The workbook positions assume GDA94; their actual datum remains UNVERIFIED.

## Two configurations

1. **Supplied polygon:** the single EPSG:4283 `data/raw/TISA_IOCG_Prospectivity/IOCG_Prospectivity/TISA_Investigation_Area/TISA_Investigation_Area.shp` polygon, projected to EPSG:3577. Its geographic bounds are approximately 133.5 to 141 E, -21 to -15 N. Its intended modelling role remains UNVERIFIED.
2. **Regional coverage:** the assignment box, 130.25 to 142.12 E and -22.55 to -13.11 N, intersected at cell level with valid coverage in `S6_norm_int`, `D3_norm_int`, `P3_norm_int`, and `T1b1_norm_int`. Each selected 5 km cell has a valid warped area mean for all four criteria and valid nearest-neighbour raster support at all 25 centres of a 5 by 5 grid of 1 km subcells. This checks the four mineral-system components and removes thin edge slivers. It is a conservative **sampled** coverage rule, not an exact proof of 100% areal coverage. The four reference criteria are extraction inputs, not automatically eligible training predictors. A later feature set may need a new coverage assessment.

| Measure | Supplied polygon | Regional coverage |
|---|---:|---:|
| 5 km cells inside geographic geometry | 17,830 | 52,546 |
| Cells with valid area means in all four criteria | 17,830 | 31,022 |
| Cells passing full 25-point support rule | 17,830 | 30,380 |
| Selected cell area, km² | 445,750 | 759,500 |
| IOCG records in selected cells | 16 | 27 |
| Tennant Creek-type records | 16 | 17 |
| Ernest Henry-type records | 0 | 10 |
| Deduplicated positive cells | 14 | 25 |
| Nonempty 50 km blocks | 207 | 338 |
| Blocks containing positive cells | 4 | 12 |

The selected grid's bounding centroid coordinates in EPSG:3577 are 157,500 to 967,500 m easting and -2,277,500 to -1,597,500 m northing for the polygon; -192,500 to 1,112,500 m easting and -2,467,500 to -1,387,500 m northing for the regional candidate. These are centroid bounds, not exact polygon extents. All four criteria have identical observed coverage counts in this comparison; this does not imply identical values or provenance. Each is valid in 31,022 of the 52,546 regional geometry cells (59.038%); 642 edge cells have a valid area mean but fail the 25-point support rule. The regional configuration therefore uses the part of the assignment region supported by these four geological inputs. The supplied polygon omits covered eastern ground relevant to the assignment's Mount Isa scope.

Labels use exact workbook group `Iron oxide copper-gold`, then the candidate geometry, then selected cell membership. Records within a candidate cell are deduplicated to one positive cell; other cells remain unlabelled. Positive counts are a consequence of the two declared footprint rules and did not set the regional rule. The 50 km block distributions are fully listed in the CSV. The polygon's four occupied positive blocks hold 1, 4, 1, and 8 cells; the regional candidate has twelve occupied positive blocks with counts 1, 4, 1, 1, 8, 1, 2, 2, 1, 1, 1, and 2.

## Recommendation and validation feasibility

Recommend the **regional coverage** configuration as the Phase 1B primary footprint, subject to owner approval. The assignment specifies a Tennant Creek-Mount Isa region, and locally verified geological coverage extends into its eastern portion while the supplied polygon excludes it. This choice is based on assignment scope and input coverage. Keep the supplied polygon as a sensitivity configuration. Freeze the exact raster set and support rule before deriving a training table. The regional rule excludes one of the 28 IOCG records previously observed to have valid pixels at their deposit coordinates because the enclosing 5 km cell fails the stricter support rule; point coverage and cell-wide coverage answer different questions.

For a simple predeclared geographic stress test, split the regional selected cells at **600,000 m EPSG:3577 easting**. In each direction, hold out one entire side; exclude training cells within 50 km on the other side of the split. This yields at least 50 km train-test separation in easting. The test is intentionally a cross-region transfer check, not an estimate of independent deposit discovery probability.

| Held-out region | Test cells | Test positive cells | Held-out subtype records | Training cells after embargo | Training positive cells | Closest test-to-train positive distance |
|---|---:|---:|---|---:|---:|---:|
| West | 16,982 | 15 | 17 Tennant Creek-type | 11,747 | 10 | 605.8 km |
| East | 13,398 | 10 | 10 Ernest Henry-type | 15,325 | 15 | 605.8 km |

This proposal has positives in both test folds and enough geographic separation for a 50 km embargo. It also places the two subtypes in opposite folds, so subtype transfer and regional effects are confounded. Only two folds are available under this simple split, and the small positive counts make metrics unstable. Report fold counts and uncertainty; do not use random CV or promote pooled fold metrics as a calibrated probability. A finer blocked design must be checked for positive support and embargo losses before use.

## Limits

- The 25-point support rule approximates areal coverage. It can miss sub-kilometre holes or narrow invalid strips between sample centres. A true fractional footprint requires source-mask area resampling or polygon intersection.
- The four raster inputs are assessment proxies with residual provenance uncertainty. Coverage does not grant training eligibility, and the regional selection may change if approved predictors require different valid support.
- The workbook datum and the supplied polygon's modelling authority are unverified. Phase 1A datum sensitivity found stable 5 km assignments for tested assumptions but did not establish source datum.
- Selected grid-cell area is a sum of 25 km² cells; it is not an exact area of either underlying geometry. No real-data model was fitted.
