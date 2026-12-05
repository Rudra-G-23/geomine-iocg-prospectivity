# Model versions and repeatable builds

## Three different identities

| Identity | Means | Example |
|---|---|---|
| Scientific `model_version` | The scoring definition, features, parameters, and interpretation. | Existing E2 `phase-b3-v1`. |
| Build `run_id` | One execution with exact inputs, code/configuration hashes, artifacts, and logs. | A timestamp-generated ID or `local-review-02`. |
| Container tag/digest | The packaged application code/runtime. | A future GHCR release tag or immutable digest. |

Rebuilding unchanged E2 produces a new build record, not a new scientific model. Updating
the frontend can change the image without changing a score. These distinctions prevent
an interface improvement from being presented as a new scientific result.

## Current storage

| Location | Role |
|---|---|
| `data/processed/` and phase result folders | Working outputs used by the sequential pipeline and existing notebooks. |
| `data/runs/<run_id>/` | Stage logs, command/provenance records, outcomes, and source/output identities. |
| `models/runs/<run_id>/bundle.json` | Manifest of a validated, preserved serving bundle. |
| `models/runs/<run_id>/data/...` and `docs/...` | Logical artifact paths retained inside that bundle. |
| `models/active.json` | Atomic pointer to the active validated serving build. |

The previous active bundle remains available when a new build fails. Activation occurs
after required checks, not when the first output file appears. API startup validates the
selected bundle, and all scientific readers use the same artifact root. Restart the app
after changing the active pointer; a running process intentionally holds one consistent
in-memory dataset.

```bash
python geomine.py pipeline --run-id review-2026-12-05
python geomine.py models list
python geomine.py models activate review-2026-12-05
docker compose restart app
```

Do not reuse a successful run ID for different bytes. Do not edit a completed bundle or
manually change its declared hashes. To preserve disk, review old runs deliberately before
removing them; automatic cleanup is not part of normal startup or shutdown.

## Adding a scientific model

The registry preserves and activates **compatible serving builds**. It is not a plug-in
system that can accept any arbitrary new estimator without code changes. Today the serving
contract and explanations explicitly understand the selected E2 baseline. Extend that
contract deliberately when adding a genuinely different scoring model.

1. **Write the scientific change first.** Document the hypothesis, permitted feature set,
   label filters, preprocessing, spatial split, comparison support, and selection rule.
   Give the configuration an explicit new scientific version.
2. **Implement reusable model code.** Put the training/scoring function or model class in
   the package. Keep file I/O and pipeline sequencing separate from pure score computation.
   Use a class when it owns fitted state; do not hide filesystem mutation in constructors.
3. **Evaluate before selection.** Fit preprocessing within folds. Retain the current
   baseline and GA comparison. Report spatial AUC, capture at 5/10/20%, success-rate curves,
   positive counts, missingness, and failures. Data inspected while choosing this model is
   development evidence, even if it was once called a holdout.
4. **Add faithful explanations.** A logistic model may explain a logit additively; a
   geometric baseline has a different decomposition. Define exactly how contributions
   relate to the returned score, test that relation, and expose the correct identity.
5. **Register a pipeline stage and artifact contract.** Declare required outputs, inputs,
   configuration, hashes, and run manifest. Include the files the runtime actually needs;
   do not leave a required model weight in an ignored personal directory.
6. **Extend API/frontend capabilities.** Validate new schemas and model identity, update
   `/meta`, explain missing capabilities, and prevent stale responses from mixing versions.
   Add a selector only when multiple model contracts are genuinely supported.
7. **Build and review a new bundle.** Validate a clean rebuild, compare its metrics and
   explanations to the prior version, then activate deliberately and restart the service.

Keep the positive-unlabelled interpretation, GA-map exclusion, deposit-distance exclusion,
datum uncertainty, and explicit coverage semantics. A higher metric on already inspected
development labels does not by itself establish a better exploration product.

## DVC and remote distribution

Historical `.dvc` files identify old data contents, but the supplied project has no shared
DVC remote. The current raw-data pipeline is the supported recovery path. If adding a
remote later, configure ownership/access, verify upload/download from a clean checkout,
and document the exact dataset versions; do not claim recoverability from pointer files
alone. Container images distribute code, while scientific bundles have their own identity.
