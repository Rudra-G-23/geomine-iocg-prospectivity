# GeoMine Python package

| Area | Responsibility |
|---|---|
| `cli.py` | User lifecycle commands. |
| `paths.py`, `registry.py`, `runtime.py` | Root resolution, independent integrity checks, serving bundle selection and validation. |
| [pipeline](pipeline/README.md) | Raw inputs, stage ordering, provenance, exports, and validation. |
| `phase1a.py`, `phase1b_dataset.py` | Historical polygon and current regional feature/label builders. |
| `baseline.py`, `spatial_ml.py`, `phase_b3.py` | Scientific scoring, comparisons, and spatial validation. |
| `serving_contract.py`, `explanation.py` | Validated data interface and faithful explanation. |
| `api.py`, `analyst_app.py`, `web_app.py` | Scientific API, analyst mounting, production UI/API wrapper. |
| [analyst](analyst/README.md) | API evidence, provider orchestration, numeric grounding, evaluation. |

Keep scientific functions reusable and testable. Add a model only with an explicit artifact,
version, evaluation, and explanation contract. [Extension guide](../../docs/engineering/MODEL_VERSIONS.md).
