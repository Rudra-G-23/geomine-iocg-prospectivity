# Deletions, replacements and exclusions

Status: **VERIFIED_LOCAL**. Date: 2026-12-05 (UTC).

## Deletions

No repository file was deleted, renamed or truncated by the Phase 3 integration. No raw
source, processed Parquet, DVC pointer, DVC cache object, model artifact, notebook,
screenshot or historical phase report was removed. No donor file was modified or deleted.

## Replaced or merged files

Six shared text files existed in the local repository, the Phase 3 review archive and the
V3 donor with different bytes. They were merged by meaning, not replaced wholesale:

- `README.md`
- `AGENTS.md`
- `.gitignore`
- `.agents/context/GOAL.md`
- `.agents/context/WORK_LOG.md`
- `docs/data/DATA_LINEAGE.md`

Every pre-merge copy is preserved at:

```text
/home/rudra/backups/geomine-p3-merge-20261205T040146Z/files/
```

`RESTORE_MANIFEST.json` in that directory records the original path, backup path, byte count
and SHA-256 for each file. To restore one, copy it back to the repository root and re-run the
affected checks.

## Excluded from the copy

These donor files were intentionally not copied. They were not deleted from the donor.

| Excluded item | Reason |
|---|---|
| `*:Zone.Identifier` sidecars | Windows download metadata, not application data. Their absence does not affect runtime behavior. |
| Donor partial Python package | The canonical local package is complete and the four shared modules are byte-identical. Copying the subset would create a duplicate package. |
| Donor `ruff.toml` | The root `pyproject.toml` already configures Ruff for Python 3.13; a root donor config would override the canonical policy. |
| `node_modules` and dependency internals | Recreated by `npm ci` from the locked `package-lock.json`; not source. |
| Donor wrapper directory | Normalized away when copying; the repository root is the application root. |

`FILE_DECISIONS.csv` records the action and reason for each imported group, including the
excluded items.

## Generated assets kept but ignored

These are present in the working tree for offline use but are intentionally ignored by Git:

- `frontend/public/snapshot/` (345 files, about 73 MB)
- `frontend/dist/` (355 files, rebuilt from source)
- `frontend/node_modules/`
- dependency and Python caches

They are recoverable from the donor package at
`/home/rudra/projects/geomine-ui-inspect-v3` or by deliberate regeneration. They are not
claimed to be present in a fresh Git clone.

## Verification

| Check | Result |
|---|---|
| Repository files deleted | 0 |
| Donor files modified or deleted | 0 |
| `*:Zone.Identifier` files copied | 0 |
| Backup manifest present | Yes |
| `FILE_DECISIONS.csv` rows | 41 |

See `MERGE_AUDIT.md` for the byte comparisons and `INTEGRATION_REPORT.md` for the full check
record.
