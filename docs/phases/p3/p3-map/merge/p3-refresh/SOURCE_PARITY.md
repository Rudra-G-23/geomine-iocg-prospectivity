# Scientific source and artifact parity

**Status: VERIFIED_LOCAL. Review date: 4 December 2026.**

The refresh preserves every existing snapshot file, every local basemap file, all bundled canonical Python modules, the original scientific inputs, the existing data adapters and the dependency locks. The restored full deposit-distance Parquet is a separate, verified addition. No snapshot was regenerated or edited to suggest that this new addition was an input to the original export.

The comparison baseline was the previous final Phase 3 map package. The four bundled canonical Python files were also checked directly against the corresponding files in the original reviewed Phase 2 archive, identified by marker `ebf2b1b2e71d10de85ab1a34b2af1a8283129d58`. This package contains those four required files, not the entire original backend repository.

## Exact tree comparisons

All three groups have **zero changed, added or removed files** relative to the previous package. Counts exclude generated `__pycache__` directories.

| Preserved group | Files | Bytes | Aggregate SHA-256 |
|---|---:|---:|---|
| `frontend/public/snapshot` | 345 | 72,908,985 | `93cfe4b8f37d7476b49e058f64b145213ebed97fbb6ac27d8d142031dd323f08` |
| `frontend/public/basemap` | 6 | 53,794 | `f4dd9ff880adca17f81058e5047cd4ad8eed243e74b8185dac73ad95422fd67c` |
| `src/geomine_iocg_prospectivity` | 4 | 34,485 | `1446223b47b9278159e0f6b6d30b92a30aa1cb722b111ce73601bc32378864bf` |

The snapshot group comprises the 344 original output files and their manifest. Its byte total includes the manifest; the export's historical `output_bytes` field counts the 344 outputs only. The basemap total includes its source manifest and licence notice as well as four GeoJSON files.

Each aggregate hash is SHA-256 of a UTF-8 string formed by sorting relative file paths and concatenating `relative_path`, NUL, decimal byte size, NUL, file SHA-256 and newline for every file. [source-parity.json](source-parity.json) records both baseline and current hashes, exact counts, comparison results and individual-file checks.

## Scientific inputs, adapters and dependency pins

Fourteen additional individual-file comparisons all matched. They include the serving-cell and deposit-audit Parquets, the Phase 2 distance manifest, the original feature configuration and B3 result manifest, `metrics.csv`, `greenfield_targets.csv`, both export/basemap scripts, the copied Phase 3 snapshot manifest and the dependency files below.

| File | Preserved SHA-256 |
|---|---|
| `data/processed/phase-b3/phase_b3_cells.parquet` | `761d744f037277ad40238e6505e5f297ca8bb46ec6a40c8af63d05c66403c81a` |
| `data/processed/phase-1b/phase1b_deposit_audit.parquet` | `49ec65c8a09392eaf5f089b3196cd24215ff50dc49fec589544f57d0b625ff52` |
| `frontend/package.json` | `b4b019c109e480a764d4098ef76bf22f743afb866f32c5a58bba728ea58b42fb` |
| `frontend/package-lock.json` | `245a29980c83696357b6ac4462bf69b6b31fb7b4d90cce1dfc4c73fcaa6cd322` |
| `frontend/.nvmrc` | `584f19ccde29925286e32f566a2aa06c89efb4e2eb2bb2fc9ea5d56e2d190ac4` |
| `requirements-export.txt` | `a3ed2488e5b82b2b178c4069c472769fc0ee1c4c213a098683505bb9738660ce` |

The six existing TypeScript data modules—`api`, `http`, `index`, `projection`, `snapshot` and `types`—also remain byte-identical. The refresh adds a shared terminology module alongside them. The original projection, containing-cell lookup, grid construction and snapshot-read implementation were preserved. The map still uses the locked OpenLayers Canvas renderer; no second renderer, animation framework or live model dependency was introduced.

## Restored distance table

The refresh now includes `data/processed/phase-b3/phase_b3_deposit_distances.parquet`: **257,371 bytes**, SHA-256 `96ce377aa721b6c6a6f0fcfbbeee71d0f6dacff9842efcd10d0dce5a5d26b509`. The previous package did not include it. Its bytes match the existing reviewed manifest and the newly supplied upload.

[DISTANCE_ARTIFACT_REVIEW.md](DISTANCE_ARTIFACT_REVIEW.md) records the original canonical-reader checks: 30,380 unique IDs, exact serving-cell membership, the expected two-column schema, finite nonnegative metre values, and exact parity with all 20 saved target distances. The reference set remains all 1,069 coordinate-valid workbook records across commodities. These distances are post-score filters, never predictors.

The snapshot still declares `targetMode: saved`; its historical manifest and metadata remain unchanged. Inclusion of the matching table does not imply that dynamic snapshot targets or a live backend were enabled. The workbook datum assumption remains unverified, and the workbook-to-distance calculation was not rerun.

## Scientific presentation review

The source review found the prepared answers bound to the preserved project fields: canonical explanations for the two acceptance locations; original ranks, scores and distances for the saved top five; and the E2 east/west metric rows. The resolver keeps a captured copy of each answer's model/source context and data, so later selections do not change an old answer. Anchored cell requests compare lookup and explanation IDs, model versions and scores; the saved-target example rejects other data modes or incompatible filter metadata.

The reviewed views preserve the relevant scientific distinctions: valid zero versus missing values, tied-zero percentiles versus geological evidence, positive cells versus deposit records, unlabelled cells versus negatives, criterion availability versus fractional coverage, and null thin coverage versus an assessed condition. The GA example requires a usable value and documented units and does not calculate a cross-scale difference or attribute it to an unsupported GA component.

Regional aggregates, drill-hole counts, current commodity prices and orebody probabilities remain unavailable. The analyst is visibly a deterministic demonstration with an exact alias allowlist, not a live LLM or `/ask` integration. Unknown text receives the specified unsupported-question response.

## Verification boundary

Byte parity establishes preservation of the existing results; it is not a new geological validation, a new model run or an independent confirmation of the original source assumptions. Frontend presentation and scripted-demo source intentionally changed and are outside the unchanged-source groups. Browser behaviour, contrast, motion, automated UI tests and clean-package build checks are reported separately in the refresh validation record.

This review did not start a live API, execute dynamic target selection, process raw rasters, retrain a model or connect an analyst service. No deployment, commit or publication is claimed.
