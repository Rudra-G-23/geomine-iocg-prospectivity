"""Buffered regional validation of positive-unlabelled geological rankings."""

import hashlib
import json
import pickle
import time
from pathlib import Path

import matplotlib
import numpy as np
import polars as pl
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from geomine_iocg_prospectivity.paths import ROOT

FEATURES = ["source_s6", "driver_d3", "pathway_p3", "trap_t1b1"]


def predictor_matrix(frame, columns=FEATURES):
    if list(columns) != FEATURES:
        raise ValueError("Only the frozen geological predictor allowlist is permitted")
    values = frame.select(columns).to_numpy()
    if not np.isfinite(values).all():
        raise ValueError("Complete geological support is required")
    return values


def spatial_splits(frame):
    x = frame["x_m"].to_numpy()
    for name, test, train in [("west", x < 600000, x >= 650000), ("east", x >= 600000, x < 550000)]:
        if set(frame.filter(test)["spatial_block_id"]) & set(
            frame.filter(train)["spatial_block_id"]
        ):
            raise ValueError("Spatial block leakage")
        yield name, train, test


def capture(y, scores, fraction):
    """Expected capture under uniform selection within the boundary tie."""
    y, scores = np.asarray(y), np.asarray(scores)
    if not 0 <= fraction <= 1 or len(y) != len(scores) or not np.isfinite(scores).all():
        raise ValueError("Invalid capture input")
    if y.sum() == 0:
        return None
    budget = fraction * len(y)
    if budget <= 0:
        return 0.0
    if budget >= len(y):
        return 1.0
    cutoff = np.sort(scores)[::-1][int(np.ceil(budget)) - 1]
    above = scores > cutoff
    tied = scores == cutoff
    captured = y[above].sum() + y[tied].sum() * (budget - above.sum()) / tied.sum()
    return float(captured / y.sum())


def fit_reference(x, y):
    if len(np.unique(y)) != 2:
        raise ValueError("Training requires positives and unlabelled cells")
    model = make_pipeline(
        StandardScaler(),
        LogisticRegression(C=1.0, class_weight="balanced", max_iter=2000, random_state=42),
    )
    return model.fit(x, y)


def fit_bagged(x, y, count=10):
    """Sample unlabelled training background with fixed seeds."""
    positives = np.flatnonzero(y == 1)
    background = np.flatnonzero(y == 0)
    models = []
    for seed in range(count):
        selected = np.concatenate(
            [
                positives,
                np.random.default_rng(seed).choice(
                    background, min(len(background), 20 * len(positives)), replace=False
                ),
            ]
        )
        models.append(fit_reference(x[selected], y[selected]))
    return models


def bagged_score(models, x):
    return np.mean([model.decision_function(x) for model in models], axis=0)


def map_plot(frame, column, path, title):
    fig, ax = plt.subplots(figsize=(8, 6))
    points = ax.scatter(
        frame["x_m"].to_numpy() / 1000,
        frame["y_m"].to_numpy() / 1000,
        c=frame[column],
        s=3,
        cmap="viridis",
        rasterized=True,
    )
    pos = frame.filter(pl.col("known_iocg"))
    ax.scatter(
        pos["x_m"].to_numpy() / 1000,
        pos["y_m"].to_numpy() / 1000,
        s=24,
        facecolors="none",
        edgecolors="red",
        linewidths=0.7,
    )
    ax.set(xlabel="Easting (km, EPSG:3577)", ylabel="Northing (km)", title=title, aspect="equal")
    fig.colorbar(points, ax=ax, label=column)
    fig.tight_layout()
    fig.savefig(path, dpi=150)
    plt.close(fig)


