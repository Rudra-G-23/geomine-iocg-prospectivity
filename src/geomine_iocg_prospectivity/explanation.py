"""Faithful explanations for the selected geological baseline."""

from collections.abc import Mapping
from math import isclose, prod
from typing import Any

import polars as pl

MODEL_VERSION = "phase-b3-v1"
COMPONENTS = {
    "source": ("source_s6", "source_s2"),
    "energy": ("driver_d3", "driver_d1a"),
    "pathway": ("pathway_p3", "pathway_p4"),
    "deposition": ("trap_t1b1", "trap_t1c4"),
}
CRITERION_DESCRIPTIONS = {
    "source_s6": "AusLAMP mantle conductivity",
    "source_s2": "Solid Geology source proxy",
    "driver_d3": "AusREM crustal tomography",
    "driver_d1a": "Solid Geology energy proxy",
    "pathway_p3": "AusREM mantle Vsv gradient",
    "pathway_p4": "AusLAMP crustal conductivity",
    "trap_t1b1": "Magnetite/hematite inversion T1b1",
    "trap_t1c4": "Magnetite/hematite inversion T1c4",
}
LIMITATIONS = (
    "The score is a relative geological evidence ranking, not a deposit probability. "
    "A zero criterion is nonresponse, not proof of mineral absence. "
    "Criterion provenance and workbook coordinate datum have unresolved uncertainty. "
    "The selected model was chosen after inspection of validation deposits."
)


def _component(row: Mapping[str, Any], names: tuple[str, str]) -> tuple[float | None, list[str]]:
    available = {name: row[name] for name in names if row[name] is not None}
    if not available:
        return None, []
    winning = max(available.values())
    return float(winning) / 1000, [name for name in names if available.get(name) == winning]


def reconstruct_score(row: Mapping[str, Any]) -> float | None:
    """Compute E2 from eight criterion values without using stored components."""
    components = [_component(row, names)[0] for names in COMPONENTS.values()]
    if any(value is None for value in components):
        return None
    return 100 * prod(components) ** 0.25


def validate_serving_scores(table: pl.DataFrame) -> None:
    """Reject mismatched E2 scores, components, versions and tied percentiles."""
    if table["cell_id"].n_unique() != table.height:
        raise ValueError("Cell IDs are not unique")
    expected_percentiles = (
        pl.Series(table["improved_baseline_score"]).rank("average").to_numpy() / table.height * 100
    )
    for index, row in enumerate(table.iter_rows(named=True)):
        if row["model_version"] != MODEL_VERSION:
            raise ValueError(f"Model version mismatch at {row['cell_id']}")
        score = reconstruct_score(row)
        actual = row["improved_baseline_score"]
        if score is None or actual is None or not isclose(score, actual, abs_tol=1e-10):
            raise ValueError(f"E2 score mismatch at {row['cell_id']}")
        for component, names in COMPONENTS.items():
            computed, _ = _component(row, names)
            stored = row[f"component_{component}"]
            if computed is None or stored is None or not isclose(computed, stored, abs_tol=1e-10):
                raise ValueError(f"Component mismatch at {row['cell_id']}: {component}")
        if not isclose(row["selected_percentile"], expected_percentiles[index], abs_tol=1e-10):
            raise ValueError(f"Percentile mismatch at {row['cell_id']}")


def explain_cell(row: Mapping[str, Any]) -> dict[str, Any]:
    """Explain one scored cell using its criterion maxima and coverage."""
    if row["model_version"] != MODEL_VERSION:
        raise ValueError("Selected model version mismatch")
    reconstructed = reconstruct_score(row)
    recorded = row["improved_baseline_score"]
    if (
        reconstructed is None
        or recorded is None
        or not isclose(reconstructed, recorded, abs_tol=1e-10)
    ):
        raise ValueError("Selected score does not match criterion values")

    components = {}
    winning_criteria = {}
    for component, names in COMPONENTS.items():
        value, winners = _component(row, names)
        components[component] = value
        winning_criteria[component] = winners

    criteria = {name: row[name] for names in COMPONENTS.values() for name in names}
    missing = [name for name in criteria if row[name] is None or row[f"missing_{name}"]]
    coverage = {name: bool(row[f"coverage_{name}"]) for name in criteria}
    strongest = sorted(components, key=lambda name: (-components[name], name))
    weakest = sorted(components, key=lambda name: (components[name], name))
    favorable_evidence = []
    for name in strongest:
        value = components[name]
        if value == 0:
            continue
        winners = winning_criteria[name]
        labels = ", ".join(CRITERION_DESCRIPTIONS[criterion] for criterion in winners)
        favorable_evidence.append(
            f"{name.capitalize()} is {value:.3f}, set by {labels} ({', '.join(winners)})."
        )

    limiting_names = [name for name in weakest if components[name] == 0]
    if not limiting_names:
        limiting_names = [weakest[0]]
    limiting_evidence = []
    for name in limiting_names:
        value = components[name]
        if value == 0:
            responding = [criterion for criterion in COMPONENTS[name] if row[criterion] is not None]
            absent = [criterion for criterion in COMPONENTS[name] if row[criterion] is None]
            criteria_names = ", ".join(responding)
            missing_text = f"; {', '.join(absent)} is missing" if absent else ""
            limiting_evidence.append(
                f"{name.capitalize()} is zero because available criteria ({criteria_names}) "
                f"respond at zero in this cell{missing_text}; this is not proof of mineral absence."
            )
        else:
            winners = ", ".join(winning_criteria[name])
            limiting_evidence.append(
                f"{name.capitalize()} is the weakest component at {value:.3f}, "
                f"set by {winners}; it limits the geometric mean relative to stronger components."
            )
    zero_score_explanation = None
    if recorded == 0:
        names = ", ".join(limiting_names)
        verb = "respond" if len(limiting_names) > 1 else "responds"
        zero_score_explanation = (
            f"The {names} component{'s' if len(limiting_names) > 1 else ''} "
            f"{verb} at zero, making the product of the four components and its "
            "geometric mean zero. This is criterion nonresponse, not proof of mineral absence."
        )
    drivers = (favorable_evidence[:2] + limiting_evidence)[:3]

    return {
        "cell_id": row["cell_id"],
        "latitude": row["latitude"],
        "longitude": row["longitude"],
        "x_m": row["x_m"],
        "y_m": row["y_m"],
        "score": recorded,
        "percentile": row["selected_percentile"],
        "percentile_is_informative": recorded > 0,
        "components": components,
        "criteria": criteria,
        "winning_criteria": winning_criteria,
        "drivers": drivers,
        "favorable_evidence": favorable_evidence,
        "limiting_evidence": limiting_evidence,
        "zero_score_explanation": zero_score_explanation,
        "coverage": coverage,
        "missing_criteria": missing,
        "complete_coverage": all(coverage.values()),
        "thin_coverage": None,
        "ga_comparison_score": row.get("expert_iocg_final"),
        "model_version": MODEL_VERSION,
        "formula": "100 * (source * energy * pathway * deposition) ** 0.25; each component is max(two criteria / 1000)",
        "limitations": LIMITATIONS
        + (
            " Zero-score cells share an average-rank percentile that is not evidence of moderate prospectivity."
            if recorded == 0
            else ""
        ),
    }
