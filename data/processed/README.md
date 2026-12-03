# Phase 1B current modelling outputs

`phase1b_cells.parquet` is the 30,380-cell, 5 km EPSG:3577 frozen geological table: four selected predictors, explicit coverage flags and 25 known positive cells. `phase1b_deposit_audit.parquet` records deposit snapping and coverage, while `phase1b_expert_comparison.parquet` contains GA maps for comparison only. `phase1b_baseline.parquet`, `phase1b_predictions.parquet` and `phase1b_folds.parquet` contain scores and validation assignments. The adjacent manifest/schema JSONs and [Phase 1B report](../../docs/phases/p1/phase-b2/PHASE1B_REPORT.md) explain provenance, methods and limitations. Their `.dvc` files track Parquet versions in a local cache; no remote is configured. The Phase 1A files below remain the original polygon reference.

# `data/processed/` - Phase 1A and Phase 1B outputs

## Current Phase 1B dataset

Reviewer-approved Phase 1B supersedes the historical Phase 1A training gate below. `phase1b_cells.parquet` contains 30,380 complete-coverage 5 km cells, 25 positive cells and four permitted geological core predictors. `phase1b_deposit_audit.parquet` records 27 covered IOCG records (17 Tennant Creek-type and ten Ernest Henry-type); use `in_modelling_coverage` to identify these among the national IOCG audit. `phase1b_expert_comparison.parquet` is isolated comparison-only evidence. The manifest and two schemas record inputs, code hashes, footprint and output roles. The full raster extent is used with four-core sampled support; the original TISA products remain available for sensitivity comparison. See `docs/phases/p1/phase-b2/feature_eligibility.json` and `docs/data/DATA_LINEAGE.md` for decisions and reproducibility. DVC stores these derived tables locally; there is no shared remote.

## Historical Phase 1A description


## In plain language

`data/processed/` contains data prepared from the original files in `data/raw/` so the project can inspect the study area, known IOCG deposit records, geological evidence layers, and data coverage together. These are derived working files, not the original source data. Here, **processed** means the source data has been selected, checked, aligned to a common 5 km grid, and saved in tables with supporting audit records. It does not mean the data has been approved for training a model or proven scientifically complete.

The folder contains:

- **`phase1a_cells.parquet`**: the main table, with one row per grid cell, location and validation-block identifiers, known-deposit labels, four provisional geological evidence values, and coverage flags.
- **`phase1a_deposit_audit.parquet`**: a check of the candidate deposit records and how they were classified and assigned to cells.
- **`phase1a_footprint_audit.parquet`**: checks of which candidate deposits fall inside the selected study footprint and whether source raster values are available at their locations.
- **`phase1a_expert_comparison.parquet`**: Geoscience Australia expert-map values prepared as a comparison reference. These are not model inputs or labels.
- **JSON files**: `phase1a_schema.json` explains the main table's columns; `phase1a_expert_schema.json` describes the comparison maps; `phase1a_manifest.json` records how the outputs were produced; and `phase1a_spatial_verification.json` records spatial and label checks.
- **`.parquet.dvc` files**: small DVC tracking records for the Parquet datasets. They describe the data version; they are not the dataset contents.

This folder matters because it makes the data used for later analysis inspectable and traceable: the main table, its labels, the audit results, and the comparison maps have distinct roles. The checks also expose limits that could otherwise be hidden, such as missing or uncertain coverage, the study-footprint assumption, and the small number and clustering of known deposits. The current Phase 1A review found **zero predictors approved for training**. The deposit labels mean “known deposit recorded here”; other cells are **unlabelled**, not confirmed deposit-free. Treat these outputs as provisional until the open scientific questions are resolved and the project owner approves the next phase.

For exact filenames, counts, columns, provenance, caveats, and use guidance, see the inventory and sections below. The source data remains in `data/raw/`; the lineage map is `docs/data/DATA_LINEAGE.md`.