def run():
    started = time.monotonic()
    data = ROOT / "data/processed/phase-1b"
    out = ROOT / "docs/phases/p1/phase-b2"
    figures = out / "figures"
    results = out / "results"
    models = out / "model"
    for directory in (figures, results, models):
        directory.mkdir(exist_ok=True, parents=True)
    frame = pl.read_parquet(data / "phase1b_cells.parquet")
    base = pl.read_parquet(data / "phase1b_baseline.parquet")
    expert = pl.read_parquet(data / "phase1b_expert_comparison.parquet").select(
        "cell_id", "expert_iocg_final"
    )
    assert set(frame["cell_id"]) == set(base["cell_id"]) == set(expert["cell_id"])
    frame = frame.join(base, on="cell_id", validate="1:1").join(
        expert, on="cell_id", validate="1:1"
    )
    x = predictor_matrix(frame)
    y = frame["known_iocg"].to_numpy().astype(int)
    common = np.isfinite(frame["expert_iocg_final"].to_numpy()) & np.isfinite(
        frame["baseline_score"].to_numpy()
    )
    rows, curves, fold_records, coefficients = [], [], [], []
    oof = np.full(len(y), np.nan)
    bag_oof = np.full(len(y), np.nan)
    folds = np.where(frame["x_m"].to_numpy() < 600000, "west", "east")
    for name, train, test in spatial_splits(frame):
        model = fit_reference(x[train], y[train])
        oof[test] = model.decision_function(x[test])
        bag_oof[test] = bagged_score(fit_bagged(x[train], y[train]), x[test])
        support = test & common
        for feature, coefficient in zip(FEATURES, model[-1].coef_[0]):
            coefficients.append(
                {"fold": name, "feature": feature, "standardized_coefficient": float(coefficient)}
            )
        fold_records.append(
            {
                "fold": name,
                "train_cells": int(train.sum()),
                "train_positives": int(y[train].sum()),
                "test_cells": int(test.sum()),
                "test_positives": int(y[test].sum()),
                "common_cells": int(support.sum()),
                "common_positives": int(y[support].sum()),
                "test_blocks": frame.filter(test)["spatial_block_id"].n_unique(),
            }
        )
        for label, score in [
            ("logistic", oof),
            ("bagged_logistic", bag_oof),
            ("baseline", frame["baseline_score"].to_numpy()),
            ("ga_expert", frame["expert_iocg_final"].to_numpy()),
        ]:
            yy, ss = y[support], score[support]
            rows.append(
                {
                    "fold": name,
                    "model": label,
                    "auc_positive_vs_unlabelled": float(roc_auc_score(yy, ss))
                    if len(np.unique(yy)) == 2
                    else None,
                    "positives": int(yy.sum()),
                    "cells": len(yy),
                    **{f"capture_{int(f * 100)}": capture(yy, ss, f) for f in [0.05, 0.1, 0.2]},
                }
            )
            for f in np.linspace(0, 1, 101):
                curves.append(
                    {
                        "fold": name,
                        "model": label,
                        "area_fraction": float(f),
                        "capture": capture(yy, ss, f),
                    }
                )
    full = fit_reference(x, y)
    score = full.decision_function(x)
    percentile = pl.Series(score).rank("average").to_numpy() / len(score) * 100
    predicted = frame.with_columns(
        pl.Series("fold", folds),
        pl.Series("oof_logit", oof),
        pl.Series("bagged_oof_logit", bag_oof),
        pl.Series("ml_logit", score),
        pl.Series("ml_percentile", percentile),
    )
    scaled = full[0].transform(x)
    for i, feature in enumerate(FEATURES):
        predicted = predicted.with_columns(
            pl.Series("contribution_" + feature, scaled[:, i] * full[-1].coef_[0, i])
        )
    predicted.write_parquet(data / "phase1b_predictions.parquet")
    with (models / "logistic_model.pkl").open("wb") as stream:
        pickle.dump(full, stream)
    pl.DataFrame(rows).write_csv(results / "validation_metrics.csv")
    pl.DataFrame(curves).write_csv(results / "success_curves.csv")
    pl.DataFrame(coefficients).write_csv(results / "fold_coefficients.csv")
    predicted.select(
        "cell_id", "spatial_block_id", "x_m", "y_m", "known_iocg", "fold"
    ).write_parquet(data / "phase1b_folds.parquet")
    predicted.filter(pl.col("known_iocg")).sort("ml_percentile").write_csv(
        results / "known_deposit_cell_scores.csv"
    )
    import pandas as pd
    from pyproj import Transformer

    workbook = pd.read_excel(
        ROOT / "data/raw/149917_01_1.xlsx",
        sheet_name="Australia",
        usecols=["Deposit", "Longitude", "Latitude"],
    )
    coordinates = workbook[["Longitude", "Latitude"]].apply(pd.to_numeric, errors="coerce").dropna()
    locations = np.column_stack(
        Transformer.from_crs("EPSG:4283", "EPSG:3577", always_xy=True).transform(
            coordinates["Longitude"].to_numpy(), coordinates["Latitude"].to_numpy()
        )
    )
    locations = locations[np.isfinite(locations).all(axis=1)]
    xy = frame.select("x_m", "y_m").to_numpy()
    distances = np.full(len(xy), np.inf)
    for point in locations:
        distances = np.minimum(distances, np.linalg.norm(xy - point, axis=1))
    selected = []
    for i in np.argsort(-score, kind="stable"):
        if distances[i] >= 10000 and all(np.linalg.norm(xy[i] - xy[j]) >= 20000 for j in selected):
            selected.append(int(i))
        if len(selected) == 20:
            break
    predicted.with_columns(pl.Series("nearest_known_iocg_m", distances))[selected].with_row_index(
        "rank", offset=1
    ).with_columns(
        pl.lit(
            "High full-data logistic rank driven by permitted geological proxy combination; inspect source, energy, pathway and trap values"
        ).alias("reason")
    ).write_csv(results / "greenfield_targets.csv")
    for column, title in [
        ("ml_percentile", "Full-data logistic ranking (not held-out validation)"),
        ("expert_iocg_final", "Fixed GA expert comparison"),
        ("oof_logit", "Held-out logits: scales differ between regions"),
    ]:
        map_plot(predicted, column, figures / (column + ".png"), title)
    map_plot(
        predicted.with_columns((pl.col("fold") == "east").cast(pl.Int8).alias("fold_number")),
        "fold_number",
        figures / "spatial_folds.png",
        "Two regional folds; 50 km training boundary buffer",
    )
    low = predicted.filter(pl.col("known_iocg")).sort("ml_percentile").head(10)
    fig, ax = plt.subplots(figsize=(8, 5))
    ax.scatter(
        predicted["x_m"].to_numpy() / 1000,
        predicted["y_m"].to_numpy() / 1000,
        s=1,
        color="lightgray",
        rasterized=True,
    )
    ax.scatter(
        low["x_m"].to_numpy() / 1000,
        low["y_m"].to_numpy() / 1000,
        c=low["ml_percentile"].to_numpy(),
        vmin=0,
        vmax=100,
        cmap="magma",
        s=45,
        edgecolors="black",
    )
    ax.set(
        xlabel="Easting (km, EPSG:3577)",
        ylabel="Northing (km)",
        title="Ten known positive cells with lowest full-data ML percentiles",
        aspect="equal",
    )
    fig.tight_layout()
    fig.savefig(figures / "low_score_known_deposits.png", dpi=150)
    plt.close(fig)
    rank_ga = pl.Series(frame["expert_iocg_final"]).rank("average").to_numpy() / common.sum() * 100
    map_plot(
        predicted.with_columns(pl.Series("rank_difference", percentile - rank_ga)),
        "rank_difference",
        figures / "ml_ga_difference.png",
        "ML minus GA full-map percentile",
    )
    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    c = pl.DataFrame(curves)
    for ax, name in zip(axes, ["west", "east"]):
        for label in ["logistic", "bagged_logistic", "baseline", "ga_expert"]:
            sub = c.filter((pl.col("fold") == name) & (pl.col("model") == label))
            ax.plot(sub["area_fraction"], sub["capture"], label=label)
        ax.plot([0, 1], [0, 1], color="gray", linestyle=":")
        ax.set(
            title=name,
            xlabel="Fraction of shared evaluated area",
            ylabel="Fraction of positive cells captured",
        )
        ax.legend()
    fig.tight_layout()
    fig.savefig(figures / "success_curves.png", dpi=150)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(8, 4))
    for index, name in enumerate(["west", "east"]):
        vals = [r["auc_positive_vs_unlabelled"] for r in rows if r["fold"] == name]
        ax.bar(np.arange(4) + index * 0.35, vals, 0.35, label=name)
    ax.set_xticks(
        np.arange(4) + 0.175, ["Logistic", "Bagged logistic", "Geological baseline", "GA expert"]
    )
    ax.set(ylabel="AUC against unlabelled", ylim=(0, 1))
    ax.legend()
    fig.tight_layout()
    fig.savefig(figures / "model_comparison.png", dpi=150)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(8, 4))
    for name in ["west", "east"]:
        ax.plot(
            FEATURES,
            [r["standardized_coefficient"] for r in coefficients if r["fold"] == name],
            marker="o",
            label=name,
        )
    ax.axhline(0, color="gray")
    ax.set(
        ylabel="Coefficient per training standard deviation",
        title="Regional coefficient instability",
    )
    ax.legend()
    fig.tight_layout()
    fig.savefig(figures / "feature_contributions.png", dpi=150)
    plt.close(fig)
    summary = {
        "folds": fold_records,
        "metrics": rows,
        "runtime_seconds": time.monotonic() - started,
        "dataset_sha256": hashlib.sha256((data / "phase1b_cells.parquet").read_bytes()).hexdigest(),
        "method": "C=1 balanced logistic, standardization fitted inside training folds; no tuning; full unlabelled background; no calibrated probability",
        "additional_model": "Ten bagged logistic models per fold; fixed seeds 0-9; retain all training positives and sample up to 20 unlabelled cells per positive without replacement within each bag; average logits; no tuning",
        "tie_rule": "Fractional expected capture at exact area budget; uniform within boundary tie",
        "target_exclusion_deposit_count": len(locations),
        "target_rule": "At least 10 km from every coordinate-valid workbook deposit across all commodities, at least 20 km between centroid targets; full-data ranking, not validated discoveries",
    }
    import sklearn

    summary["model_manifest"] = {
        "feature_order": FEATURES,
        "intercept": float(full[-1].intercept_[0]),
        "sklearn_version": sklearn.__version__,
        "numpy_version": np.__version__,
        "hashes": {
            str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in [
                Path(__file__),
                data / "phase1b_cells.parquet",
                data / "phase1b_baseline.parquet",
                data / "phase1b_expert_comparison.parquet",
            ]
        },
    }
    (results / "validation_summary.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    run()
