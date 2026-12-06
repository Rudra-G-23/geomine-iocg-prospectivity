# Phase 1A final verification

Verdict: **NOT READY for Phase 1B**. The engineering table is reproducible, but footprint authority and predictor source independence remain unresolved. No model was trained. Review date: 2026-12-02.

| Quantity | Previous | Verified updated |
|---|---:|---:|
| Cells / columns | 17,830 / 22 | 17,830 / 22 |
| Provisional predictors | 4 | 4 |
| Training-eligible predictors | 0 | 0 |
| Positive / unlabelled cells | 14 / 17,816 | 14 / 17,816 |
| Blocks / positive-containing blocks | 207 / 4 | 207 / 4 |
| Separate expert comparison layers | 0 | 5 |

All supplied external-review findings were reproduced. All 14 positives have S6 zero; 11 have T1b1 zero. All four features have valid warped values everywhere in the retained grid. This is boolean availability, not fractional coverage or geological confidence.

The four-feature reference remains S6, D3, P3 and T1b1. No expansion is justified by the current independent-provenance evidence. The machine-readable [31-criterion review](../others/feature_eligibility_research.json) records unresolved and excluded decisions. GA outputs, undefined Blank_raster, deposit-derived predictors and design-dependent P2a/P2b remain outside training. See [feature selection](FEATURE_SELECTION.md).

All ten Ernest Henry-type records have valid raster samples but lie outside the supplied stepped polygon. Neither coordinate order nor datum changes explain the exclusion. The footprint is preserved as an explicit assumption, not established as the intended regional modelling scope. See [spatial analysis](LABEL_AND_FOOTPRINT_ANALYSIS.md).

The positive cells occupy four neighboring blocks, with counts 1, 4, 1 and 8. This severely limits independent regional validation. Multiplying the four component proxies makes every positive score zero; that exposes proxy incompleteness, not evidence that IOCG cannot occur there. See [quality analysis](FEATURE_QUALITY_ANALYSIS.md) for distributions, maps, examples and aggregation options.

## Reproduction and actual verification

```sh
OMP_NUM_THREADS=1 POLARS_MAX_THREADS=2 .venv/bin/python -m geomine_iocg_prospectivity.phase1a
.venv/bin/python scripts/verify_phase1a_spatial.py
.venv/bin/python scripts/phase1a_quality.py
.venv/bin/python -m unittest discover -s tests -v
```

The stale moved allowlist path was reproduced as a FileNotFoundError and repaired. The real build completed in 33.76 seconds, peak RSS 887,640 KiB, exit 0. Nine tests pass, including valid zero/NoData, CRS roundtrip, grid alignment, label deduplication, prohibited component-map rejection and expert-table isolation. The main Parquet remains 318,057 bytes and its SHA-256 is unchanged from the previous reference run.

Five IOCG_Final TIFF maps are averaged onto identical cell IDs in `docs/phases/p1/phase-a2/data/processed/phase1a_expert_comparison.parquet`, with source/role metadata in `phase1a_expert_schema.json`. These are comparison scores only, never joined into predictors or labels. Their companion coverage flags have the same boolean limitation. No predictive performance has been calculated.

Fractional area coverage and full-grid distributions for all 31 candidates remain unfinished. Exact effective resolution is unknown for several parent datasets; nominal fine pixel size must not be presented as independent detail. Existing teaching notebooks were inspected but not re-executed in this verification; no notebook content changed. Raw sources and the user's prompt relocation were preserved. No commits or publication were performed.

Next action: resolve the specific scientific questions in [the handoff](PHASE1B_HANDOFF.md), then obtain owner approval before modelling.
