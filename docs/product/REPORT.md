# GeoMine — scientific validation report

**Track: AI/ML.** Selected ranking: E2 expanded geological baseline, `phase-b3-v1`.
This compact report summarizes the supplied scientific records. Fresh reorganization and
execution evidence is tracked separately in [VERIFICATION](docs/engineering/VERIFICATION.md).
Historical results are not a new independent validation merely because the code was reorganized.

## 1. Data, footprint, and labels

The two official inputs are GA's Tennant Creek–Mount Isa IOCG assessment ZIP and the 2024
major Australian mineral-deposit workbook. The historical inventory contains 31 documented
input criteria, a constant `Blank_raster`, ten expert comparison rasters, and a readable
investigation-area Shapefile. TIFF inputs are used consistently; native FileGDB and TIFF
grids must not be interchanged without alignment. [Inventory and dictionary](docs/data/docs/1_DATA_DICTONARY.md).

The model uses a 5 km EPSG:3577 equal-area lattice, origin `(0,0)`, intersecting the approved
regional input-raster coverage. The supplied investigation polygon excludes all ten
Ernest Henry-type candidates; the reviewer authorized the broader input-raster footprint.
[Scientific decision record](docs/phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md).

| Label/filter stage | Historical count |
|---|---:|
| Named workbook records | 1,094 |
| Numeric coordinate-valid records | 1,069 |
| Inside brief bounding box | 178 |
| Exact IOCG principal-deposit group | 29 |
| IOCG records covered by the serving grid | 27 |
| Unique positive 5 km cells after deduplication | 25 |
| Total modelled cells / positive-bearing 50 km blocks | 30,380 / 12 |

The display overlay has 28 in-footprint IOCG records and is distinct from covered records
and positive-cell centroids. Other cells are **unlabelled**, not confirmed absences.
Workbook GDA94 datum is an explicit unresolved assumption; the historical sensitivity
check changed no candidate assignment at 5 km. [Label/footprint evidence](docs/phases/p1/phase-b1/FOOTPRINT_COMPARISON.md).

## 2. Method and leakage controls

Eight documented normalized proxies form four components: source S6/S2, energy D3/D1a,
pathway P3/P4, and deposition T1b1/T1c4. Each component is the maximum of its pair divided
by 1,000. The score is `100 × (source × energy × pathway × deposition)^(1/4)`. Genuine
zero vetoes the geometric mean; NoData remains distinct. Explanations return the eight
criteria, component winners, limiting evidence, coverage, and exact score relationship.

GA component/final maps are comparison-only. Deposit distances enter only post-score target
filtering. P2a/P2b are excluded for deposit-informed criterion design. Regularized logistic
and bagged-logistic positive-versus-unlabelled models are retained as evaluated alternatives,
with fold-local fitted preprocessing. E2 is selected for transparent serving after reviewing
development outcomes; its selection is not independently confirmed. [Configuration](docs/phases/p1/phase-b3/feature_config_v1.json) ·
[selection](docs/phases/p1/phase-b3/MODEL_SELECTION.md).

## 3. Spatial validation

Buffered east/west evaluation retains at least 50 km separation. Both folds use the same
support for all compared rankings: west has 16,982 cells / 15 positives; east has 13,398 /
10. AUC compares positives to unlabelled cells. Fractional capture handles tied scores.

| Test | Ranking | AUC | Capture 5% | Capture 10% | Capture 20% |
|---|---|---:|---:|---:|---:|
| West | E0 baseline | .499 | .048 | .098 | .198 |
| West | **E2 selected baseline** | **.581** | **.210** | **.251** | **.334** |
| West | E3 logistic | .143 | .000 | .000 | .000 |
| West | E3 bagged | .431 | .000 | .000 | .000 |
| West | GA expert comparison | .968 | .800 | .867 | 1.000 |
| East | E0 baseline | .773 | .500 | .610 | .653 |
| East | **E2 selected baseline** | **.761** | **.500** | **.600** | **.634** |
| East | E3 logistic | .331 | .000 | .000 | .000 |
| East | E3 bagged | .759 | .300 | .400 | .600 |
| East | GA expert comparison | .767 | .000 | .000 | .800 |

