Execute Phase 0.5: Data Access Resolution and Practical Learning.

Read AGENTS.md, .agents/context/GOAL.md, WORK_LOG.md, all data documentation, inventories, the assignment brief, and the four existing notebooks.

Do not restart the repository or create another series of notebooks.

The external review found that Phase 0 completed metadata discovery but did not successfully read real raster pixel values, construct a spatial feature table, or demonstrate a complete ML workflow.

Resolve these issues:

1. Fix Rasterio access using absolute resolved FileGDB subdataset paths. Check driver compatibility. If necessary, test bounded GDAL CLI extraction using gdal_translate. Do not load full raster stacks.
2. Read Metadata Statement180920.docx, the actual IOCG criteria workbook, and relevant official GA methodology and Appendix C.
3. Build a per-layer provenance and eligibility table. Distinguish permitted input/proxy rasters from prohibited GA assessment outputs. Normalization alone is not proof of leakage.
4. Resolve label datum, study footprint, raster masks, NoData semantics and grid deduplication where possible.
5. Repair outdated repository paths and documentation links following the directory restructuring.
6. Use Polars for tabular transformations, filtering, joins and Parquet storage.
7. Improve the existing four notebooks. Include real bounded raster visualizations, feature extraction, projected grids, spatial joins and a small ML-ready dataset where permitted.
8. Demonstrate geometric-mean baseline scoring, logistic regression predictions, spatial cross-validation, AUC, capture rates and explanations. If real-data eligibility remains blocked, teach these concepts using explicitly synthetic spatial data without claiming real validation results.
9. Execute and verify the notebooks without --allow-errors. Inspect their actual outputs, not only execution counts.
10. Update GOAL.md, WORK_LOG.md and 3_NEXT_STEP.md with verified findings and unresolved blockers.

Time-box the initial technical investigation to approximately two focused hours. Report external blockers rather than spending the entire assignment deadline on one inaccessible layer.

Do not start the production API, dashboard or chatbot yet. Stop after Phase 0.5 and report exactly what works, what remains blocked, and whether the project is ready for Phase 1.
