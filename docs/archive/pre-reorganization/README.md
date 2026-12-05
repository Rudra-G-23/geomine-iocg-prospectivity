# Recovery of original uploaded files

The main tree contains the reorganized implementation. This folder preserves earlier
material as evidence, not as current setup instructions.

- `original-changed-files.zip` holds the byte-for-byte uploaded version of every original
  file whose contents changed or whose path moved during this reorganization.
- `RECOVERY_INDEX.json` maps all preserved entries to original paths, byte counts, and SHA-256.
- `../../engineering/ORIGINAL_FILE_MANIFEST.json` inventories all 561 uploaded payload files.
  Original files absent from the recovery ZIP remain unchanged in the main repository.
- The former root and raw-data guides are retained separately where useful for review.
- `requirements-export.txt` is the retired independent snapshot-export environment. The
  current project uses `pyproject.toml` and `uv.lock`; do not install the old list over it.

The archive is a recovery record. Do not unpack it over the current checkout during normal
installation. The current synchronization prompt makes backups and merges local changes
rather than reverting them to either version blindly.
