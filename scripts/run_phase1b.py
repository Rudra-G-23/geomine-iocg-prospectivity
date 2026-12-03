"""Run Phase 1B dataset, baseline, and spatial validation in order."""

import os
import subprocess
import sys


def main():
    environment = os.environ.copy()
    environment.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1", POLARS_MAX_THREADS="2")
    for module in (
        "geomine_iocg_prospectivity.phase1b_dataset",
        "geomine_iocg_prospectivity.baseline",
        "geomine_iocg_prospectivity.spatial_ml",
    ):
        subprocess.run([sys.executable, "-m", module], check=True, env=environment)


if __name__ == "__main__":
    main()