> **STATUS: PROVISIONAL, NOT APPROVED TRAINING DATA.**
> The `phase1a_*` files are outputs of the **Phase 1A provisional real-data extraction stage**
> (`src/geomine_iocg_prospectivity/phase1a.py`, run as
> `OMP_NUM_THREADS=1 POLARS_MAX_THREADS=2 .venv/bin/python -m geomine_iocg_prospectivity.phase1a`).
> The project verdict is **"NOT READY for Phase 1B"** (`docs/phases/p1/phase-a2/docs/PHASE1A_FINAL_REPORT.md`):
> **0 training-eligible predictors, no model, no score, no target, no metric.** No Phase‑1B modelling is authorised
> without explicit owner approval. A prospectivity score, if ever produced, is a **relative ranking, not a
> probability of an orebody, a reserve estimate, or proof of discovery.**

- **Producing stage / command:** Phase 1A (`src/geomine_iocg_prospectivity/phase1a.py`), recorded in
  `phase1a_manifest.json`; generated 2026‑12‑02; this README written 2026‑12‑03. Facts below are `VERIFIED_LOCAL`
  (files read directly and shapes/counts re‑checked with Polars 2.2.0 on Python 3.13); items marked **UNVERIFIED**
  are open questions taken from the project's own audits, not confirmed facts.
- **Reproduce (read‑only rebuild into this directory):**
  ```sh
  OMP_NUM_THREADS=1 POLARS_MAX_THREADS=2 .venv/bin/python -m geomine_iocg_prospectivity.phase1a
  .venv/bin/python scripts/verify_phase1a_spatial.py
  .venv/bin/python scripts/phase1a_quality.py
  .venv/bin/python -m unittest discover -s tests -v
  ```
  Verified reference: `phase1a_cells.parquet` SHA‑256 `499982d83b7803bd7caa118582520df1d7991a704105e5a3256b9f1673bcb979`
  (rebuilt identical; recorded in `.agents/context/WORK_LOG.md`); ~34 s wall, <0.9 GB peak RSS; **9 tests pass**
  (per `PHASE1A_FINAL_REPORT.md`; not re‑run while writing this README). Build kept threads low; no full raster stack.
- **Raw inputs (never modified, in `data/raw/`):**
  GA **130587** IOCG prospectivity assessment 2019 (`data/raw/zip/130587_00_1.zip`, extracted
  `data/raw/TISA_IOCG_Prospectivity/`; `IOCG_Input_Data/*_norm_int.tif`, `IOCG_Prospectivity/IOCG_Final*.tif`,
  `TISA_Investigation_Area/TISA_Investigation_Area.shp`, `IOCG Assessment Criteria Table.xlsx`,
  `Metadata Statement180920.docx`; native **EPSG:4283 GDA94**, ~0.000833° spacing, NoData `2,147,483,647`);
  GA **149917** *Major Australian Mineral Deposits* 2024 update Appendix A (`data/raw/149917_01_1.xlsx`).
  Methodology: https://doi.org/10.1016/j.oregeorev.2019.103011 .
  **Attribution required:** *"Contains data from Geoscience Australia, licensed under CC BY 4.0."*
- **Versioning:** 4 Parquets are **DVC‑tracked** (`.dvc` pointers in Git; content in local `.dvc/cache`;
  DVC 3.67.1; **no shared remote**); `uv run dvc status` → *"Data and pipelines are up to date."*;
  manifests/schemas are plain Git files. `data/processed/*` outputs are git‑ignored except tracked
  `*.parquet.dvc`, `phase1a_manifest.json`, `phase1a_schema.json` (see `.gitignore`, `docs/data/DATA_LINEAGE.md`).
  **On disk but currently NOT Git‑tracked:** `phase1a_expert_schema.json`, `phase1a_spatial_verification.json`
  (and the Parquet contents, which live in DVC cache). Nothing here is raw; raw sources are excluded from DVC/Git changes.
- **Lineage map:** `docs/data/DATA_LINEAGE.md`. Scientific rules: no known‑deposit‑derived features; no GA
  component/final maps as features or labels; no deposit‑distance features; unlabelled ≠ proven absent; datum/
  footprint/provenance caveats below.

---

## Inventory (all files currently in `data/processed/`)

