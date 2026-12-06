# Serving build registry

Each successful validated pipeline run preserves a bundle under `runs/<run_id>/`.
`active.json` selects the build the next API process loads. Bundles keep input/output
identity and logical artifact paths; do not hand-edit completed bundles or their hashes.

```bash
python geomine.py models list
python geomine.py models activate RUN_ID
docker compose restart app
```

Build identity is different from the scientific `phase-b3-v1` model version.
[Version contract and future models](../docs/engineering/MODEL_VERSIONS.md).
