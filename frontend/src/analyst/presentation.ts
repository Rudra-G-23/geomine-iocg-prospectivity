import { COMPONENTS } from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import {
  componentConclusion,
  formatEvidenceValue,
} from "../components/evidence-format";
import { criterionAvailability } from "../components/evidence-data";
import type { DemoReply } from "./types";

export interface AnswerPresentation {
  result?: { label: string; value: string; scale: string; state: string };
  interpretation: string[];
  materialCue?: string;
  evidenceRows: { label: string; value: string }[];
  limits: string[];
}

/** Stable capabilities and structured fields drive presentation; no paragraph slicing. */
export function presentReply(reply: DemoReply): AnswerPresentation {
  const view = reply.visual;
  const output: AnswerPresentation = {
    interpretation: [],
    evidenceRows: [],
    limits: [],
  };
  const relative = "Relative geological evidence; not a discovery probability.";
  if (view.kind === "components") {
    const data = view.explanation;
    const complete = COMPONENTS.every(
      (key) =>
        typeof data.components[key] === "number" &&
        Number.isFinite(data.components[key]),
    );
    const available = complete && Number.isFinite(data.score);
    output.result = {
      label: "Overall prospectivity score",
      value: available ? formatEvidenceValue(data.score, 1) : "Unavailable",
      scale: available ? "/ 100 · E2" : "Incomplete evidence",
      state: !available
        ? "Required evidence is missing"
        : data.score === 0
          ? "Zero-score tie"
          : data.percentile_is_informative && Number.isFinite(data.percentile)
            ? `${data.percentile.toFixed(1)} percentile`
            : "Relative evidence ranking",
    };
    output.interpretation = [componentConclusion(data)];
    output.materialCue = !available
      ? "Required evidence is incomplete. Missing values remain separate from measured zeros."
      : data.score === 0
        ? "A zero proxy response does not establish mineral absence. The tied percentile does not indicate moderate prospectivity."
        : relative;
    output.evidenceRows = COMPONENTS.map((key) => ({
      label: `${COMPONENT_INFO[key].label} · 0–1`,
      value: formatEvidenceValue(data.components[key]),
    }));
    output.limits = [
      relative,
      "Components combine through a geometric mean. The lowest response is not an additive or causal contribution.",
    ];
  } else if (view.kind === "criteria") {
    output.interpretation = [
      `${view.strongest.map((key) => COMPONENT_INFO[key].label).join(" and ")} ${view.strongest.length === 1 ? "has the strongest component response" : "share the strongest component response"}. The highlighted input maximum sets each component.`,
      componentConclusion(view.explanation),
    ];
    output.materialCue =
      "Input maxima are proxy responses, not additive contributions.";
    output.evidenceRows = view.strongest.map((key) => ({
      label: `${COMPONENT_INFO[key].label} · 0–1`,
      value: formatEvidenceValue(view.explanation.components[key]),
    }));
    output.limits = [
      relative,
      "The maximum input is divided by 1000. This does not establish causal attribution.",
    ];
  } else if (view.kind === "targets") {
    output.interpretation = [
      `The first ${view.targets.length} entries retain their saved ranks and exclusion rules.`,
    ];
    output.materialCue = "Saved result · no new search or regional reranking.";
    output.evidenceRows = [
      { label: "Saved entries shown", value: String(view.targets.length) },
      {
        label: "Deposit exclusion",
        value: `${reply.metadata.saved_target_rule?.min_km_from_known} km`,
      },
      {
        label: "Candidate spacing",
        value: `${reply.metadata.saved_target_rule?.spacing_km} km`,
      },
      {
        label: "Distance reference",
        value: `${view.sourceDepositCount.toLocaleString("en-US")} workbook records across commodities`,
      },
    ];
    output.limits = [
      "This is a saved target run, not a fresh search.",
      "Inherited distances use the coordinate-valid workbook deposits across commodities, not only displayed IOCG records.",
      relative,
    ];
  } else if (view.kind === "spatial-metrics") {
    output.interpretation = [
      "E2 performs differently in the two spatial folds. AUC compares known positive cells with unlabelled background.",
    ];
    output.materialCue =
      "Development validation · small, geographically separated positive sets.";
    output.evidenceRows = view.rows.map((row) => ({
      label: `${row.fold} fold`,
      value: `${row.positives} positive cells · AUC ${row.auc.toFixed(3)}`,
    }));
    output.limits = [
      "AUC is not accuracy or a discovery probability.",
      "Model selection used these inspected development results. They do not establish performance in a new region.",
    ];
  } else if (view.kind === "coverage") {
    const status = criterionAvailability(view.explanation, reply.metadata);
    const thin = view.explanation.thin_coverage;
    output.interpretation = [
      thin === null
        ? "Thin coverage has not been assessed for this cell."
        : thin
          ? "The source flags thin coverage for this cell."
          : "The source does not flag thin coverage for this cell.",
    ];
    output.materialCue =
      "Input availability does not measure raster area coverage or confidence.";
    output.evidenceRows = [
      {
        label: "Eligible inputs available",
        value: `${status.count} / ${status.total}`,
      },
      {
        label: "Thin coverage",
        value:
          thin === null ? "Not assessed" : thin ? "Flagged" : "Not flagged",
      },
      {
        label: "Stored E2 · 0–100",
        value: formatEvidenceValue(view.explanation.score, 1),
      },
    ];
    output.limits = [
      "A score alone does not establish reliability.",
      "No confidence percentage or adequate-coverage claim follows from the available values.",
    ];
    if (status.unavailable.length)
      output.limits.push(
        `Unavailable or ineligible inputs: ${status.unavailable.join(", ")}.`,
      );
  } else if (view.kind === "ga-comparison") {
    output.interpretation = [
      "E2 combines the four component responses. The saved GA value is a separate expert reference.",
    ];
    output.materialCue =
      "Different units · numerical magnitudes are not directly comparable.";
    output.evidenceRows = [
      {
        label: "Stored E2 · 0–100",
        value: formatEvidenceValue(view.explanation.score, 1),
      },
      {
        label: `GA reference · ${view.scale}`,
        value: formatEvidenceValue(view.explanation.ga_comparison_score, 4),
      },
    ];
    output.limits = [
      "No numerical difference is calculated between these scales.",
      "No GA grid or component-attribution tool is connected; the cause of a difference cannot be established.",
      view.scaleNote,
    ];
  } else if (view.kind === "region-unavailable") {
    output.interpretation = [
      "These place descriptions do not define comparison areas. Verified region boundaries and saved summaries are unavailable.",
    ];
    output.materialCue =
      "Two point scores cannot answer this regional comparison.";
    output.limits = [
      "Define each region, its aggregation rule and provenance before comparison.",
    ];
  } else {
    // Unavailable/unsupported responses are already short bounded capability records.
    output.interpretation = [...reply.paragraphs];
    output.limits =
      reply.scenarioId === "probability"
        ? [
            relative,
            "Orebody size and tonnage probabilities are not supported by this model.",
          ]
        : [];
  }
  return output;
}