| File | Type | Size | Contents |
|---|---|---:|---|
| `phase1a_cells.parquet` | DVC Parquet | 318,057 B | **Main table** — 17,830 rows × 22 cols (5 km EPSG:3577 grid cells) |
| `phase1a_cells.parquet.dvc` | DVC pointer | 103 B | md5 `774265c0fe466015602ddf3313b9f690`, size 318057 |
| `phase1a_deposit_audit.parquet` | DVC Parquet | 5,145 B | **29 × 9** known‑IOCG label audit |
| `phase1a_deposit_audit.parquet.dvc` | DVC pointer | 109 B | md5 `4fddd3c7f42e2c163637224e34a76a6b`, size 5145 |
| `phase1a_footprint_audit.parquet` | DVC Parquet | 14,675 B | **29 × 42** footprint + 31 per‑criterion raster‑validity audit |
| `phase1a_footprint_audit.parquet.dvc` | DVC pointer | 112 B | md5 `4964182a12ee1cd8667d98d45c1b6d1c`, size 14675 |
| `phase1a_expert_comparison.parquet` | DVC Parquet | 172,196 B | **17,830 × 16** five GA expert maps (mean/cell) + coverage — **comparison‑only** |
| `phase1a_expert_comparison.parquet.dvc` | DVC pointer | 115 B | md5 `aa167eb240bab333756f1af26e10cec0`, size 172196 |
| `phase1a_expert_schema.json` | JSON schema | 1,069 B | 5 expert layers: source, `role: comparison_only`, `aggregation: mean`, `training_allowed: false` |
| `phase1a_schema.json` | JSON schema | 5,854 B | Per‑column dictionary for the 22‑col cell table incl. `modelling_eligibility` |
| `phase1a_manifest.json` | JSON manifest | 979 B | Run record: grid, datum assumption, footprint, label funnel, coverage, timing, byte sizes |
| `phase1a_spatial_verification.json` | JSON audit | 5,589 B | `VERIFIED_LOCAL` spatial/label/raster verification incl. datum sensitivity |
| `README.md` | this file | — | Human‑readable description of everything above |

---

## `phase1a_cells.parquet` — main provisional table (17,830 × 22)

### Grid & CRS
- **5 km cells, EPSG:3577 (Australian Albers equal‑area), fixed origin `(0,0)`**; `cell_id = r{grid_row}_c{grid_col}`;
  verified `grid_row` −456…−320, `grid_col` 31…193; **17,830 unique cells**.
- `x_m`,`y_m` = cell‑centroid metres (EPSG:3577); `longitude`,`latitude` = centroid degrees **EPSG:4326**;
  verified cell lon 133.50…141.00 E, lat −21.03…−15.00 N. (Brief study bounds are wider: 130.25…142.12 E, −22.55…−13.11 N.)
- `spatial_block_id` = **50 km validation block** (`r{r}_c{c}` in block units); **207 occupied blocks**; for spatial CV ≥50 km.
- **Footprint:** centroid‑in‑polygon inside `…/IOCG_Prospectivity/TISA_Investigation_Area/TISA_Investigation_Area.shp`
  (EPSG:4283, valid, **stepped** polygon, bounds 133.5…141 E, −21…−15 N). Modelling‑mask authority **UNVERIFIED**.
  Real joins must use **Phase‑1A `cell_id`s** (the teaching notebook uses a congruent but differently‑named lattice).
- **Datum assumption `GDA94`** recorded in `phase1a_manifest.json`; grid CRS EPSG:3577; workbook datum **UNVERIFIED**;
  datum sensitivity (GDA94/GDA2020/WGS84) changed **0** cell assignments (see `phase1a_spatial_verification.json`).

### Labels — positive‑unlabelled (not presence/absence)
- `known_iocg` (bool): *"at least one known IOCG deposit in cell"*; `label_status` ∈ `positive` / `unlabelled`.
- Verified **14 `positive`, 17,816 `unlabelled`** (14 of 17,830 ≈ 0.08%). **Unlabelled = no known deposit recorded,
  NOT proven barren**; others are not proven absent. Source `data/raw/149917_01_1.xlsx`,
  `Principal deposit group == "Iron oxide copper-gold"`; no imputation of missing coordinates; **label datum and
  authorised IOCG‑class expansion UNVERIFIED**; labels are **never predictors**.
