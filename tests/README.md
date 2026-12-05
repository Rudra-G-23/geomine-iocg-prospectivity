# Verification suites

Python tests exercise scientific equations, spatial splitting/labels, serving contracts,
API behavior, snapshot identity, grounding, and the new lifecycle/path/archive boundaries.
Use the real raw-data pipeline before claiming full dataset-backed integration coverage.
A skipped missing-data test is not a passed real-data test.

After setup, run `uv run pytest -q`. If the launcher installed uv only in `.tools/uv`, use
the project interpreter directly (`.venv/bin/python -m pytest -q` on Linux/WSL/macOS;
`.venv/Scripts/python.exe -m pytest -q` on Windows).

Frontend tests live with `frontend/src/`. See [frontend instructions](../frontend/README.md)
and [the current verification record](../docs/engineering/VERIFICATION.md).
