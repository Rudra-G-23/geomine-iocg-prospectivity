# Phase 1B.5 experiment plan

Frozen before new extraction or model fitting, 2026-12-04. This is exploratory development informed by the Phase 1B held-out results, not an independent final test. The original Phase 1B files and DVC pointers remain the E0 reference.

## Scope and configurations

E0 uses the existing 30,380-cell EPSG:3577, 5 km table, four features S6/D3/P3/T1b1, geometric baseline, balanced logistic regression and ten-bag logistic regression. The east-west buffered test is preserved.

E1 adds S2 (felsic source), D1a (felsic heat), P4 (crustal conductive pathway) and T1c4 (hematite-rich, less extreme density band) to the four core features. This gives two proxies for each mineral-system component. These are GA input criteria permitted by the reviewer; none is a GA component/final potential map or a deposit-derived predictor. S2 and D1a share a Solid Geology parent, and T1b1/T1c4 share an inversion parent. They represent distinct geological mechanisms, but their scores are not independent observations. The selection is based on criterion descriptions, not full-label association. P2a/P2b remain excluded. See the feature eligibility review in `../phase-b2/feature_eligibility.json`.

E2 computes a second baseline: divide valid criterion scores by 1000, take the maximum of the two complementary alternatives within each component, then take the equal-weight geometric mean across source, energy, pathway and deposition and multiply by 100. Maximum represents an alternative mechanism: either may support the component. Valid zero remains zero; a component with both valid zeros vetoes the score. Missing stays missing when both alternatives are missing. If just one is valid, use that value and flag partial coverage. This is a transparent geological hypothesis, not a fitted weight or calibrated probability. Report per-component distributions and zero frequency against E0.

E3 fits balanced logistic regression with fixed `C=1` and ten-bag positive-versus-unlabelled logistic regression with the original fixed 20:1 background sampling rule and seeds 0-9. Imputation and standardization are fitted within training folds only. A single full-data fit of the selected family may supply an exploratory serving ranking after validation. E4 gradient boosting is omitted unless E1-E3 complete with time and resource headroom; no tuning search is planned.

## Support and validation

Keep the original 30,380 cells and fold membership. Record each added feature's valid coverage, zero rate and parent. Retain cells with partial extra-feature coverage; represent missing explicitly and impute by training-fold median for ML. Evaluate all models and the GA expert comparison on identical valid cells in each west/east test. Also report any coverage difference caused by E1/E2. Never use the expert map, labels, coordinates, block IDs or deposit distances as predictors.

Use the original east-west tests with a 50 km training buffer and intact 50 km blocks. Report per-fold positive counts, ROC-AUC against unlabelled cells, fractional expected capture at 5/10/20% area under ties, success-rate curves, zero/tie rates, and held-out positive failures ranked within their own test fold. Do not pool raw scores from separately fitted folds for AUC. The full-data map is training-inclusive and is not held-out evidence.

Select a serving model using scientific defensibility, both regional folds, coverage, interpretation and resource use, not the best single AUC. Improvements are exploratory because the same 25 positive cells have already influenced the project. Geographic distribution and subtype are confounded, and unlabelled cells may contain undiscovered deposits. No score is a deposit probability.