- **Label funnel (verified):** 1,094 named → 1,069 numeric coordinates → 178 in brief bounds → **29 exact‑IOCG
  (19 Tennant Creek‑type + 10 Ernest Henry‑type)** → **16 inside footprint** → **14 unique positive cells**.
  Two cells each hold two records (`r-417_c43`, `r-423_c46`); **all 10 Ernest Henry‑type lie outside the stepped
  polygon** (valid pixels in all 31 criteria; not explained by coordinate order or datum); 3 Tennant Creek‑type outside.
- **Positive `cell_id`s (verified):** `r-417_c38, r-417_c42, r-417_c43, r-418_c40, r-420_c43, r-421_c44, r-421_c48,
  r-422_c43, r-422_c46, r-422_c47, r-423_c46, r-423_c47, r-423_c48, r-430_c34`.
- **Spatial clustering:** only **4 adjacent 50 km blocks** contain positives, counts **1 / 4 / 1 / 8** at
  `r-42_c3, r-42_c4, r-43_c3, r-43_c4` (Tennant Creek region); at most 4 positive‑containing CV folds; no held‑out
  Ernest Henry measurement in this footprint; holding out the whole cluster leaves no training positives.

### Four provisional predictors (`float32`, GA‑normalised criterion units, per‑cell area mean; `PENDING_PROVENANCE`)
One per **IOCG four‑component mineral‑system** model. **Nothing is cleared for training**; read `phase1a_schema.json`.
Ranges re‑verified over all 17,830 cells; source `data/raw/TISA_IOCG_Prospectivity/IOCG_Input_Data/`.

| Column | Comp. | Source TIFF | Criterion (schema/workbook) | min | max | mean | zeros* | coverage |
|---|---|---|---|---:|---:|---:|---:|---|
| `source_s6` | **S** source | `S6_norm_int.tif` | Metasomatised lithospheric mantle (AusLAMP mantle conductivity) | 0 | 1000 | 337.275 | 7,965 (44.7%) | all valid |
| `driver_d3` | **D** energy/driver | `D3_norm_int.tif` | Mafic intrusive complexes in crust/underplates (AusREM crustal tomography) | 0 | 1000 | 485.659 | 48 (0.3%) | all valid |
| `pathway_p3` | **P** pathway | `P3_norm_int.tif` | Lithospheric block‑boundary zones (AusREM mantle Vsv gradient) | 0 | 585 | 266.209 | 96 (0.5%) | all valid |
| `trap_t1b1` | **T** trap/deposition | `T1b1_norm_int.tif` | Magnetite‑rich rocks, magnetic & dense (Magnetite/Hematite inversion; >0.030 SI & >2.80 g/cm³) | 0 | 1000 | 13.672 | 17,321 (97.2%) | all valid |

\* zero counts from `docs/phases/p1/phase-a2/docs/FEATURE_QUALITY_ANALYSIS.md` (+ `../others/phase1a_feature_quality.csv`);
min/max/mean re‑verified here. Stored values are **unitless normalised scores**, generally documented 0–1000
(observed P3 max 585); nominal ~0.000833° pixel spacing is **storage spacing, not geological resolution**;
**effective resolution UNVERIFIED**; values are quantized; repeated values are not independent samples.
**Coverage columns** `coverage_<feature>` (all `true`) / `missing_<feature>` (all `false`); no nulls/NaNs;
all 17,830 cells have valid warped values in all four. But *"a valid‑value flag means the warp found some valid
source data, **not that every square metre was surveyed**"*; **fractional‑area coverage and full‑grid stats for all
31 candidates are UNFINISHED**. **NoData sentinel `2,147,483,647` is removed; valid zero stays zero; zero ≠ missing
and zero ≠ proven barren.** `Blank_raster` excluded (undefined semantics).

