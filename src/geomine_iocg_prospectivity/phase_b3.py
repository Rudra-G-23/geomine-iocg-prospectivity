"""Frozen exploratory Phase 1B.5 extraction, validation and serving artifacts."""

import json
import pickle
import time
from pathlib import Path

import matplotlib
import numpy as np
import polars as pl
from rasterio.transform import from_origin
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from geomine_iocg_prospectivity.phase1b_dataset import RAW, ROOT, extract_feature, sha256_file
from geomine_iocg_prospectivity.spatial_ml import capture, spatial_splits

matplotlib.use("Agg")
import matplotlib.pyplot as plt

CONFIG = ROOT / "docs/phases/p1/phase-b3/feature_config_v1.json"
OUT = ROOT / "docs/phases/p1/phase-b3"
DATA = ROOT / "data/processed/phase-1b"
B3_DATA = ROOT / "data/processed/phase-b3"
ALLOWED = {
    "source_s6": "S6_norm_int",
    "source_s2": "S2_norm_int",
    "driver_d3": "D3_norm_int",
    "driver_d1a": "D1a_norm_int",
    "pathway_p3": "P3_norm_int",
    "pathway_p4": "P4_norm_int",
    "trap_t1b1": "T1b1_norm_int",
    "trap_t1c4": "T1c4_norm_int",
}


def load_config(path=CONFIG):
    config = json.loads(Path(path).read_text())
    entries = config["features"]
    mapping = {entry["column"]: entry["layer"] for entry in entries}
    if len(entries) != len(mapping) or mapping != ALLOWED:
        raise ValueError("Feature configuration differs from the reviewed v1 allowlist")
    components = config["components"]
    if set(components) != {"source", "energy", "pathway", "deposition"}:
        raise ValueError("Four geological components are required")
    if sorted(sum(components.values(), [])) != sorted(mapping):
        raise ValueError("Every eligible feature must belong to one component")
    return config


def component_scores(values, groups):
    """Return alternative-mechanism scores and complete-coverage flags."""
    x = np.asarray(values, dtype=float)
    if x.ndim != 2 or not np.all((~np.isfinite(x)) | ((x >= 0) & (x <= 1000))):
        raise ValueError("Criteria must be finite values in [0, 1000] or missing")
    scores, covered = [], []
    for indices in groups:
        part = x[:, indices]
        any_valid = np.isfinite(part).any(axis=1)
        complete = np.isfinite(part).all(axis=1)
        score = np.max(np.where(np.isfinite(part), part, -np.inf), axis=1) / 1000
        score[~any_valid] = np.nan
        scores.append(score)
        covered.append(complete)
    return np.column_stack(scores), np.column_stack(covered)


def geometric_score(components):
    c = np.asarray(components, dtype=float)
    if c.ndim != 2 or c.shape[1] != 4:
        raise ValueError("Four components are required")
    if np.any(np.isfinite(c) & ((c < 0) | (c > 1))):
        raise ValueError("Component scores must lie in [0, 1]")
    return 100 * np.prod(c, axis=1) ** 0.25


def fit_model(x, y):
    return make_pipeline(
        SimpleImputer(strategy="median"),
        StandardScaler(),
        LogisticRegression(C=1, class_weight="balanced", max_iter=2000, random_state=42),
    ).fit(x, y)


def fit_bags(x, y, count=10):
    positive = np.flatnonzero(y == 1)
    background = np.flatnonzero(y == 0)
    if not len(positive) or not len(background):
        raise ValueError("Both positive and unlabelled training cells are required")
    result = []
    for seed in range(count):
        sample = np.random.default_rng(seed).choice(
            background, min(len(background), 20 * len(positive)), replace=False
        )
        chosen = np.r_[positive, sample]
        result.append(fit_model(x[chosen], y[chosen]))
    return result


def ensemble_explanation(models, x):
    """Mean intercept and contributions exactly reconstruct mean decision score."""
    contributions = []
    intercepts = []
    for model in models:
        z = model[1].transform(model[0].transform(x))
        contributions.append(z * model[2].coef_[0])
        intercepts.append(model[2].intercept_[0])
    mean_contributions = np.mean(contributions, axis=0)
    mean_intercept = float(np.mean(intercepts))
    score = np.mean([model.decision_function(x) for model in models], axis=0)
    if not np.allclose(mean_intercept + mean_contributions.sum(axis=1), score, atol=1e-10):
        raise ValueError("Ensemble explanation does not reconstruct its score")
    return score, mean_intercept, mean_contributions


