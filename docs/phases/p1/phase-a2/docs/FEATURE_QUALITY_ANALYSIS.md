# Feature quality and validation readiness

VERIFIED_LOCAL, 2026-12-02. Reproduce with `OPENBLAS_NUM_THREADS=1 POLARS_MAX_THREADS=2 .venv/bin/python scripts/phase1a_quality.py`. The script reads the stored Parquet and schema, computes tables with Polars and uses NumPy arrays only at the Matplotlib plotting interface. It does not fit or select a model. This report describes the original four-feature reference; rerunning the script after expansion updates its machine-readable outputs.

## Independently reproduced reference

The table has 17,830 rows, 22 columns, 14 positive cells and 17,816 unlabelled cells. There are 207 occupied 50 km blocks; only four contain positives. All four features have 17,830 valid-value flags, zero nulls and zero NaNs. A valid-value flag means the warp found some valid source data, not that every square metre was surveyed.

| Feature | Min-max | Mean | Median | Sample SD | Zeros | Unique values | Positive zeros |
|---|---|---:|---:|---:|---:|---:|---:|
| source_s6 | 0-1000 | 337.275 | 333 | 375.058 | 7,965 (44.67%) | 1,234 | 14/14 |
| driver_d3 | 0-1000 | 485.659 | 466 | 264.586 | 48 (0.27%) | 3,206 | 0/14 |
| pathway_p3 | 0-585 | 266.209 | 278 | 97.397 | 96 (0.54%) | 3,265 | 0/14 |
| trap_t1b1 | 0-1000 | 13.672 | 0 | 100.138 | 17,321 (97.15%) | 441 | 11/14 |

Exact values, quantiles and coverage counts are in [the quality CSV](../others/phase1a_feature_quality.csv). The strongest observed Pearson correlation is S6 versus D3, -0.709; other pairwise correlations range from -0.117 to 0.211. [All correlations](../others/phase1a_feature_correlations.csv) are descriptive across this footprint, not evidence of causation or independent samples. Spatial autocorrelation and shared geophysical lineage can make apparent sample size misleading.

![Feature distributions and locations of zeros](../imgs/phase1a_quality_distributions.png)

Left panels show the number of cells in each value interval. Right panels show zeros in red and other values in blue, using equal-area coordinates. The sparse trap criterion and broad source-zero region are immediately visible. These are evidence values, not scores or deposit probabilities. Red does not mean barren, and blue does not mean prospective. No label-based parameter selection follows from these plots.

## Zero and spatial detail

VERIFIED_LOCAL: the raster NoData sentinel is 2,147,483,647, distinct from zero. Zero remains valid through extraction. The local criteria workbook and TIFF XML explain thresholded physical proxies: S6 represents mantle conductive zones; T1b1 selects high-density, high-susceptibility inversion material. INFERRED: widespread zeros are consistent with not satisfying these particular proxy criteria. UNVERIFIED: zero alone cannot distinguish genuinely unfavorable geology from an absence of mapped evidence or model limitations. It must not become missing or a proven absence of a mineral system.

A nominal TIFF pixel is about 0.000833333 degrees. That is storage spacing, not the resolving power of AusLAMP/AusREM or the gravity/magnetic inversion. The 5 km averages do not create new geological detail. The low unique-value counts and repeated values reveal quantization/smoothing, but do not measure effective geological resolution. Original model resolution and uncertainty must remain explicit where unresolved; see the feature-selection evidence.

For normalized component values s,d,p,t, the geometric mean is `(s*d*p*t)**0.25`. Any valid zero makes the product zero. Therefore all 14 reference positive cells would receive zero under this rule, because their S6 values are all zero. This is an algebraic diagnostic, not a model evaluation.

Scientifically defensible alternatives require an explicit geological assumption decided before validation: an arithmetic component mean allows one evidence stream to compensate for another; a within-component maximum represents alternative mechanisms but ignores supporting agreement; a weighted within-component mean combines supporting proxies but can double-count correlated inversion bands. Component aggregation should precede equal weighting across the four components so components with more proxies do not dominate. A geometric mean across components is defensible only if each component is adequately observed and a zero truly vetoes the system. An arbitrary epsilon floor merely removes the veto numerically and must not be tuned to rescue known deposits. Missingness requires a separate coverage rule. No alternative has been optimized here.

## Spatial validation feasibility

| Positive-containing block | Positive cells | All cells |
|---|---:|---:|
| r-42_c3 | 1 | 90 |
| r-42_c4 | 4 | 100 |
| r-43_c3 | 1 | 90 |
| r-43_c4 | 8 | 100 |

![Positive cells and 50 km blocks](../imgs/phase1a_positive_blocks.png)

Alternating colors show the fixed-origin 50 km lattice; black crosses mark positive cells. All four positive blocks are adjacent. A block boundary by itself does not guarantee 50 km separation between training and test deposits. A distance buffer could remove much of the already small training-positive set. This map diagnoses the difficulty; it does not validate geographic generalization.

At most four disjoint test folds can each have a positive-containing block in the current footprint. Five folds cannot all have positives. Even four folds leave test-positive counts of 1, 4, 1 and 8, so capture changes in coarse steps and AUC against unlabelled cells is unstable. Leave-one-positive-block-out with assigned background blocks is a possible exploratory design, subject to explicit checks of remaining training positives and geographic buffering. No held-out Ernest Henry-type generalization is measurable in this footprint. Holding out the entire positive cluster would leave no training positives.

Phase 1B must fix a spatial design before model selection; report actual held-out deposit records as well as unique positive cells, fold-local AUC against unlabelled background, capture at 5/10/20% area and success-rate curves. Fit imputation, scaling and label-dependent selection inside each training fold. Avoid headline random CV, pooled cross-fold AUC on incomparable score scales, and confidence claims based on thousands of correlated background cells. No production model was trained.

Exact example rows, counts and positive-block distribution are in [the JSON summary](../others/phase1a_quality_summary.json). The original first row, `r-456_c151`, has S6=666, D3=388, P3=446, T1b1=0 and is unlabelled. Coordinates, labels, groups and coverage columns are not geological predictors.