### Descriptive anomalies (NOT model evidence; decided before validation)
- **All 14/14 positives have `source_s6 == 0`; 11/14 have `trap_t1b1 == 0`.**
- Trap (`trap_t1b1`) is extremely sparse; broad `source_s6` zero region; strongest pairwise correlation
  **S6↔D3 = −0.709** (descriptive, not causation/independence; shared geophysical lineage & spatial autocorrelation).
- Geometric mean `(s*d*p*t)**0.25` would put **every positive at 0** — an *"algebraic diagnostic, not a model
  evaluation"*; nothing shows IOCG cannot occur where proxies are zero. Aggregation (arithmetic mean vs
  within‑component max/mean vs geometric‑mean veto; component aggregation before equal weighting; no arbitrary
  epsilon tuned to rescue positives; separate missingness rule) is an **explicit pre‑validation geological choice**.
- **No conclusion should be drawn that unlabelled cells are barren or that positives are 'explained' by zeros.**

### Column dictionary (22 columns; verified schema = `phase1a_schema.json`)
- Identity/grid: `cell_id`, `grid_row`, `grid_col`, `spatial_block_id` — **`INDEX_OR_VALIDATION_ONLY`**.
- Location: `x_m`, `y_m`, `longitude`, `latitude` — **`EXCLUDED_LOCATION_OR_LABEL`**.
- Labels: `known_iocg`, `label_status` — **`EXCLUDED_LOCATION_OR_LABEL`**.
- Predictors: `source_s6`, `driver_d3`, `pathway_p3`, `trap_t1b1` — **`PENDING_PROVENANCE`**.
- Coverage: `coverage_*`, `missing_*` (per feature) — **`COVERAGE_INDICATOR`** (not geological predictors).
`modelling_eligibility` values used in `phase1a_schema.json`: `INDEX_OR_VALIDATION_ONLY`, `EXCLUDED_LOCATION_OR_LABEL`,
`PENDING_PROVENANCE`, `COVERAGE_INDICATOR`. **No training‑eligible feature.** Coordinates, cell IDs, spatial groups,
labels and coverage indicators are **not** geological predictors; known‑deposit distance/density excluded; any
greenfield deposit filter applies **after** scoring.

### Feature provenance status (why `PENDING_PROVENANCE`)
Reviewed against **all 31 supplied criteria** (`docs/phases/p1/phase-a2/others/feature_eligibility_research.json`;
`docs/phases/p1/phase-a2/docs/FEATURE_SELECTION.md`; `docs/data/audit/FEATURE_ELIGIBILITY.md`):
**29 unresolved; P2a/P2b excluded** (documented buffer design explicitly invokes known IOCG positions; hanging‑wall/
footwall crustal‑boundary buffers); `Blank_raster` excluded; **GA component/final maps comparison‑only**; no training
feature cleared unconditionally; **criterion‑design leakage cannot be ruled out**; hidden label dependence unresolved;
**no feature is selected by its response at the 14 positives**; source‑specific effective resolution unknown;
Stewart **2019** (workbook) vs **2018** (metadata) citation difference not silently resolved; **no new features
added** (candidates P4 / T1c / S1b/S2/S3 only as future, still‑provenance‑checked options). The 2019 paper's
retrospective no‑deposit‑input statement does **not** override the brief's categorical rule. GA expert maps stay out.

---

## `phase1a_deposit_audit.parquet` — 29 × 9 label audit
One row per `Principal deposit group == "Iron oxide copper-gold"` record from `data/raw/149917_01_1.xlsx`.
Columns: `Deposit`, `Principal deposit group`, `Principal deposit type`, `Longitude`, `Latitude`, `x_m`, `y_m`
(EPSG:3577), `in_footprint`, `cell_id`.
**19 Tennant Creek‑type + 10 Ernest Henry‑type; `in_footprint=true` for 16;** two pairs share a cell → 14 unique
positives; **all 10 Ernest Henry‑type `in_footprint=false`**; 3 Tennant Creek‑type outside; some deposits are
combined records (e.g. *"Roseby (including Belford, Blackard, …)"*). **Significance:** exactly which known‑IOCG
records feed the positives; **no raster‑validity or datum proof here**; label provenance/class expansion UNVERIFIED.

