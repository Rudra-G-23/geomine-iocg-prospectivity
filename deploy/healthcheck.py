"""Container readiness: the same API used by the map must hold validated data."""

import json
import sys
from urllib.error import URLError
from urllib.request import urlopen


def main() -> int:
    try:
        with urlopen("http://127.0.0.1:8000/api/health", timeout=4) as response:
            body = json.load(response)
        return int(
            body.get("status") != "ok"
            or body.get("dataset_status") != "validated"
            or not body.get("cells")
            or not body.get("selected_model_version")
        )
    except (OSError, URLError, ValueError, TypeError):
        return 1


if __name__ == "__main__":
    sys.exit(main())
