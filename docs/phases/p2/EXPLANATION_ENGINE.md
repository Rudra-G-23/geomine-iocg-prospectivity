# Phase 2 explanation engine

## Serving equation

The selected model is E2, version `phase-b3-v1`. For each of the eight normalized GA input criteria, the stored value is on the 0 to 1000 scale. Each geological component takes the maximum of its two criteria divided by 1000, producing a 0 to 1 component score:

| Component | Criteria | Geological interpretation |
|---|---|---|
| Source | `source_s6`, `source_s2` | Mantle conductivity and solid geology proxies |
| Energy | `driver_d3`, `driver_d1a` | Crustal tomography and solid geology proxies |
| Pathway | `pathway_p3`, `pathway_p4` | Mantle gradient and crustal conductivity proxies |
| Deposition | `trap_t1b1`, `trap_t1c4` | Magnetite and hematite inversion proxies |

`score = 100 * (source * energy * pathway * deposition) ** 0.25`. All four factors are dimensionless. There is no fitted intercept or probability calibration. The stored percentile is the average rank of the score among all 30,380 serving cells, divided by 30,380 and multiplied by 100. Equal scores share the same average rank. The score is a relative ranking, not a discovery probability.

Winning criteria are the criteria equal to a component maximum; ties must name both. A driver's text must state an actual criterion or component response in the selected cell. These maxima and the geometric mean are the faithful explanation. Additive bagged-logistic contributions in the artifact belong to the exploratory comparison model and cannot explain E2.

## Coverage and zeros

A valid zero is a criterion that did not respond at its normalized threshold. It is neither missing data nor evidence that IOCG is absent. A missing value must retain its own flag and must not silently become zero. The B3 manifest reports complete validity for all eight criteria and four components in the 30,380 selected cells. It does not establish full fractional source-raster coverage within each 5 km cell. Thin coverage must be derived from a measured fraction or another documented evidence measure; an example low-confidence cell cannot be manufactured.

E2 scores zero in 28,040 of 30,380 cells, approximately 92.3%. All zero-score cells share an average-rank percentile near the middle of this zero tie. That percentile is a mathematical rank convention and must not be described as moderate geological favorability. A client should display `zero_score: true` and the score itself beside any percentile.

## Source and limitations

The eight-feature configuration is [feature_config_v1.json](../p1/phase-b3/feature_config_v1.json). The local artifact and recorded hash are in the [B3 manifest](../p1/phase-b3/results/manifest.json). GA expert comparison is kept in its own column and never enters the E2 equation. Deposit distances serve target filtering after ranking and never enter the equation. Workbook coordinate datum remains an assumed GDA94 interpretation; parent-source independence and label leakage have not been fully verified. The selected model and its reported spatial validation are exploratory because the same deposits informed model selection.
