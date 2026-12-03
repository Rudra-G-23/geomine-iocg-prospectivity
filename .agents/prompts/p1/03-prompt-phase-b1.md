# GeoMine — Phase 1A Closure and Phase 1B Preparation

The external review of commit 02eac73 is complete.

Phase 1A engineering and Phase A2 scientific investigation are accepted. Do not repeat the full geological audit.

## First: close the remaining engineering issues

- Correct outdated data paths in phase1a_quality.py and verify_phase1a_spatial.py.
- Consolidate duplicate feature allowlist configurations into one authoritative configuration.
- Separate permission to extract a feature from permission to use it in model training.
- Repair stale documentation and agent-context links.
- Ensure expert comparison schemas, manifests and dataset version information are reproducible.
- Verify DVC status and provide clean-checkout regeneration instructions without requiring paid storage.
- Correct manifest file-size bookkeeping.
- Run all relevant tests.

## Second: resolve the scientific decision gate

Prepare two documented footprint configurations:

1. Existing supplied investigation polygon.
2. Assignment regional bounding box intersected with a defensible valid-data coverage rule.

Compare geographical scope, grid size, feature coverage, deposit subtype counts and spatial block distributions.

Select the primary footprint using the assignment scope and geological data availability, not model performance or positive-label counts.

Use a risk-based feature eligibility assessment grounded in the existing 31-criterion research.

Distinguish direct leakage evidence, documented geological proxies with residual provenance uncertainty, and unsupported inputs.

Exclude P2a/P2b unless authoritative evidence resolves their identified leakage concern. Always exclude deposit-derived predictors and GA component/final potential maps from training.

Do not automatically approve every unresolved proxy, but do not require impossible proof of absolute historical independence.

Prepare a defensible predictor configuration covering all four mineral-system components where feasible.

Preserve valid zeros. Do not introduce an arbitrary epsilon or adjust features merely to improve scores at known deposits.

## Third: prepare Phase 1B

Without fitting a real-data production model yet:

- Design the knowledge-driven baseline.
- Design a regularized logistic regression or appropriate positive-unlabelled approach.
- Define spatial cross-validation using blocks of at least 50 km.
- Check positive counts and geographic separation in each proposed fold.
- Specify fold-local preprocessing.
- Define AUC against unlabelled background, capture rates at 5%, 10% and 20% area, and success-rate curves.
- Define fair comparison with GA expert scores on shared valid geographical support.
- Design model explanation and uncertainty outputs.

Create `docs/phases/p1/phase-b1/PHASE1B_PLAN.md`.

Update GOAL.md and WORK_LOG.md.

Finish with the frozen dataset proposal, recommended feature list, scientific assumptions, validation design and test results.

If the owner approves the documented footprint and eligibility decisions, proceed to Phase 1B modelling in the next session.

Do not perform another exhaustive audit or indefinitely block progress over immaterial uncertainties. Do not fabricate evidence or bypass leakage restrictions.
