# Compatibility commands

Reusable implementation lives in `src/geomine_iocg_prospectivity/`. These script names remain
available for old notebooks and documentation; new users should run the complete pipeline.

| Existing script | Canonical package responsibility |
|---|---|
| `inspect_data.py` | Pipeline inventory. |
| `unzip_raw.py` | Safe preparation of original/nested raw archives. |
| `run_phase1b.py` | Reference dataset, baseline and spatial ML entry points. |
| `build_phase2_distances.py` | `pipeline.distances`. |
| `build_phase4_coverage.py` | `pipeline.coverage`. |
| `export_phase3_snapshot.py` | `pipeline.snapshot`. |
| `build_phase3_basemap.py` | `pipeline.basemap`, specialist basemap regeneration. |
| `phase1a_quality.py` | `pipeline.quality`, historical reference audit. |
| `verify_phase1a_spatial.py` | `pipeline.spatial_verification`, historical grid/label audit. |

```bash
python geomine.py pipeline
```

Run this from the repository root; the launcher resolves the package environment and stage
order. Do not add new business logic to an entry-point wrapper.
