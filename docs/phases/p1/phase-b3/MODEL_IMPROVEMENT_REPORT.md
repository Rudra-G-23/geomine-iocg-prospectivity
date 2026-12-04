# Phase 1B.5 model improvement

Status: VERIFIED_LOCAL exploratory development, 2026-12-04. [Plan](EXPERIMENT_PLAN.md), [configuration](feature_config_v1.json), [metrics](results/metrics.csv), [manifest](results/manifest.json). Contains data from Geoscience Australia, licensed under CC BY 4.0.

The original E0 result and Parquet remain unchanged. Current HEAD before this work was `dbae168`, the same commit reviewed externally. The Phase 1B table SHA-256 is `de810a0cc15f1b6b74923743b9f53967b9b8d36de4ab0e321a8ba89839a5049d`.

## Scientific diagnosis and features

T1b1 is zero at 29,233/30,380 cells, causing 29,319 original geometric baseline zeros, including 19/25 positives. A criterion zero is threshold nonresponse, not proof that a mineral-system ingredient is absent. S6 also shows marked regional shift: all 15 western positive cells have S6=0 and all ten eastern positive cells S6=1000; its logistic coefficient reverses sign between regional fits. Region and subtype are confounded, so these observations do not isolate a cause.

E1 adds one alternative per component to S6/D3/P3/T1b1: S2 felsic rocks (Solid Geology), D1a high-temperature felsic rocks (Solid Geology), P4 crustal conductive pathways (AusLAMP), and T1c4 hematite-like low-susceptibility dense rocks (magnetite/hematite inversion). These are normalized 0-1000 criterion responses; zero means no response under the documented rule, NoData means missing. All eight have valid warped area means for all 30,380 reference cells. Parent maps are correlated: S2/D1a share Solid Geology, T1b1/T1c4 share an inversion, and P4/S6 both use AusLAMP products. Original source-level label independence remains unverified. The feature choice was geological and predeclared before E1 extraction, not selected by positive-cell performance. P2a/P2b and GA component/final maps remain excluded.

E2 takes the maximum normalized response of the two alternatives within each component and the geometric mean across four components. This is an alternative-mechanism assumption, with no fitted weights or epsilon. It reduces zero scores to 28,040. All alternative features have complete coverage here; the implementation retains missing and complete-coverage flags for other data. The maximum assumes comparable ordinal criterion responses and should not be interpreted as independent evidence.

## Same-support held-out evaluation

All models and GA use exactly the original 30,380 valid cells, with 15 west and ten east positive cells. The 50 km buffered east-west tests and fractional capture ties are unchanged. AUC is positive versus unlabelled discrimination; the 5/10/20 columns are fraction of held-out positives captured at that area fraction.

| Test | Ranking | AUC | Capture 5/10/20% |
|---|---|---:|---|
| West | E0 baseline | 0.499 | 0.048 / 0.098 / 0.198 |
| West | E2 baseline | 0.581 | 0.210 / 0.251 / 0.334 |
| West | E3 logistic | 0.143 | 0 / 0 / 0 |
| West | E3 bagged | 0.431 | 0 / 0 / 0 |
| West | GA expert | 0.968 | 0.800 / 0.867 / 1.000 |
| East | E0 baseline | 0.773 | 0.500 / 0.610 / 0.653 |
| East | E2 baseline | 0.761 | 0.500 / 0.600 / 0.634 |
| East | E3 logistic | 0.331 | 0 / 0 / 0 |
| East | E3 bagged | 0.759 | 0.300 / 0.400 / 0.600 |
| East | GA expert | 0.767 | 0 / 0 / 0.800 |

E2 helps the west but slightly harms the east. Extra features do not fix ML transfer. No hyperparameters or folds were tuned after seeing these outcomes. The original held-out deposits had already informed the B3 plan, so these numbers are development evidence, not an independent final test. With only 25 positives in 12 blocks, uncertainty is substantial. The full-data map is training-inclusive and is not validation evidence.

[Success curves](figures/success_curves.png) show capture over the full area budget for each fold; they cannot establish performance in a new region. [Baseline distributions](figures/baseline_distributions.png) show the reduction in zero ties; they cannot prove a geological mechanism. The [selected map](figures/selected_baseline_map.png) shows spatial ranking; it cannot establish ore presence. [Held-out positive ranks](results/held_out_positive_ranks.csv) identify failure cells using fold-relative percentiles, separate from full-data maps. Component columns and bagged feature contributions are in the [DVC-tracked cell artifact](../../../../data/processed/phase-b3/phase_b3_cells.parquet.dvc); bagged contributions exactly reconstruct its mean logit. This bagged fit is retained as a negative comparison, not selected for serving.

[Component distributions](figures/component_distributions.png) show which geological components remain sparse; a high response is still only proxy evidence. [Bagged feature contributions](figures/bagged_feature_contributions.png) show the mean absolute effect on the exploratory bagged logit; they cannot be read as causal importance or as explanations of the selected baseline.

The run took 27.31 seconds wall time with 920,644 KiB peak RSS (`/usr/bin/time -f 'wall=%e peak_kib=%M'`). The four candidate rasters were read serially. E4 was omitted because E1-E3 supplied a clear negative ML result and the plan limits experiments.
