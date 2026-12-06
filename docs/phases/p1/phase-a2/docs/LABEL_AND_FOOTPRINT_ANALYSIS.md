# Label and footprint verification

Status: VERIFIED_LOCAL, 2026-12-02. Reproduce with `OPENBLAS_NUM_THREADS=1 POLARS_MAX_THREADS=2 .venv/bin/python scripts/verify_phase1a_spatial.py`. The script samples 29 points in each of 31 TIFFs, without loading full rasters. Results are in `docs/phases/p1/phase-a2/data/processed/phase1a_spatial_verification.json` and `phase1a_footprint_audit.parquet`.

## Why Ernest Henry-type records disappear

The supplied investigation polygon excludes all ten Ernest Henry-type candidates. This is not a longitude/latitude reversal, a raster-coverage failure, or a grid-assignment error. All ten have valid pixels in all 31 criterion TIFFs. Some lie inside the polygon's bounding rectangle but outside its actual geometry. Bounding boxes cannot substitute for polygon containment. The pipeline comment calling this polygon axis-aligned is misleading and must not be used as evidence about the actual boundary.

| Selection | Tennant Creek-type records | Ernest Henry-type records | Total records |
|---|---:|---:|---:|
| Assignment bounding box | 19 | 10 | 29 |
| Valid pixels in all 31 input criteria | 18 | 10 | 28 |
| Supplied investigation polygon | 16 | 0 | 16 |
| Current selected grid cells | 16 | 0 | 16 |

Sixteen retained records deduplicate to 14 positive cells. All remaining cells are unlabelled. Osborne (140.5736 E, -22.0939 N) is the only candidate lacking valid pixels across all criteria. It is already outside the polygon. Coverage here means valid pixels at deposit coordinates, not fractional area coverage of a grid cell.

The assignment rectangle is 130.25 to 142.12 E and -22.55 to -13.11 N. The polygon's bounds are approximately 133.5 to 141 E and -21 to -15 N. Its CRS is EPSG:4283 and its projected geometry is valid. The raster extent extends beyond that polygon. The actual polygon, not its bounding rectangle, explains the subtype exclusion.

![Deposit and footprint comparison](../imgs/phase1a_deposit_footprints.png)

Green points are retained and red points excluded; marker shape distinguishes the two IOCG subtypes. The black outline is the supplied polygon, the dashed outline the brief bounds, and the dotted outline the raster extent. This illustrates why coverage and study-area selection are different decisions. It does not establish that the supplied polygon is the GeoMine team's intended modelling footprint. Keep this footprint unchanged pending an explicit scientific scope decision, rather than expanding it to improve label counts.

## Coordinates, boundary tests and grid

Source records come from `data/raw/149917_01_1.xlsx`, sheet `Australia`, exact group `Iron oxide copper-gold`. Named records number 1,094; 1,069 have finite numerical longitude/latitude; 178 fall within the brief bounds; 29 match the exact IOCG group. Transformations use `always_xy=True`, taking longitude first and latitude second. Ernest Henry-type latitude values range from -21.55 to -20.22 degrees, consistent with northern Australia.

The real grid uses EPSG:3577, a (0, 0) origin and 5,000 m cells. `floor(y/5000)` and `floor(x/5000)` form row and column identifiers. A point exactly on a cell line belongs to the cell above or to its right. The grid retains cells whose centroids are strictly inside the polygon. All 16 retained deposit records map to selected cells. No candidate changes membership between polygon `contains` and `covers`, so polygon-boundary equality is not causing these exclusions.

## Datum sensitivity

| Assumed input datum | Largest shift from GDA94 | Changed candidate cell assignments |
|---|---:|---:|
| GDA94 | 0 m | 0 |
| GDA2020 | 1.7684 m | 0 |
| WGS84 | 0 m in local PROJ operation | 0 |

These results independently reproduce stable assignments for all 29 candidates. The WGS84 zero shift does not prove identical datums: the selected operation can be effectively an identity transformation and has unknown accuracy in the returned transformer metadata. The workbook's actual datum remains UNVERIFIED. Stable 5 km assignments reduce the immediate engineering impact of this uncertainty without establishing authoritative coordinates.

## Decision and clarification

The current implementation correctly enforces the chosen polygon for these records. It therefore supports a Tennant Creek-type positive set, not balanced evidence for both IOCG subtypes. Do not claim validated generalisation to Ernest Henry-type deposits. Ask the GeoMine team: should the modelling footprint be this supplied investigation polygon, or the assignment bounding box intersected with geological coverage? The supplied polygon excludes all ten Ernest Henry-type candidates even though their raster coverage is valid. Also request the coordinate datum of Appendix A. No footprint change has been made.
