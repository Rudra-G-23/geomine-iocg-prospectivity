# Pipeline implementation

`orchestrator.py` declares the ordered stages and required outputs; `raw.py` safely prepares
the official sources, including the nested archives; `provenance.py` handles records/hashes.
`inventory.py` produces the current inventory. Scientific grid/model code remains in its
existing package modules and is invoked in the declared sequence.

`distances.py`, `coverage.py`, `snapshot.py`, and `validation.py` connect downstream serving
artifacts. `footprints.py`, `quality.py`, `spatial_verification.py`, and the preserved
`legacy_*` helpers support prior analysis/compatibility. `basemap.py` is a specialist
rebuild utility; normal use consumes the bundled local basemap.

Run the complete workflow through `python geomine.py pipeline` from the repository root.
Do not recreate orchestration in a notebook or another shell script.
[Stage/data-flow guide](../../../docs/engineering/ARCHITECTURE.md).
