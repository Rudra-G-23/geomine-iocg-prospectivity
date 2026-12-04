"""Summarize the processed geological evidence without fitting a model."""

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import polars as pl

ROOT = Path(__file__).resolve().parents[1]


def main():
    table = pl.read_parquet(ROOT / "data/processed/phase-1a/phase1a_cells.parquet")
    schema = json.loads((ROOT / "data/processed/phase-1a/phase1a_schema.json").read_text())
    features = [n for n, s in schema.items() if s["role"] in ("predictor", "provisional_predictor")]
    out = ROOT / "docs/phases/p1/phase-a2/others"
    imgs = ROOT / "docs/phases/p1/phase-a2/imgs"
    out.mkdir(exist_ok=True, parents=True)
    imgs.mkdir(exist_ok=True, parents=True)
    rows = []
    positives = table.filter(pl.col("known_iocg"))
    for name in features:
        s = table[name]
        rows.append(
            dict(
                feature=name,
                min=s.min(),
                max=s.max(),
                mean=s.mean(),
                median=s.median(),
                std=s.std(),
                q05=s.quantile(0.05),
                q25=s.quantile(0.25),
                q75=s.quantile(0.75),
                q95=s.quantile(0.95),
                zero_count=(s == 0).sum(),
                zero_percent=100 * (s == 0).sum() / len(s),
                null_count=s.null_count(),
                nan_count=s.is_nan().sum(),
                unique_count=s.n_unique(),
                valid_coverage_count=table["coverage_" + name].sum(),
                positive_zero_count=(positives[name] == 0).sum(),
            )
        )
    pl.DataFrame(rows).write_csv(out / "phase1a_feature_quality.csv")
    correlations = table.select(features).corr()
    correlations.insert_column(0, pl.Series("feature", features))
    correlations.write_csv(out / "phase1a_feature_correlations.csv")
    blocks = (
        table.group_by("spatial_block_id")
        .agg(pl.len().alias("cells"), pl.col("known_iocg").sum().alias("positives"))
        .sort("spatial_block_id")
    )
    blocks.write_csv(out / "phase1a_block_counts.csv")
    summary = dict(
        rows=table.height,
        columns=table.width,
        features=features,
        positive_cells=positives.height,
        unlabelled_cells=table.height - positives.height,
        blocks=blocks.height,
        positive_blocks=blocks.filter(pl.col("positives") > 0).to_dicts(),
        positive_cells_with_any_zero=positives.filter(
            pl.any_horizontal([pl.col(n) == 0 for n in features])
        ).height,
        example_rows=table.head(3).to_dicts(),
    )
    (out / "phase1a_quality_summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    fig, axes = plt.subplots(len(features), 2, figsize=(11, 3 * len(features)), squeeze=False)
    for i, name in enumerate(features):
        axes[i, 0].hist(table[name].drop_nulls().to_numpy(), bins=40, color="#356a9a")
        axes[i, 0].set(title=name, xlabel="GA normalized criterion value", ylabel="Cell count")
        axes[i, 1].scatter(
            table["x_m"] / 1000,
            table["y_m"] / 1000,
            c=(table[name] == 0).cast(pl.Int8),
            s=2,
            cmap="coolwarm",
            vmin=0,
            vmax=1,
        )
        axes[i, 1].set(
            title="Zero values in red; other values in blue",
            xlabel="EPSG:3577 easting (km)",
            ylabel="Northing (km)",
            aspect="equal",
        )
    fig.tight_layout()
    fig.savefig(imgs / "phase1a_quality_distributions.png", dpi=150)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(7, 7))
    ax.scatter(
        table["x_m"] / 1000,
        table["y_m"] / 1000,
        c=(table["grid_row"] // 10 + table["grid_col"] // 10) % 2,
        cmap="Pastel1",
        s=3,
    )
    ax.scatter(
        positives["x_m"] / 1000,
        positives["y_m"] / 1000,
        c="black",
        marker="x",
        s=30,
        label="Positive cells",
    )
    ax.set(
        xlabel="EPSG:3577 easting (km)",
        ylabel="Northing (km)",
        title="50 km validation blocks and positive cells",
        aspect="equal",
    )
    ax.legend()
    fig.tight_layout()
    fig.savefig(imgs / "phase1a_positive_blocks.png", dpi=150)
    plt.close(fig)
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
