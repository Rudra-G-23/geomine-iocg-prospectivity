#!/usr/bin/env python3
"""Compatibility entry point; implementation lives in the installable package."""

from geomine_iocg_prospectivity.analyst.evaluation import check, main  # noqa: F401

if __name__ == "__main__":
    raise SystemExit(main())
