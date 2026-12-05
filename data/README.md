# Data ownership

| Area | Role | Generated? |
|---|---|---|
| [raw](raw/README.md) | Two original GA downloads, intact extraction and metadata. | Downloaded originals, immutable. |
| [processed](processed/README.md) | Aligned tables, inventories, distance/coverage/snapshot manifests and validation. | Yes. |
| `runs/` | Per-build provenance, stage logs, and outcome. | Yes. |
| [samples](samples/README.md) | Clearly labelled bounded/synthetic teaching material. | Historical examples. |

The app serves a validated bundle under `models/`; it does not inspect raw files on each
request. Never mix a manifest from one build with a table from another.
[Lineage](../docs/data/DATA_LINEAGE.md) · [architecture](../docs/engineering/ARCHITECTURE.md).