## `phase1a_footprint_audit.parquet` — 29 × 42 footprint + raster‑validity audit
Same 29 records + `in_footprint`, `in_selected_cell`, `polygon_covers`, and **31 `valid_<CRITERION>_norm_int`**
boolean columns (all supplied inputs: S1b,S2,S3a,S3b,S4,S5,S6; D1a,D1b,D1c,D2a,D2b,D2c,D2d,D3; P1,P2a,P2b,P3,P4;
T1a,T1b1,T1b2,T1b3,T1b4,T1c1,T1c2,T1c3,T1c4,T2,T3). Verified: `in_selected_cell=16`, `polygon_covers=16`,
**0 `polygon_covers`↔`in_footprint` differences**; the 16 inside records are exactly `in_footprint=in_selected_cell=
polygon_covers=true`; **28/29 valid per raster**; single invalid row = **Osborne** (all 31 false; not in footprint);
**all 10 Ernest Henry records valid in all 31 but outside polygon**. **Significance:** diagnostics for
label‑vs‑footprint vs pixel coverage. **These 31 `valid_*` columns are not features**; most criteria `unresolved`,
P2a/P2b `excluded`, criterion‑design leakage unresolved; footprint modelling authority UNVERIFIED; point coverage ≠
whole‑raster equivalence; **fractional area coverage unfinished**.

## `phase1a_expert_comparison.parquet` — GA expert maps, **comparison‑only** (17,830 × 16)
`cell_id` (same 17,830, verified identical set) + per‑cell **mean** of five GA assessment outputs + `coverage_*`/
`missing_*`; no nulls; full coverage (boolean availability, not fractional/surveyed coverage). Sources
(`data/raw/TISA_IOCG_Prospectivity/IOCG_Prospectivity/`): `IOCG_Final.tif`, `IOCG_Final_D_norm.tif`,
`IOCG_Final_P_norm.tif`, `IOCG_Final_S_norm.tif`, `IOCG_Final_T_norm.tif`. Verified ranges:
`expert_iocg_final` 0.01–0.67 (mean 0.143); `expert_iocg_final_d_norm` 0.0005–1.0; `expert_iocg_final_p_norm`
0.0025–0.9361; `expert_iocg_final_s_norm` 0–0.7843; `expert_iocg_final_t_norm` 0–0.8075.
Schema `phase1a_expert_schema.json`: `role: comparison_only`, `aggregation: mean`, `training_allowed: false`.
**Significance:** benchmark your model against GA's own output on identical cells; **must NOT be used as model
inputs or labels; never joined into predictors; not evidence of source independence; no predictive performance
calculated.** Kept physically isolated from `phase1a_cells`; a test rejects component‑map‑masquerading‑as‑feature.
(GA component/final potential maps are comparison‑only by project rule + GA brief, even though the 2019 study notes
deposit points were excluded from its map calculation.) **These GA scores are not probabilities for this project.**

## `phase1a_expert_schema.json` (1,069 B)
Machine‑readable provenance for the 5 expert layers above. (On disk; currently git‑ignored.)

## `phase1a_schema.json` (5,854 B)
Per‑column dictionary for `phase1a_cells.parquet`: `type`, `units`, `role`, `meaning`, `source`,
`modelling_eligibility`. **Read before using columns.** Confirms labels/locations/blocks/coverage are not predictors
and the four predictors are `PENDING_PROVENANCE`; it is **not** a training schema.

## `phase1a_manifest.json` (979 B)
Run record: `resolution_m: 5000`; `datum_assumption: "GDA94"`; `grid_origin_m: [0,0]`; `footprint` path; `cells:
17830`; `labels` funnel (`named 1094`, `numeric_coordinates 1069`, `brief_bounds 178`, `iocg_group 29`,
`tennant_creek_type 19`, `ernest_henry_type 10`, `inside_footprint 16`, `unique_positive_cells 14`);
`feature_coverage` 17830 for each of `source_s6/driver_d3/pathway_p3/trap_t1b1`; `elapsed_seconds`; `files_bytes`
(8 generated artifacts; sizes match). **`datum_assumption`, not proof**; reference SHA‑256 in `WORK_LOG.md`;
DVC md5 in `.dvc`.