Source: [machine-readable metrics](docs/phases/p1/phase-b3/results/metrics.csv).
GA is an expert comparison with its own construction history, not an independently trained
competitor. Expanded ML transfers poorly, and E2 improves western capture while slightly
reducing eastern performance. Sparse, clustered positives and inspected development labels
limit any generalization claim.

![Historical capture-versus-area success curves](docs/phases/p1/phase-b3/figures/success_curves.png)

## 4. Top ten exploratory targets

These preserved E2 candidates are at least 10 km from any of the 1,069 coordinate-valid
workbook records across commodities and 20 km apart. Coordinates are cell centres; distances
are post-score filters. Component responses below are proxy evidence, not ore estimates.

| Rank / cell | Latitude, longitude | Score | Nearest record, km | Reason from returned components |
|---|---|---:|---:|---|
| 1 · `r-332_c101` | -15.5155, 136.6980 | 84.97 | 118.71 | Source 1.000, pathway 1.000, deposition .929. |
| 2 · `r-445_c170` | -20.4580, 140.2210 | 82.93 | 23.64 | Source, pathway, deposition each 1.000. |
| 3 · `r-434_c136` | -20.0529, 138.5577 | 81.56 | 35.06 | Source 1.000, pathway 1.000, deposition .966. |
| 4 · `r-430_c136` | -19.8733, 138.5479 | 81.42 | 46.17 | Source 1.000, pathway 1.000, deposition .960. |
| 5 · `r-450_c170` | -20.6821, 140.2366 | 81.41 | 13.11 | Source, pathway, deposition each 1.000. |
| 6 · `r-428_c58` | -19.9118, 134.8061 | 80.87 | 56.91 | Source 1.000, energy .902, deposition .830. |
| 7 · `r-430_c65` | -19.9943, 135.1441 | 78.95 | 92.82 | Energy 1.000, deposition 1.000, source .796. |
| 8 · `r-432_c170` | -19.8750, 140.1809 | 76.42 | 30.71 | Source, pathway, deposition each 1.000. |
| 9 · `r-451_c178` | -20.7032, 140.6251 | 76.14 | 10.91 | Source, pathway, deposition each 1.000. |
| 10 · `r-447_c178` | -20.5240, 140.6121 | 76.14 | 13.08 | Source, pathway, deposition each 1.000. |

Source: [target CSV](docs/phases/p1/phase-b3/results/greenfield_targets.csv). These are screening
candidates requiring geological and operational review; tenure, drilling, assays, and
economics are absent from this dataset.

## 5. Failures, analyst, and limitations

E2 still gives zero to 28,040 cells. Twelve west positives share a held-out percentile near
48.07; four east positives share 43.72. Those ties suppress discrimination. The Cloncurry
and Tennant Creek acceptance points also score zero through the deposition component;
that is criterion nonresponse, not evidence that no deposit exists. [Failure cells](docs/phases/p1/phase-b3/results/held_out_positive_ranks.csv) ·
[diagnosis](docs/phases/p1/phase-b3/MODEL_IMPROVEMENT_REPORT.md).

Historical analyst evaluations recorded **9 passed / 0 failed / 1 blocked**, with grounding
checks passing all ten responses. Q8 had no qualifying actual positive-score thin cell.
Ollama was reachable but its generated selection was rejected; delivered answers used
deterministic fallback. Groq had no configured key. These results demonstrate guarded
fallback behavior, not successful live-model acceptance. The historical JSON `model_used`
counter also counted deterministic “used” responses; inspect actual provider identity.
[Transcripts](eval/phase4_results/) · [historical report](docs/phases/p3/p3-analyst/PHASE4_TEST_REPORT.md).

Next work: validate a live provider against prepared and unseen tool questions; resolve the
coverage acceptance case without inventing data; obtain independent model-selection evidence;
and test Docker plus complete rebuild on the target laptop. All scores remain rankings.
Contains data from Geoscience Australia, licensed under CC BY 4.0.
