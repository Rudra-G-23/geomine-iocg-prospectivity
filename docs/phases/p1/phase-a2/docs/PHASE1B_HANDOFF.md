# Phase 1B handoff

**NOT READY. Stop for owner review.** No production model, API, dashboard or analyst was started.

Questions for the GeoMine team (draft only, not sent):

1. Is the supplied stepped Minerals FutureX investigation polygon the intended modelling boundary, or should the regional brief box intersect valid geological coverage define the footprint? All ten Ernest Henry records have valid input coverage but are outside that polygon.
2. What horizontal datum and coordinate epoch apply to Appendix A? Tested GDA94/GDA2020/WGS84 assumptions preserve all 29 cell assignments at 5 km, but do not establish the original datum.
3. Can you provide version-specific construction/constraint provenance for AusLAMP, AusREM and the magnetic/gravity inversion proxies, including whether known IOCG locations influenced their thresholds or constraints?

Retain the existing four-feature extraction as a reference. Training eligibility is separately empty in the allowlist; consult the 31-criterion research configuration before expanding. Do not choose features or the footprint based on full-label score performance.

After evidence resolution and owner approval: freeze scope and eligibility; complete fractional coverage and any additional candidate extraction; predeclare within-component proxy aggregation; construct spatial folds of at least 50 km. Only four neighboring blocks contain positives (1, 4, 1, 8), so a nominal five-fold split cannot place positives in every fold. Report per-fold held-out counts, undefined AUC explicitly, fold-local preprocessing, capture at 5/10/20 percent area and success curves against unlabelled background. Compare expert maps on shared valid support. Neither high AUC nor a geological ranking is a discovery probability.

See PHASE1A_FINAL_REPORT.md for commands, measured resource use and unfinished checks.
