"""Compatibility entry point; implementation lives in the Python package."""

from geomine_iocg_prospectivity.pipeline.coverage import *  # noqa: F403
from geomine_iocg_prospectivity.pipeline.coverage import main

if __name__ == "__main__":
    main()
