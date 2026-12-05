"""Evidence tools invoke the canonical HTTP API, not Parquet or application state."""

import math

import httpx

from .schemas import CellContext, Fact, ToolCall


class ToolError(Exception):
    pass


def finite(value):
    return isinstance(value, (float, int)) and not isinstance(value, bool) and math.isfinite(value)


def fmt(value, decimals=3):
    if not finite(value):
        raise ToolError("Expected finite numeric evidence")
    # Retain very small positive scores rather than incorrectly rounding to zero.
    if 0 < abs(value) < 10**-decimals:
        return f"{value:.3g}"
    return f"{value:.{decimals}f}"


class Tools:
    def __init__(self, client: httpx.AsyncClient):
        self.client = client
        self.calls = []

    async def get(self, path, params=None):
        try:
            r = await self.client.get(path, params=params)
            r.raise_for_status()
            return r.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise ToolError("Project API could not provide requested evidence") from exc

    def record(self, name, arguments, result):
        call = ToolCall(id=f"t{len(self.calls) + 1}", name=name, arguments=arguments, result=result)
        self.calls.append(call)
        return call

    async def execute(self, intent, context=None, args=None):
        args = args or {}
        if intent in ("explain", "contributor", "coverage", "ga"):
            if context is None:
                raise ToolError("Select a cell or supply coordinates")
            query = {"lat": context.lat, "lon": context.lon}
            data = await self.get("/explain", query)
            if context.cell_id and data["cell_id"] != context.cell_id:
                raise ToolError("Selected cell identity differs from API response")
            if context.model_version and data["model_version"] != context.model_version:
                raise ToolError("Selected model version differs from API response")
            # Evidence projection: only fields relevant to this tool are retained.
            fields = [
                "cell_id",
                "latitude",
                "longitude",
                "model_version",
                "score",
                "percentile",
                "percentile_is_informative",
                "components",
                "drivers",
                "winning_criteria",
                "limiting_evidence",
                "zero_score_explanation",
            ]
            if intent == "coverage":
                fields += ["coverage", "missing_criteria", "complete_coverage", "thin_coverage"]
            if intent == "ga":
                fields += ["ga_comparison_score"]
            result = {f: data.get(f) for f in fields}
            result["score_scale_max"] = 100  # documented E2 scale, not a prediction
            if intent == "coverage":
                result["measured_coverage"] = await self.get("/analyst/coverage", query)
            if intent == "ga":
                caps = await self.get("/analyst/capabilities")
                result["ga_scale"] = caps.get("ga_scale")
                result["ga_component_attribution_available"] = False
            return self.record(intent, query, result)
        if intent == "targets":
            rows = await self.get("/targets", args)
            if not isinstance(rows, list) or len(rows) > args["n"]:
                raise ToolError("Invalid target response")
            result = {
                "targets": [
                    {
                        key: row[key]
                        for key in (
                            "rank",
                            "cell_id",
                            "latitude",
                            "longitude",
                            "score",
                            "nearest_known_deposit_km",
                            "geological_reason",
                            "model_version",
                        )
                    }
                    for row in rows
                ],
                "returned_count": len(rows),
                "requested_count": args["n"],
                "min_km_from_known": args["min_km_from_known"],
                "spacing_km": args["spacing_km"],
                "score_scale_max": 100,
                "distance_definition": "cell centroid to nearest coordinate-valid deposit in supplied workbook",
            }
            return self.record(intent, args, result)
        if intent == "validation":
            meta = await self.get("/meta")
            rows = [
                dict(
                    fold=r["fold"],
                    model=r["model"],
                    auc=r["auc"],
                    capture_10_percent=r["capture_10"] * 100,
                    positives=r["positives"],
                    area_percent=10,
                )
                for r in meta["spatial_validation"]
                if r["model"] == "e2_baseline"
            ]
            if not rows:
                raise ToolError("Selected model validation not available")
            return self.record(
                intent,
                {},
                {
                    "folds": rows,
                    "model": meta["selected_model"]["name"],
                    "limitations": meta["limitations"],
                },
            )
        if intent == "regions":
            return self.record(intent, {}, await self.get("/analyst/regions"))
        if intent in ("drilling", "price", "probability", "unavailable"):
            data = await self.get("/analyst/capabilities")
            keys = {
                "drilling": ["drilling_data", "assay_data", "land_tenure_data"],
                "price": ["market_prices"],
                "probability": ["calibrated_probability", "tonnage_prediction", "score_meaning"],
                "unavailable": ["supported_questions"],
            }.get(intent)
            return self.record(intent, {}, {k: data[k] for k in keys})
        raise ToolError("Tool not permitted")


