"""Label-independent mineral-system scoring with explicit missing coverage."""

from pathlib import Path

import numpy as np
import polars as pl

COMPONENTS = {
    "source": "source_s6",
    "energy": "driver_d3",
    "pathway": "pathway_p3",
    "deposition": "trap_t1b1",
}


def geometric_score(values):
    """Equal-weight geometric mean; zero vetoes and missing remains missing."""
    values = np.asarray(values, dtype=float)
    if values.ndim != 2 or values.shape[1] != 4:
        raise ValueError("Expected four mineral-system components")
    if np.isinf(values).any():
        raise ValueError("Infinite component values are invalid")
    finite = np.isfinite(values)
    if np.any(finite & ((values < 0) | (values > 1))):
        raise ValueError("Component values must lie in [0, 1]")
    return 100 * np.prod(values, axis=1) ** 0.25


def score_baseline(frame):
    """Normalize documented 0-1000 criterion scores without fitted parameters."""
    components = frame.select(
        [
            pl.col(column).cast(pl.Float64).truediv(1000).alias(f"component_{name}")
            for name, column in COMPONENTS.items()
        ]
    )
    scores = geometric_score(components.to_numpy())
    return (
        frame.select("cell_id")
        .hstack(components)
        .with_columns(pl.Series("baseline_score", scores, nan_to_null=True))
    )


def run(root):
    """Write component scores and maps from the frozen Phase 1B table."""
    root = Path(root)
    frame = pl.read_parquet(root / "data/processed/phase-1b/phase1b_cells.parquet")
    scored = score_baseline(frame)
    scored.write_parquet(root / "data/processed/phase-1b/phase1b_baseline.parquet")
    return scored


if __name__ == "__main__":
    from geomine_iocg_prospectivity.paths import ROOT

    run(ROOT)
