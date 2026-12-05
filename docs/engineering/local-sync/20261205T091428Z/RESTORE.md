# Restore mapping

The pre-synchronization backup is stored outside the checkout at `/home/rudra/learn/geomine-sync-backup-20261205T091428Z` to keep it out of test/lint discovery. The JSON manifest records each path, SHA-256, byte count and absolute backup location.

```bash
python3 - <<'PY'
import json, shutil
from pathlib import Path
out=Path("/home/rudra/learn/geomine-iocg-prospectivity/docs/engineering/local-sync/20261205T091428Z")
m=json.load(open(out/"BACKUP_MANIFEST.json"))
for p,r in m["files"].items():
    dst=Path(p); dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(r["backup_path"], dst)
print("restored", len(m["files"]), "files")
PY
```

Files recorded as deleted locally have no content to restore; use Git or the delivery source only after reviewing the decision row.
