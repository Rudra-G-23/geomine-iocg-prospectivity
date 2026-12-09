# GeoMine documentation

Start with the [root README](../README.md) for installation. The guides below describe the
current repository. Phase reports remain dated evidence: a statement such as “API not
started” records that phase's state and is not the application's current capability.

## Current guides

| Need | Read |
|---|---|
| One agent-assisted setup | [Complete setup prompt](../.agents/prompts/setup/00-complete-setup.md) |
| Merge the delivery into an existing local checkout | [Safe synchronization prompt](../.agents/prompts/sync/01-sync-local-repository.md) |
| Understand input → model → API → map | [Architecture](engineering/ARCHITECTURE.md) |
| Start, stop, diagnose, or choose a provider | [Operations](engineering/OPERATIONS.md) and [container guide](../deploy/README.md) |
| Add, retain, activate, or compare versions | [Model versions](engineering/MODEL_VERSIONS.md) |
| Review the scientific result | [Compact report](product/REPORT.md) |
| Review the product refinement and local QA record | [Product refinement](product-refinement/PRODUCT_REFINEMENT.md) |
| See what was actually checked in this delivery | [Verification](engineering/VERIFICATION.md) |
| Find any supplied Markdown report | [Complete document index](engineering/DOCUMENT_INDEX.md) |
| Understand the reorganization and remaining risks | [Documentation audit](engineering/DOCUMENTATION_AUDIT.md) |
| Present the project in an interview | [Project story](product/PROJECT_STORY.md) and [video outline](product/DEMO_VIDEO.md) |

## Preserved evidence

- [Dataset lineage](data/DATA_LINEAGE.md), [data usage](data/DATA_USAGE.md), and
  [learning materials](data/README.md).
- [Scientific decisions](phases/p1/phase-b2/SCIENTIFIC_DECISIONS.md),
  [model selection](phases/p1/phase-b3/MODEL_SELECTION.md),
  [historical metrics](phases/p1/phase-b3/results/metrics.csv), and
  [success-rate curves](phases/p1/phase-b3/figures/success_curves.png).
- [Map integration evidence](phases/p3/p3-map/merge/integration-v3/INTEGRATION_REPORT.md)
  and [analyst evaluation record](phases/p3/p3-analyst/PHASE4_TEST_REPORT.md).
- [Source README before organization](archive/README_BEFORE_ORGANIZATION.md). It is a
  preserved snapshot, not the supported installation guide.

The older `docs/phases/p4/` references refer to the analyst documents now stored under
`docs/phases/p3/p3-analyst/`. The older `docs/phases/p3/merge/` references correspond to
`docs/phases/p3/p3-map/merge/`. Current links use the real locations; historical literal
paths remain evidence of the earlier layout.