def extract(frame, config):
    rows = frame["grid_row"].to_numpy()
    cols = frame["grid_col"].to_numpy()
    transform = from_origin(cols.min() * 5000, (rows.max() + 1) * 5000, 5000, 5000)
    shape = (int(rows.max() - rows.min() + 1), int(cols.max() - cols.min() + 1))
    for entry in config["features"]:
        name = entry["column"]
        if name in frame.columns:
            continue
        path = RAW / "IOCG_Input_Data" / f"{entry['layer']}.tif"
        frame = frame.join(extract_feature(path, transform, shape, frame, name), on="cell_id")
    return frame


def metrics(y, scores, mask, fold, model):
    yy, ss = y[mask], scores[mask]
    valid = np.isfinite(ss)
    yy, ss = yy[valid], ss[valid]
    unique, counts = np.unique(ss, return_counts=True)
    return {
        "fold": fold,
        "model": model,
        "cells": len(ss),
        "positives": int(yy.sum()),
        "auc": float(roc_auc_score(yy, ss)) if np.unique(yy).size == 2 else None,
        "capture_5": capture(yy, ss, 0.05),
        "capture_10": capture(yy, ss, 0.1),
        "capture_20": capture(yy, ss, 0.2),
        "zero_scores": int(np.count_nonzero(ss == 0)),
        "cells_in_ties": int(counts[counts > 1].sum()),
        "distinct_scores": len(unique),
    }


