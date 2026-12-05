"""Compatibility command: prepare official raw inputs without moving archives."""

from geomine_iocg_prospectivity.pipeline.raw import *  # noqa: F403
from geomine_iocg_prospectivity.pipeline.raw import main

if __name__ == "__main__":
    main()