## `phase1a_spatial_verification.json` (5,589 B) — `status: VERIFIED_LOCAL`
- Polygon CRS **EPSG:4283**, `polygon_valid: true`, polygon bounds `[133.5, −21.0, 141.0, −15.0]` vs `assignment_bounds
  [130.25, −22.55, 142.12, −13.11]`.
- `counts` (= manifest funnel); `selected_cell_records: 16`; `contains_covers_differences: 0`.
- `raster_point_coverage`: 31 input rasters, **28 valid / 29 candidates** each (single invalid = Osborne, not in footprint).
- `datum_sensitivity`: **GDA94** (max shift 0); **GDA2020** (max shift **1.768 m**, accuracy 0.01; *"Inverse of GDA94 to
  GDA2020 (1) + Australian Albers"*); **WGS84** (max shift 0; *"unavailable until proj_trans is called"*; **may be an
  identity/ballpark transform**); **0 changed cell assignments in all three**.
- `subtype_counts`: Tennant Creek‑type 19 brief / 16 polygon / 16 selected; Ernest Henry‑type 10 brief / 0 / 0.
**Significance:** label‑to‑cell assignment robust to datum *in this test*; CRS roundtrip verified; **workbook datum
UNVERIFIED; footprint semantics an explicit assumption, not established modelling scope; point coverage ≠
whole‑raster equivalence.** TIFF vs FileGDB grids differ ~1 row/column + slight offset and **must not be mixed
without explicit alignment**; this table uses **TIFF counterparts consistently**; 4,096‑sample matching is not
whole‑raster equivalence. NoData `2,147,483,647`; **valid zero is data**.

## `*.dvc` (4 files)
DVC pointers (`md5`, `size`, `hash: md5`, `path`). Local cache `.dvc/cache`; `uv run dvc status` up‑to‑date; **no
remote**; `uv run dvc pull` needs a configured shared remote. Not data themselves.

---

## What this suggests for the project

1. **Phase 1A engineering is complete; Phase 1B is gated.** Reproducible (command + schema + manifest + DVC +
   SHA‑256 + tests + low‑RSS ~34 s build), but **not scientifically cleared**: footprint authority, label datum,
   source‑by‑source provenance/independence, criterion‑design leakage unresolved; **no approved training features;
   no Phase‑1B modelling authorised.** See `docs/phases/p1/phase-a2/docs/PHASE1B_HANDOFF.md`; **owner approval required.**
2. **Positive‑unlabelled framing.** Only `known_iocg`/`label_status`; unlabelled ≠ absent; **spatial honesty**:
   CV **≥50 km** blocks (`spatial_block_id`); **AUC vs unlabelled/background**, **capture at 5/10/20% area**,
   **success‑rate curves**, **held‑out deposit counts** (records *and* unique cells); fit imputation/scaling/label‑
   dependent selection **inside training folds**; no random‑CV headline; no pooled cross‑fold AUC on incomparable
   scales; **no calibrated probability claims**. With **14 positives in 4 adjacent blocks (1/4/1/8)**, metrics are
   unstable; **no held‑out Ernest Henry measurement in this footprint**.
3. **Four‑component S/D/P/T reference.** One provisional geophysical proxy per component (S6/D3/P3/T1b1); all valid
   in‑footprint; **provisional, pending provenance; not label‑independent proof**; don't select predictors by their
   response at positives; observed zeros/clustering are descriptive.
4. **GA expert maps are a yardstick.** `phase1a_expert_comparison` for benchmarking only; never features/labels.
5. **Carry forward caveats.** GDA94 datum *assumption*; stepped‑polygon footprint; Ernest Henry outside footprint;
   `Blank_raster` excluded; P2a/P2b design‑leakage exclusion; 29 unresolved criteria; unlabelled≠barren;
   valid≠surveyed; NoData≠zero; zero valid; **fractional coverage unfinished**; effective resolution unknown;
   quantization; TIFF/FileGDB grid offset; no known‑deposit‑derived features; no deposit‑distance features.