def facts_for(call):
    d = call.result
    out = []
    focus = []
    status = "ok"

    def add(text, *fields, required=True):
        out.append(
            Fact(
                id=f"f{len(out) + 1}",
                text=text,
                tool_id=call.id,
                fields=list(fields),
                required=required,
            )
        )

    name = call.name
    if name in ("explain", "contributor", "coverage", "ga"):
        focus.append(
            CellContext(
                lat=d["latitude"],
                lon=d["longitude"],
                cell_id=d["cell_id"],
                model_version=d["model_version"],
            )
        )
        if name in ("explain", "ga", "coverage"):
            add(
                f"The selected cell has a relative prospectivity score of {fmt(d['score'])} out of {d['score_scale_max']}.",
                "score",
                "score_scale_max",
            )
        if name == "explain":
            add(
                f"Percentile: {fmt(d['percentile'], 2)}. "
                + (
                    "The percentile is a tied rank, not evidence of moderate prospectivity."
                    if not d["percentile_is_informative"]
                    else "This is its average rank within the study cells."
                ),
                "percentile",
                "percentile_is_informative",
            )
            for i, driver in enumerate(d["drivers"]):
                add(driver, f"drivers.{i}")
            add(
                "Component scores: "
                + "; ".join(f"{key} {fmt(value)}" for key, value in d["components"].items())
                + ".",
                "components",
                required=False,
            )
        if name == "contributor":
            vals = d["components"]
            max_val = max(vals.values())
            for key, value in vals.items():
                if value == max_val:
                    winners = ", ".join(d["winning_criteria"][key])
                    add(
                        f"{key.capitalize()} is a strongest responding component at {fmt(value)}; winning criterion or tied criteria: {winners}.",
                        f"components.{key}",
                        f"winning_criteria.{key}",
                    )
            add(
                "These are maxima of geological criteria, not additive attributions.",
                "winning_criteria",
            )
        if name == "coverage":
            measured = d["measured_coverage"]
            missing = d["missing_criteria"] or []
            if missing:
                add("Missing criteria: " + ", ".join(missing) + ".", "missing_criteria")
            else:
                add(
                    "No missing criterion values are reported by the explanation endpoint.",
                    "missing_criteria",
                )
            if measured.get("status") == "measured":
                if measured["thin_coverage"]:
                    add(
                        "Estimated valid-pixel coverage is thin for these layers: "
                        + ", ".join(measured["thin_layers"])
                        + ". Confidence in this ranking should be reduced.",
                        "measured_coverage.thin_layers",
                        "measured_coverage.thin_coverage",
                    )
                else:
                    add(
                        "No layers are below the documented sample-coverage threshold. This does not establish geological confidence.",
                        "measured_coverage.thin_coverage",
                    )
                add(
                    f"Coverage is a sampled valid-pixel fraction, with a thin threshold of {fmt(measured['thin_threshold_percent'], 1)}%.",
                    "measured_coverage.thin_threshold_percent",
                )
                for i, r in enumerate(measured["fractions"]):
                    if r["thin"]:
                        add(
                            f"{r['criterion']}: {fmt(r['valid_percent'], 1)}% sampled valid area.",
                            f"measured_coverage.fractions.{i}.criterion",
                            f"measured_coverage.fractions.{i}.valid_percent",
                        )
            else:
                add(
                    "Thin coverage has not been measured for this cell. Reliability cannot be established from the available flags; a high score alone is not confidence.",
                    "measured_coverage.status",
                )
                status = "unsupported"
        if name == "ga":
            if finite(d.get("ga_comparison_score")):
                add(
                    f"GA expert reference value: {fmt(d['ga_comparison_score'])} ({d.get('ga_scale') or 'native reference units; scale not confirmed'}).",
                    "ga_comparison_score",
                    "ga_scale",
                )
                for i, evidence in enumerate(d["limiting_evidence"]):
                    add("Our baseline: " + evidence, f"limiting_evidence.{i}")
                add(
                    "The GA component attribution is unavailable here; these values alone cannot explain which GA component caused the gap.",
                    "ga_component_attribution_available",
                )
            else:
                add(
                    "No usable GA comparison value is available for this cell.",
                    "ga_comparison_score",
                )
            status = "unsupported"  # honest partial comparison, not causal attribution
        if name != "coverage" and d.get("zero_score_explanation"):
            add(d["zero_score_explanation"], "zero_score_explanation")
        if name != "coverage":
            add(
                "The score is a relative geological evidence ranking, not a deposit probability.",
                "score_scale_max",
            )
    elif name == "targets":
        add(
            f"Returned {d['returned_count']} of {d['requested_count']} requested positive-score targets, at least {fmt(d['min_km_from_known'], 1)} km from known workbook deposits and spaced by at least {fmt(d['spacing_km'], 1)} km.",
            "returned_count",
            "requested_count",
            "min_km_from_known",
            "spacing_km",
        )
        for i, row in enumerate(d["targets"]):
            p = f"targets.{i}."
            add(
                f"{row['rank']}) {row['cell_id']}: latitude {fmt(row['latitude'], 5)}, longitude {fmt(row['longitude'], 5)}; score {fmt(row['score'], 2)} out of {d['score_scale_max']}; nearest known workbook deposit {fmt(row['nearest_known_deposit_km'], 2)} km. {row['geological_reason']}",
                p + "rank",
                p + "cell_id",
                p + "latitude",
                p + "longitude",
                p + "score",
                "score_scale_max",
                p + "nearest_known_deposit_km",
                p + "geological_reason",
            )
            focus.append(
                CellContext(
                    lat=row["latitude"],
                    lon=row["longitude"],
                    cell_id=row["cell_id"],
                    model_version=row["model_version"],
                )
            )
        add(
            "Targets are exploration priorities, not verified discoveries. Distances are measured from cell centres.",
            "distance_definition",
        )
    elif name == "validation":
        for i, row in enumerate(d["folds"]):
            p = f"folds.{i}."
            add(
                f"{row['fold'].capitalize()} spatial validation: AUC {fmt(row['auc'])}; capture at {row['area_percent']}% of area {fmt(row['capture_10_percent'], 1)}%; {row['positives']} known positive cells tested.",
                p + "auc",
                p + "capture_10_percent",
                p + "area_percent",
                p + "positives",
            )
        add(
            "AUC compares observed positives against unlabelled background. These are development-validation results after model selection, not independent discovery accuracy.",
            "limitations",
        )
    elif name == "regions":
        for i, region in enumerate(d["regions"]):
            p = f"regions.{i}."
            if region["cells"] == 0:
                add(f"{region['name']}: no modelled cells in the defined box.", p + "cells")
            else:
                add(
                    f"{region['name']}: {region['cells']} modelled cells; mean score {fmt(region['mean_score'], 2)}, median {fmt(region['median_score'], 2)}; nonzero-score share {fmt(region['nonzero_percent'], 1)}%.",
                    p + "cells",
                    p + "mean_score",
                    p + "median_score",
                    p + "nonzero_percent",
                )
                add(
                    "Mean component scores: "
                    + "; ".join(
                        f"{key} {fmt(value)}" for key, value in region["mean_components"].items()
                    )
                    + ".",
                    p + "mean_components",
                    required=False,
                )
            if region.get("bbox") is not None:
                add(
                    "Analysis box (west, south, east, north): "
                    + ", ".join(fmt(v, 2) for v in region["bbox"])
                    + ".",
                    p + "bbox",
                )
        add(
            "The comparison uses explicit analytical boxes and cell-centre inclusion, not official geological region boundaries. It summarizes available evidence rather than discovery probability.",
            "definition",
        )
    elif name == "drilling":
        add(
            "The project has no drilling, assay or land-tenure dataset. I cannot give a count of drill holes or infer absence from missing records.",
            "drilling_data",
            "assay_data",
            "land_tenure_data",
        )
        status = "unsupported"
    elif name == "price":
        add(
            "Current copper prices are outside the connected project data. No market-data source is available, so I cannot provide a price.",
            "market_prices",
        )
        status = "unsupported"
    elif name == "probability":
        add(
            "I cannot estimate an orebody probability or tonnage. The prospectivity score is a relative ranking of geological evidence, not a calibrated discovery probability.",
            "calibrated_probability",
            "tonnage_prediction",
            "score_meaning",
        )
        status = "unsupported"
    else:
        add(
            "I cannot answer that from the connected geological tools. Select a cell or ask about targets, validation, regional comparison, geological evidence or coverage.",
            "supported_questions",
        )
        status = "unsupported"
    return out, focus, status