def main():
    started = time.monotonic()
    config = load_config()
    results = OUT / "results"
    figures = OUT / "figures"
    for path in (results, figures, B3_DATA):
        path.mkdir(parents=True, exist_ok=True)
    reference = pl.read_parquet(DATA / "phase1b_cells.parquet")
    frame = extract(reference, config)
    if (
        frame.height != reference.height
        or frame["cell_id"].to_list() != reference["cell_id"].to_list()
    ):
        raise ValueError("Reference footprint or cell order changed")
    columns = [f["column"] for f in config["features"]]
    x = frame.select(columns).to_numpy().astype(float)
    groups = [[columns.index(f) for f in names] for names in config["components"].values()]
    components, covered = component_scores(x, groups)
    improved = geometric_score(components)
    baseline = pl.read_parquet(DATA / "phase1b_baseline.parquet")
    expert = pl.read_parquet(DATA / "phase1b_expert_comparison.parquet")
    frame = frame.join(baseline.select("cell_id", "baseline_score"), on="cell_id").join(
        expert.select("cell_id", "expert_iocg_final"), on="cell_id"
    )
    if not np.array_equal(frame["cell_id"].to_numpy(), reference["cell_id"].to_numpy()):
        raise ValueError("Joined reference rows changed order")
    y = frame["known_iocg"].to_numpy().astype(int)
    ga = frame["expert_iocg_final"].to_numpy()
    old = frame["baseline_score"].to_numpy()
    shared = np.isfinite(ga) & np.isfinite(old) & np.isfinite(improved)
    oof = np.full((len(y), 2), np.nan)
    rows, curves, failures, folds = [], [], [], []
    for name, train, test in spatial_splits(frame):
        model = fit_model(x[train], y[train])
        bags = fit_bags(x[train], y[train])
        oof[test, 0] = model.decision_function(x[test])
        oof[test, 1] = ensemble_explanation(bags, x[test])[0]
        support = test & shared
        folds.append(
            {
                "fold": name,
                "train_cells": int(train.sum()),
                "train_positives": int(y[train].sum()),
                "test_cells": int(test.sum()),
                "test_positives": int(y[test].sum()),
                "shared_cells": int(support.sum()),
                "shared_positives": int(y[support].sum()),
            }
        )
        for label, scores in (
            ("e0_baseline", old),
            ("e2_baseline", improved),
            ("e3_logistic", oof[:, 0]),
            ("e3_bagged", oof[:, 1]),
            ("ga_expert", ga),
        ):
            rows.append(metrics(y, scores, support, name, label))
            for area in np.linspace(0, 1, 101):
                curves.append(
                    {
                        "fold": name,
                        "model": label,
                        "area_fraction": float(area),
                        "capture": capture(y[support], scores[support], float(area)),
                    }
                )
            if label in ("e3_logistic", "e3_bagged", "e2_baseline"):
                rank = (
                    pl.Series(scores[support]).rank("average").to_numpy() / int(support.sum()) * 100
                )
                ids = frame.filter(support)["cell_id"].to_numpy()
                for cell, percentile in zip(ids[y[support] == 1], rank[y[support] == 1]):
                    failures.append(
                        {
                            "fold": name,
                            "model": label,
                            "cell_id": cell,
                            "held_out_percentile": float(percentile),
                        }
                    )
    pl.DataFrame(rows).write_csv(results / "metrics.csv")
    pl.DataFrame(curves).write_csv(results / "success_curves.csv")
    pl.DataFrame(failures).write_csv(results / "held_out_positive_ranks.csv")
    full_bags = fit_bags(x, y)
    score, intercept, contribution = ensemble_explanation(full_bags, x)
    percentile = pl.Series(score).rank("average").to_numpy() / len(score) * 100
    names = list(config["components"])
    output = frame.with_columns(
        pl.Series("improved_baseline_score", improved, nan_to_null=True),
        pl.Series(
            "selected_percentile",
            pl.Series(improved).rank("average").to_numpy() / len(improved) * 100,
        ),
        pl.Series("bagged_logit", score),
        pl.Series("bagged_percentile", percentile),
        pl.lit(intercept).alias("bagged_intercept"),
    )
    for i, name in enumerate(names):
        output = output.with_columns(
            pl.Series(f"component_{name}", components[:, i], nan_to_null=True),
            pl.Series(f"complete_{name}", covered[:, i]),
        )
    for i, name in enumerate(columns):
        output = output.with_columns(pl.Series(f"contribution_{name}", contribution[:, i]))
    output = output.with_columns(pl.lit(config["version"]).alias("model_version"))
    output.write_parquet(B3_DATA / "phase_b3_cells.parquet")
    with (results / "bagged_model.pkl").open("wb") as stream:
        pickle.dump(full_bags, stream)
    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    for ax, fold in zip(axes, ("west", "east")):
        for label in ("e0_baseline", "e2_baseline", "e3_logistic", "e3_bagged", "ga_expert"):
            sub = [r for r in curves if r["fold"] == fold and r["model"] == label]
            ax.plot([r["area_fraction"] for r in sub], [r["capture"] for r in sub], label=label)
        ax.set(xlabel="Area fraction", ylabel="Held-out positive capture", title=fold)
        ax.legend(fontsize=7)
    fig.tight_layout()
    fig.savefig(figures / "success_curves.png", dpi=150)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist([old, improved], bins=40, label=["E0", "E2"], log=True)
    ax.set(xlabel="Baseline score", ylabel="Cells (log scale)", title="Baseline distributions")
    ax.legend()
    fig.tight_layout()
    fig.savefig(figures / "baseline_distributions.png", dpi=150)
    plt.close(fig)
    fig, axes = plt.subplots(2, 2, figsize=(9, 6))
    for ax, name, values in zip(axes.flat, names, components.T):
        ax.hist(values[np.isfinite(values)], bins=30, log=True)
        ax.set(title=name, xlabel="Component score", ylabel="Cells (log scale)")
    fig.tight_layout()
    fig.savefig(figures / "component_distributions.png", dpi=150)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.bar(columns, np.mean(np.abs(contribution), axis=0))
    ax.set(ylabel="Mean absolute logit contribution", title="Exploratory bagged model")
    ax.tick_params(axis="x", rotation=35)
    fig.tight_layout()
    fig.savefig(figures / "bagged_feature_contributions.png", dpi=150)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(8, 6))
    points = ax.scatter(
        frame["x_m"].to_numpy() / 1000,
        frame["y_m"].to_numpy() / 1000,
        c=improved,
        s=3,
        cmap="viridis",
        rasterized=True,
    )
    ax.set(
        xlabel="Easting (km, EPSG:3577)",
        ylabel="Northing (km)",
        title="Selected E2 baseline",
        aspect="equal",
    )
    fig.colorbar(points, ax=ax, label="Relative geological score")
    fig.tight_layout()
    fig.savefig(figures / "selected_baseline_map.png", dpi=150)
    plt.close(fig)
    import pandas as pd
    from pyproj import Transformer

    coordinates = (
        pd.read_excel(
            ROOT / "data/raw/149917_01_1.xlsx",
            sheet_name="Australia",
            usecols=["Longitude", "Latitude"],
        )
        .apply(pd.to_numeric, errors="coerce")
        .dropna()
    )
    deposit_xy = np.column_stack(
        Transformer.from_crs("EPSG:4283", "EPSG:3577", always_xy=True).transform(
            coordinates["Longitude"].to_numpy(), coordinates["Latitude"].to_numpy()
        )
    )
    deposit_xy = deposit_xy[np.isfinite(deposit_xy).all(axis=1)]
    cell_xy = frame.select("x_m", "y_m").to_numpy()
    distance = np.full(len(cell_xy), np.inf)
    for point in deposit_xy:
        distance = np.minimum(distance, np.linalg.norm(cell_xy - point, axis=1))
    selected = []
    for index in np.argsort(-improved, kind="stable"):
        if (
            np.isfinite(improved[index])
            and improved[index] > 0
            and distance[index] >= 10000
            and all(np.linalg.norm(cell_xy[index] - cell_xy[prior]) >= 20000 for prior in selected)
        ):
            selected.append(int(index))
        if len(selected) == 20:
            break
    targets = []
    for rank, index in enumerate(selected, start=1):
        drivers = sorted(
            ((name, float(components[index, j])) for j, name in enumerate(names)),
            key=lambda pair: pair[1],
            reverse=True,
        )[:3]
        targets.append(
            {
                "rank": rank,
                "cell_id": frame["cell_id"][index],
                "longitude": float(frame["longitude"][index]),
                "latitude": float(frame["latitude"][index]),
                "selected_score": float(improved[index]),
                "selected_percentile": float(output["selected_percentile"][index]),
                "nearest_coordinate_valid_workbook_deposit_m": float(distance[index]),
                "drivers": "; ".join(f"{name}={value:.3f}" for name, value in drivers),
            }
        )
    pl.DataFrame(targets).write_csv(results / "greenfield_targets.csv")
    summary = {
        "config_version": config["version"],
        "config_sha256": sha256_file(CONFIG),
        "code_sha256": sha256_file(Path(__file__)),
        "reference_cells_sha256": sha256_file(DATA / "phase1b_cells.parquet"),
        "input_hashes": {
            str(path.relative_to(ROOT)): sha256_file(path)
            for path in (
                DATA / "phase1b_cells.parquet",
                DATA / "phase1b_baseline.parquet",
                DATA / "phase1b_expert_comparison.parquet",
                ROOT / "data/raw/149917_01_1.xlsx",
                *(RAW / "IOCG_Input_Data" / f"{layer}.tif" for layer in ALLOWED.values()),
            )
        },
        "cells": frame.height,
        "positives": int(y.sum()),
        "shared_cells": int(shared.sum()),
        "shared_positives": int(y[shared].sum()),
        "feature_coverage": {
            name: int(np.isfinite(x[:, i]).sum()) for i, name in enumerate(columns)
        },
        "feature_zeros": {
            name: int(np.count_nonzero(x[:, i] == 0)) for i, name in enumerate(columns)
        },
        "baseline_zeros": {
            "e0": int(np.count_nonzero(old == 0)),
            "e2": int(np.count_nonzero(improved == 0)),
        },
        "component_coverage_complete": {
            name: int(covered[:, i].sum()) for i, name in enumerate(names)
        },
        "folds": folds,
        "serving_family": "expanded_geological_baseline",
        "evaluated_alternative_family": "bagged_logistic_development_candidate",
        "selected_model_version": config["version"],
        "selected_serving_family": "expanded_geological_baseline",
        "selected_score_transform": "100 * product(component_maxima) ** 0.25",
        "serving_intercept": intercept,
        "target_exclusion_deposit_count": len(deposit_xy),
        "target_rule": "10 km from any coordinate-valid workbook deposit; 20 km between targets; post-score only",
        "note": "Full-data bagged map is training-inclusive. Held-out model selection remains exploratory.",
        "runtime_seconds": time.monotonic() - started,
        "outputs": {
            str(p.relative_to(ROOT)): {"sha256": sha256_file(p), "bytes": p.stat().st_size}
            for p in (
                B3_DATA / "phase_b3_cells.parquet",
                results / "bagged_model.pkl",
                results / "metrics.csv",
                results / "held_out_positive_ranks.csv",
                results / "greenfield_targets.csv",
            )
        },
    }
    (results / "manifest.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(
        json.dumps(
            {
                k: summary[k]
                for k in (
                    "cells",
                    "positives",
                    "shared_cells",
                    "feature_coverage",
                    "baseline_zeros",
                    "runtime_seconds",
                )
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