6. **Scores (future) are rankings, not probabilities.** No reserve/discovery claims; greenfield spacing + known‑
   deposit exclusion applied **after** scoring.

## Practical use

```python
import polars as pl
cells = pl.read_parquet("data/processed/phase1a_cells.parquet")          # 17,830 x 22
expert = pl.read_parquet("data/processed/phase1a_expert_comparison.parquet")  # comparison-only; DO NOT train on it
df = cells.join(expert, on="cell_id", how="left")                        # join on cell_id; keep OUT of predictors
# blocked CV key: cells["spatial_block_id"]; positives: cells.filter(pl.col("known_iocg"))
# honor coverage_* / missing_*; never treat missing as zero; labels are not features
```
- Read `phase1a_schema.json` before using columns; read `phase1a_manifest.json` / `phase1a_spatial_verification.json`
  for provenance; **do not** treat `PENDING_PROVENANCE`/`COVERAGE_INDICATOR`/`EXCLUDED_*`/`INDEX_OR_VALIDATION_ONLY`
  columns as model inputs; no training feature is approved.
- Verify integrity `uv run dvc status`; rebuild read‑only with the commands above; `git check-ignore` note above.

## Known caveats & open questions (UNVERIFIED / unfinished)

- **UNVERIFIED:** Appendix‑A **coordinate datum**; authorised IOCG‑class expansion; **footprint modelling semantics**
  (supplied stepped polygon vs required modelling mask); **source‑level parent provenance & label‑independence**;
  criterion‑design leakage; `Blank_raster`; source citation 2018 vs 2019; WGS84 identity transform; effective
  resolution; fractional coverage; whole‑raster equivalence; label datum vs raster datum exactness.
- **UNFINISHED:** fractional‑area coverage; full‑grid statistics for all 31 candidates; Phase‑1B validation design;
  **no Phase‑1B training**. **Osborne** has no valid pixels (not in footprint).
- **Known exclusions:** GA component/final maps; `Blank_raster`; P2a/P2b; known‑deposit‑derived features; deposit
  distance/density; label/location/coverage columns as predictors. **P2a/P2b** excluded by design, not just provenance.

## Related docs & lineage

- `docs/data/DATA_LINEAGE.md`; `docs/data/docs/1_DATA_DICTONARY.md`; `docs/data/docs/2_DATA_INTRO.md`;
  `docs/data/audit/FEATURE_ELIGIBILITY.md`; `docs/data/audit/SCIENTIFIC_AUDIT.md`.
- `docs/phases/p1/phase-a2/docs/PHASE1A_FINAL_REPORT.md`; `…/PHASE_1A_REPORT.md`; `…/PHASE_1A_ASSUMPTIONS.md`;
  `…/FEATURE_SELECTION.md`; `…/FEATURE_QUALITY_ANALYSIS.md`; `…/LABEL_AND_FOOTPRINT_ANALYSIS.md`; `…/PHASE1B_HANDOFF.md`
  (+ `docs/phases/p1/docs/PHASE_1A_REPORT.md`, `…/PHASE_1A_ASSUMPTIONS.md`; `docs/phases/p1/phase-a1/…`).
- `docs/phases/p1/phase-a2/others/feature_eligibility_research.json`; `…/others/phase1a_quality_summary.json`;
  `…/others/phase1a_feature_quality.csv`; `…/others/phase1a_feature_correlations.csv`; `docs/phases/p1/phase-a2/data/processed/`
  (historical output copy noted in `PHASE1A_FINAL_REPORT.md`; **current outputs are `data/processed/`**).
- `.agents/context/GOAL.md`; `.agents/context/WORK_LOG.md`; `.agents/prompts/p1/02-prompt-phase-a2.md`.
- `src/geomine_iocg_prospectivity/phase1a.py`; `scripts/verify_phase1a_spatial.py`; `scripts/phase1a_quality.py`; `tests/`.

**Source data © Geoscience Australia, CC BY 4.0.**
