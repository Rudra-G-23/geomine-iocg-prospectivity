# Learning and exploration notebooks

The runnable application pipeline lives in the Python package. These notebooks explain the
scientific/engineering journey and can be re-executed separately when their inputs exist.
A saved output belongs to its recorded environment/run; it is not automatically a fresh test.

Notebook-only dependencies are an optional extra: `uv sync --frozen --extra notebooks`.
The ordinary launcher synchronizes the core/development environment; request the notebook
extra again when returning to notebook work. If uv is only installed by the launcher, use
its `.tools/uv` interpreter/module instead of assuming uv is on the system PATH.

| Notebook | Purpose |
|---|---|
| `0_basic.ipynb` | Understand the source package and basic concepts. |
| `1_geospatial_data_exploration.ipynb` | Inspect real raster/vector structures with bounded reads. |
| `2_spatial_grid_and_feature_engineering.ipynb` | Learn the metric grid and aligned spatial features. |
| `3_mineral_prospectivity_model.ipynb` | Synthetic teaching model and spatial-validation ideas. |
| `4_real_feature_table_and_baseline.ipynb` | Actual regional feature table and geological baseline. |
| `5_spatial_ml_and_validation.ipynb` | Actual spatial ML comparison and limitations. |
| `Australian_Mineral_Deposits_EDA.ipynb` | Detailed workbook EDA using the local original XLSX. |

Do not serve notebook output as production data or quote synthetic teaching metrics as IOCG
performance. Build canonical artifacts with `python geomine.py pipeline`.
[Knowledge guide](../docs/data/docs/0_KNOWLEDGE_SOURCE.md) · [scientific report](../REPORT.md).
