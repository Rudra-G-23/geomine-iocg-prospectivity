"""Explainable IOCG prospectivity data pipeline and application."""


def main() -> int:
    """Retain the original package entry point for existing installations."""
    from .cli import main as cli_main

    return cli_main()
