# Spatial validation guide for Phase 1B

Status: Phase 0 audit, 2026-12-02. The numbers below are **synthetic teaching results**, never IOCG performance estimates.

## Why the current teaching metrics disagree

`notebooks/2_spatial_grid_and_feature_engineering.ipynb` creates 400 synthetic cells in four 50 km blocks and selects the five largest four-proxy averages in each block as positive-like labels. Predictors therefore help define the labels by construction. Notebook 3 uses `GroupKFold(4)` and fits a separate logistic pipeline in each training split. Reproduction of its saved synthetic data gave fold AUCs 0.992, 0.966, 0.994 and 0.976 against the synthetic background, yet pooled out-of-fold (OOF) AUC 0.801. Within-fold positive/background pairs had AUC 0.982; cross-fold pairs had AUC 0.741. The pooled statistic weights many cross-fold comparisons of scores from different fitted models. Fold 0 test scores ranged about 0.0019-0.9996; fold 1 about 0.0000017-0.1789. A score of 0.2 can rank highly in one fold and be unattainable in another. These are reproducible observations from the synthetic table, not a statement about geology.

A tiny numerical example: fold A has positive/background scores `0.9/0.8`; fold B has `0.2/0.1`. Each fold has AUC 1, but pooled AUC is 3/4 because B's positive scores below A's background. Pooled top-area capture similarly confounds scale: the teaching notebook's original pooled 5/10/20% capture was 0.25/0.25/0.25; fold-local captures were respectively `0.8/1/1`, `0.6/0.8/1`, `0.8/1/1`, `0.6/0.8/1`. Notebook 3 now plots fold-local success curves and labels pooled OOF metrics as a comparability diagnostic.

`GroupKFold` keeps each group intact and places each group in a test set once. It does not guarantee adequate positive counts, a geographic gap, or comparable score scales. Adjacent cells can remain highly autocorrelated across a block boundary. Random CV of nearby cells is unsuitable for headline spatial metrics; a buffer sensitivity analysis may be needed. [Scikit-learn GroupKFold](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.GroupKFold.html), [pipeline leakage guidance](https://scikit-learn.org/stable/common_pitfalls.html), and [Roberts et al. 2017](https://www.biom.uni-freiburg.de/mitarbeiter/dormann/roberts-et-al-2017-ecography.pdf/at_download/file) support these points (accessed 2026-12-02).

## Phase 1B protocol

1. Freeze eligible footprint, equal-area 5 km EPSG:3577 grid origin, criteria allowlist and known IOCG cell rules before evaluating scores. Deduplicate deposit records to cells after confirming datum. Treat other cells as **unlabelled**, including undiscovered deposits, not verified absences. [Elkan and Noto 2008](https://cseweb.ucsd.edu/~elkan/posonly.pdf) discusses the positive-unlabelled setting (accessed 2026-12-02).
2. Assign nonoverlapping spatial blocks at least 50 km across. Check per-fold held-out unique positive cells and coverage. Merge or redesign folds without looking at predictions if a fold lacks positives; otherwise mark its AUC/capture undefined. Consider a held-out boundary buffer sensitivity analysis and report effective sample sizes.
3. Within each training split, fit imputation, scaling, feature selection, tuning, and any label-dependent transformation. Keep comparison maps and deposit-derived distances out of features. Freeze the model and score each held-out block once. A known-deposit distance filter may be applied only after scoring for target selection.
4. On the same valid, equal-area held-out cells, report per-fold AUC against unlabelled/background and capture of held-out positive cells at the top 5%, 10%, and 20% of area. Plot each fold's success-rate curve; show distribution and mean/median across defined folds with positive counts. Compare baseline, learned model and GA map only on their shared valid cells, disclosing coverage lost. Avoid a pooled OOF ranking unless score comparability has been independently established.
5. Interpret AUC as discrimination against sampled unlabelled/background cells and capture as recovery of known deposits under a fixed search area. Discovery bias, incomplete labels and possible positives in the background limit both. Scores are rankings, not calibrated discovery probabilities. Do not claim a real model result while the feature allowlist, label datum and mask semantics remain unresolved.

## Audit disposition

| Question | Evidence and command | Confidence | Impact and action | Resolved? |
|---|---|---|---|---|
| Why does pooled AUC differ? | `notebooks/3_mineral_prospectivity_model.ipynb`, `data/samples/synthetic_spatial_ml.parquet`; rerun notebooks 2 and 3 with `jupyter execute --inplace --timeout=180` | VERIFIED_LOCAL | Fold score scales differ; use fold-local reporting | Yes, synthetic explanation |
| Is the explanation truly held out? | Original notebook 3 cell 8 chose row 0, while first split held out block 3 | VERIFIED_LOCAL | Corrected to a row in the test index; assert exclusion from train | Yes |
| Is a real IOCG metric available? | `data/samples/phase0_sample_manifest.json` has `real_table_path: null`, empty allowlist | VERIFIED_LOCAL | Resolve scientific gates before any headline metric | No |
