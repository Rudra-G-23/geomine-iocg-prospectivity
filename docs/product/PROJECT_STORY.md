# From public geology to an explainable exploration workspace

GeoMine started with a practical question: where should an exploration geologist look next,
and how can the application explain that recommendation without pretending to know where
an undiscovered orebody lies? The work connects geological inputs, reproducible processing,
careful validation, a map, and an analyst that can show its evidence.

## 1. Learn the sources before choosing the model

The archive contains input criteria, expert prospectivity outputs, metadata, and geographic
containers. They are not interchangeable training columns. The workbook supplies known
deposit records, but every unlabelled location remains a location of unknown mineral status.

[The knowledge guide](../data/docs/0_KNOWLEDGE_SOURCE.md) explains the geology and GIS concepts.
[The original audit](../phases/p0/audit/SCIENTIFIC_AUDIT.md) records what was observed and what
remained uncertain. The [notebooks](../../notebooks/README.md) show the learning path.

## 2. Investigate a surprising footprint result

The first supplied-polygon grid excluded all ten Ernest Henry-type candidates. The team
did not silently widen the study area: the recorded reviewer clarification approved using
the full input-raster coverage. That decision changed the useful modelling footprint while
leaving the smaller reference run available for comparison.

[Footprint comparison](../phases/p1/phase-b1/FOOTPRINT_COMPARISON.md) ·
[decision record](../phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md)

## 3. Report the model that failed to transfer

The four-feature baseline and data-driven alternatives were tested with spatial separation.
An eight-feature expansion reduced the baseline's zero-response ties but did not solve the
ML transfer problem. E2 was retained as an interpretable development ranking. The weak ML
results remain in the report instead of being removed from the story.

![Historical selected E2 ranking](../phases/p1/phase-b3/figures/selected_baseline_map.png)

This figure is a preserved scientific result, not evidence of ore presence. Read the
[model improvement report](../phases/p1/phase-b3/MODEL_IMPROVEMENT_REPORT.md) and
[compact validation report](../../REPORT.md) for counts, held-out metrics, and caveats.

## 4. Make a click explain the actual score

The API returns the four component maxima, eight source criteria, limiting evidence, and
coverage. The map retains zero, missing, and outside-support distinctions. Targets apply
known-deposit exclusion and spacing only after scoring. Both UI and analyst read through
the same API, so a rendered answer has one identifiable source.

![Historical Inspect V3 API-mode screenshot](../phases/p3/p3-map/merge/integration-v3/evidence/api-mode-r-451_c175.png)

The screenshot was captured during the recorded earlier map integration. It is not a claim
that a new container or provider was browser-tested during this reorganization.
[Capture context](../phases/p3/p3-map/merge/integration-v3/evidence/README.md).

## 5. Treat unsupported answers as an expected product state

The analyst has no drillhole, assay, tenure, or current-price database. It must say so.
Provider output is accepted only when its selected facts and numbers pass the grounding
boundary. A deterministic answer is clearly identified when the model is unavailable or
rejected. That distinction matters when presenting the historical 9/10 acceptance result:
one coverage question was blocked and no successful live-model answer was established.

[Analyst design](../phases/p3/p3-analyst/PHASE4_IMPLEMENTATION.md) ·
[historical evaluation](../phases/p3/p3-analyst/PHASE4_TEST_REPORT.md)

## 6. Make the work reproducible for the next person

The organized repository introduces one data-build command, one Docker startup command,
explicit artifact lineage, preserved build versions, and a safe local sync prompt. Package
modules own reusable behavior; scripts are entry points. Current guides explain the
supported workflow, while old reports remain dated evidence of how decisions evolved.

[Architecture](../engineering/ARCHITECTURE.md) · [versioning](../engineering/MODEL_VERSIONS.md) ·
[actual verification](../engineering/VERIFICATION.md) · [future work](ROADMAP.md)

## Presenting this work

Use the [five-minute outline](DEMO_VIDEO.md) to record the actual application. A planned
GitHub Pages version can combine this narrative, the existing figures, the demo video, and
links back to detailed evidence. The story page is a separate static showcase; the
interactive data/API/LLM product still runs through the documented local application.
See [the publication plan](SHOWCASE.md).
