"""Compatibility entry point; implementation lives in the Python package."""

from geomine_iocg_prospectivity.pipeline.spatial_verification import *  # noqa: F403
from geomine_iocg_prospectivity.pipeline.spatial_verification import main

if __name__ == "__main__":
    main()
