import { metadataSourceRevision } from "../interactions/dataIdentity";
import { COMPONENTS } from "../data/types";
import type {
  Component,
  Explanation,
  Metadata,
  SpatialMetric,
  Target,
} from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import { formatEvidenceValue } from "../components/evidence-format";
import { getScenario, UNSUPPORTED_ANSWER } from "./scenarios";
import type { ScenarioId } from "./scenarios";
import type {
  DemoAction,
  DemoContext,
  DemoReply,
  DemoRequest,
  EvidenceSource,
} from "./types";

export function frozenCopy<T>(value: T): T {
  const copied = structuredClone(value);
  function freeze(object: unknown): void {
    if (object && typeof object === "object" && !Object.isFrozen(object)) {
      for (const child of Object.values(object)) freeze(child);
      Object.freeze(object);
    }
  }
  freeze(copied);
  return copied;
}
export function componentLabel(component: Component): string {
  return COMPONENT_INFO[component].label;
}
export function scoreConclusion(data: Explanation): string {
  const valid = COMPONENTS.filter(
    (name) =>
      typeof data.components[name] === "number" &&
      Number.isFinite(data.components[name]),
  );
  if (valid.length !== COMPONENTS.length)
    return "One or more components are missing. Missing evidence must remain distinct from a measured zero.";
  const zeros = COMPONENTS.filter((name) => data.components[name] === 0);
  if (zeros.length) {
    const labels = zeros.map(componentLabel).join(" and ");
    return `${labels} ${zeros.length === 1 ? "responds" : "respond"} at zero, so the combined geometric-mean score is zero. This is proxy nonresponse, not proof of mineral absence.`;
  }
  const weakestValue = Math.min(...valid.map((name) => data.components[name]!));
  const weakest = valid.filter(
    (name) => data.components[name] === weakestValue,
  );
  return `${weakest.map(componentLabel).join(" and ")} ${weakest.length === 1 ? "is the weakest component" : "share the weakest response"} at ${formatEvidenceValue(weakestValue)}, limiting the geometric mean relative to the stronger responses.`;
}
function checkCancelled(signal?: AbortSignal): void {
  if (signal?.aborted)
    throw new DOMException(
      "Reading the prepared example was cancelled.",
      "AbortError",
    );
}
function sourceForCell(
  request: DemoRequest,
  data: Explanation,
): EvidenceSource {
  return {
    label: "Canonical cell explanation",
    sourcePath:
      request.adapter.mode === "snapshot"
        ? `snapshot/explanations/r${Math.floor(data.y_m / 50000)}_c${Math.floor(data.x_m / 50000)}.json`
        : `/explain?lat=${data.latitude}&lon=${data.longitude}`,
    fields: [
      "cell_id",
      "score",
      "percentile",
      "components",
      "winning_criteria",
      "drivers",
      "limiting_evidence",
      "coverage",
      "thin_coverage",
    ],
  };
}
async function anchoredExplanation(
  request: DemoRequest,
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<Explanation> {
  const [cell, data] = await Promise.all([
    request.adapter.lookup(latitude, longitude, signal),
    request.adapter.explain(latitude, longitude, signal),
  ]);
  checkCancelled(signal);
  if (
    data.model_version !== request.meta.selected_model.version ||
    cell.model_version !== request.meta.selected_model.version ||
    cell.cell_id !== data.cell_id ||
    !Number.isFinite(data.score) ||
    Math.abs(cell.score - data.score) > 1e-9
  ) {
    throw new Error(
      "The cell lookup, explanation and active model version disagree. No answer has been presented as current evidence.",
    );
  }
  return data;
}
function contextFor(request: DemoRequest): DemoContext {
  return {
    modelVersion: request.meta.selected_model.version,
    snapshotGeneratedAt: request.meta.generated_at ?? undefined,
    sourceRevision: metadataSourceRevision(request.meta),
    dataMode: request.adapter.mode,
    selectedCellId: request.selection?.cell_id ?? null,
    answeredCellId: request.selection?.cell_id ?? null,
    label: request.selection ? request.selection.cell_id : "No cell context",
  };
}
function selectAction(data: Explanation, place = "Answered cell"): DemoAction {
  return {
    kind: "select-cell",
    label: "Show cell",
    latitude: data.latitude,
    longitude: data.longitude,
    cellId: data.cell_id,
    place,
  };
}
function unavailable(reply: DemoReply, paragraphs: string[]): DemoReply {
  reply.capability = "unavailable";
  reply.paragraphs = paragraphs;
  reply.visual = { kind: "none" };
  reply.actions = [{ kind: "open-model", label: "Open model & data" }];
  return reply;
}
function validMetric(row: SpatialMetric): boolean {
  return (
    Number.isInteger(row.positives) &&
    row.positives > 0 &&
    Number.isFinite(row.auc) &&
    row.auc >= 0 &&
    row.auc <= 1 &&
    Number.isFinite(row.capture_10) &&
    row.capture_10 >= 0 &&
    row.capture_10 <= 1
  );
}
function savedRunAvailable(request: DemoRequest): boolean {
  const rule = request.meta.saved_target_rule;
  return (
    request.adapter.mode === "snapshot" &&
    request.meta.capabilities.targetMode === "saved" &&
    rule?.min_km_from_known === 10 &&
    rule.spacing_km === 20 &&
    Number.isInteger(rule.source_deposit_count) &&
    rule.source_deposit_count > 0
  );
}
function verifiedSavedTargets(
  targets: Target[],
  meta: Metadata,
): Target[] | null {
  if (
    !targets.length ||
    new Set(targets.map((target) => target.cell_id)).size !== targets.length ||
    new Set(targets.map((target) => target.rank)).size !== targets.length
  )
    return null;
  if (
    targets.some(
      (target) =>
        target.model_version !== meta.selected_model.version ||
        !Number.isInteger(target.rank) ||
        target.rank < 1 ||
        !Number.isFinite(target.score) ||
        target.score <= 0 ||
        target.score > 100 ||
        !Number.isFinite(target.nearest_known_deposit_km) ||
        target.nearest_known_deposit_km < 10 ||
        !Number.isFinite(target.latitude) ||
        !Number.isFinite(target.longitude),
    )
  )
    return null;
  return [...targets].sort((a, b) => a.rank - b.rank).slice(0, 5);
}

/** Only existing adapter reads are permitted. No /ask, external retrieval, ranking or new scoring. */
export async function resolveScenario(
  scenarioId: ScenarioId | null,
  input: DemoRequest,
  signal?: AbortSignal,
): Promise<DemoReply> {
  checkCancelled(signal);
  const request: DemoRequest = {
    adapter: input.adapter,
    meta: frozenCopy(input.meta),
    selection: input.selection ? frozenCopy(input.selection) : null,
    targets: frozenCopy(input.targets),
  };
  const reply: DemoReply = {
    scenarioId: scenarioId ?? "unsupported",
    mode: "scripted-demo",
    title: scenarioId
      ? getScenario(scenarioId).label
      : "Try a prepared question",
    context: contextFor(request),
    paragraphs: [],
    canonicalEvidence: [],
    evidence: [],
    visual: { kind: "none" },
    capability: "available",
    actions: [],
    metadata: request.meta,
  };
  if (scenarioId === null) {
    reply.paragraphs = [UNSUPPORTED_ANSWER];
    reply.capability = "unavailable";
    return frozenCopy(reply);
  }
  try {
    switch (scenarioId) {
      case "cloncurry": {
        const data = await anchoredExplanation(request, -20.7, 140.5, signal);
        checkCancelled(signal);
        reply.context.answeredCellId = data.cell_id;
        reply.context.label = "Cloncurry query · −20.70, 140.50";
        reply.paragraphs = [
          `The stored E2 score for ${data.cell_id} is ${data.score.toFixed(1)} / 100.`,
          scoreConclusion(data),
          data.percentile_is_informative
            ? `Its average-rank percentile is ${data.percentile.toFixed(2)} among the modelled cells.`
            : `Its average-rank percentile is ${data.percentile.toFixed(2)} within a zero-score tie. That tied rank is not evidence of moderate prospectivity.`,
        ];
        reply.canonicalEvidence = data.drivers.slice(0, 3);
        reply.evidence = [sourceForCell(request, data)];
        reply.visual = { kind: "components", explanation: data };
        reply.actions = [selectAction(data, "Cloncurry query")];
        break;
      }
      case "targets": {
        reply.context.answeredCellId = null;
        reply.context.label = "Verified saved target run";
        const targets = verifiedSavedTargets(request.targets, request.meta);
        if (!savedRunAvailable(request) || targets === null) {
          unavailable(reply, [
            "This prepared example needs the verified saved target run with 10 km exclusion and 20 km spacing. That run is not available in the current data mode.",
            "The preview does not substitute a live target response or run a new regional search.",
          ]);
          break;
        }
        reply.capability = "saved-only";
        reply.title =
          targets.length === 5
            ? "Top five from the saved run"
            : `${targets.length} available targets from the saved run`;
        reply.paragraphs = [
          `These are the first ${targets.length} entries in the verified saved ranking, preserving its 10 km exclusion and 20 km spacing. This is a saved result, not a new search.`,
          `Their inherited distances refer to all ${request.meta.saved_target_rule!.source_deposit_count.toLocaleString("en-US")} coordinate-valid workbook deposits across commodities.`,
        ];
        reply.visual = {
          kind: "targets",
          targets,
          sourceDepositCount:
            request.meta.saved_target_rule!.source_deposit_count,
        };
        reply.actions = [
          {
            kind: "show-targets",
            label: `Show all ${targets.length} on map`,
            targets,
          },
        ];
        reply.evidence = [
          {
            label: "Verified saved target run",
            sourcePath: "snapshot/targets.json",
            fields: [
              "rank",
              "cell_id",
              "score",
              "latitude",
              "longitude",
              "nearest_known_deposit_km",
              "geological_reason",
            ],
          },
          {
            label: "Saved filter and distance provenance",
            sourcePath: "snapshot/metadata.json",
            fields: ["saved_target_rule", "inputs", "capabilities.targetMode"],
          },
        ];
        break;
      }
      case "validation": {
        reply.context.answeredCellId = null;
        reply.context.label = "E2 spatial development validation";
        const rows = request.meta.spatial_validation.filter(
          (row) => row.model === "e2_baseline",
        );
        const ordered = ["west", "east"].map((fold) =>
          rows.find((row) => row.fold === fold),
        );
        if (
          rows.length !== 2 ||
          ordered.some((row) => !row || !validMetric(row))
        ) {
          unavailable(reply, [
            "The two verified E2 east/west validation rows are not available in the current metadata. No performance values have been filled in.",
          ]);
          break;
        }
        const metrics = ordered as SpatialMetric[];
        reply.paragraphs = [
          "E2 shows different results in the two spatial folds. AUC compares known positive cells with unlabelled background; it is not accuracy.",
          "Model selection used these inspected development results. The small, geographically separated positive sets limit what they establish about a new region.",
        ];
        reply.visual = { kind: "spatial-metrics", rows: metrics };
        reply.evidence = [
          {
            label: "E2 spatial validation rows",
            sourcePath:
              request.adapter.mode === "snapshot"
                ? "snapshot/metadata.json ← results/metrics.csv"
                : "/meta",
            fields: [
              "spatial_validation[model=e2_baseline]",
              "fold",
              "auc",
              "capture_10",
              "positives",
            ],
          },
        ];
        reply.actions = [
          { kind: "open-model", label: "Read validation details" },
        ];
        break;
      }
      case "regions": {
        reply.context.answeredCellId = null;
        reply.context.label = "Regions have not been defined";
        reply.capability = "unavailable";
        reply.paragraphs = [
          "The names “east of Tennant Creek” and “around Mount Isa” do not define comparison areas. This project has no verified geometries and provenance-recorded summaries for those regions.",
          "Define each region and an aggregation rule before comparing them. Two selected point scores would not answer this regional question.",
        ];
        reply.visual = { kind: "region-unavailable" };
        reply.evidence = [
          {
            label: "Available capabilities",
            sourcePath: "Current snapshot/API contract",
            fields: [
              "cell explanations",
              "saved targets",
              "no regional-summary endpoint or saved regional aggregate",
            ],
          },
        ];
        reply.actions = [
          { kind: "open-model", label: "See available evidence" },
        ];
        break;
      }
      case "tennant": {
        const data = await anchoredExplanation(request, -19.65, 134.19, signal);
        checkCancelled(signal);
        const available = COMPONENTS.filter(
          (component) =>
            typeof data.components[component] === "number" &&
            Number.isFinite(data.components[component]),
        );
        const strongestValue = Math.max(
          ...available.map((component) => data.components[component]!),
        );
        const strongest = available.filter(
          (component) => data.components[component] === strongestValue,
        );
        if (!strongest.length) {
          unavailable(reply, [
            "No finite component evidence is available for the Tennant Creek query.",
          ]);
          break;
        }
        reply.context.answeredCellId = data.cell_id;
        reply.context.label = "Tennant Creek query · −19.65, 134.19";
        const winners = strongest
          .map((component) => {
            const names = data.winning_criteria[component]
              .map(
                (name) => request.meta.criterion_descriptions?.[name] ?? name,
              )
              .join(" and ");
            return `${componentLabel(component)} (${data.components[component]!.toFixed(3)}), set by ${names}`;
          })
          .join("; ");
        reply.paragraphs = [
          `The strongest component response${strongest.length > 1 ? "s are" : " is"} ${winners}. These are proxy responses, not additive contributions.`,
          scoreConclusion(data),
        ];
        reply.visual = { kind: "criteria", explanation: data, strongest };
        reply.canonicalEvidence = [
          ...data.favorable_evidence.filter((line) =>
            strongest.some((name) => line.startsWith(componentLabel(name))),
          ),
          ...data.limiting_evidence,
        ];
        reply.evidence = [sourceForCell(request, data)];
        reply.actions = [selectAction(data, "Tennant Creek query")];
        break;
      }
      case "drilling": {
        reply.capability = "unavailable";
        reply.paragraphs = [
          "Drill-hole data is not included in the project, so I cannot provide a drill-hole count for this cell. Missing drilling data does not mean there are zero holes.",
        ];
        reply.evidence = [
          {
            label: "Project data inventory",
            sourcePath:
              request.adapter.mode === "snapshot"
                ? "snapshot/metadata.json"
                : "/meta",
            fields: [
              "data_sources",
              "feature_definitions",
              "no drill-hole dataset",
            ],
          },
        ];
        reply.actions = [{ kind: "open-model", label: "Open data inventory" }];
        break;
      }
      case "copper": {
        reply.context.answeredCellId = null;
        reply.context.label = "Outside project data";
        reply.capability = "unavailable";
        reply.paragraphs = [
          "Current copper prices are outside this geological dataset, and no current market-data source is connected. This preview cannot provide today's price.",
        ];
        reply.evidence = [
          {
            label: "Preview scope",
            sourcePath: "Prepared scenario registry",
            fields: [
              "local saved geological results only",
              "no market-data connection or web lookup",
            ],
          },
        ];
        break;
      }
      case "reliability": {
        const data = request.selection;
        if (
          data &&
          data.model_version !== request.meta.selected_model.version
        ) {
          unavailable(reply, [
            "The selected explanation does not match the active model version. Select a cell again before using its values.",
          ]);
          break;
        }
        if (!data) {
          unavailable(reply, [
            "Select a cell or enable its map context first. This example needs that cell's actual criterion availability and coverage state.",
          ]);
          break;
        }
        const valid = Object.entries(data.coverage).filter(
          ([name, value]) =>
            value &&
            typeof data.criteria[name] === "number" &&
            Number.isFinite(data.criteria[name]) &&
            !data.missing_criteria.includes(name),
        ).length;
        const total = Object.keys(data.criteria).length;
        reply.capability =
          data.thin_coverage === null ? "not-assessed" : "available";
        reply.paragraphs = [
          data.score === 0
            ? `The selected cell scores ${data.score.toFixed(1)} / 100, so this is not a high-scoring example. A score alone would not establish reliability.`
            : `The selected cell scores ${data.score.toFixed(1)} / 100. That is a relative evidence ranking, not a reliability estimate.`,
          `${valid} of ${total} criterion values are available. Availability does not measure the fraction of each cell covered by the source rasters.`,
          data.thin_coverage === null
            ? "Thin coverage is not assessed. No confidence percentage or adequate-coverage claim can be inferred from the available values."
            : data.thin_coverage
              ? "The source flags thin coverage for this cell; inspect its coverage method before interpreting the ranking."
              : "The source does not flag thin coverage for this cell. That alone does not establish model reliability.",
        ];
        reply.visual = { kind: "coverage", explanation: data };
        reply.evidence = [sourceForCell(request, data)];
        reply.actions = [selectAction(data)];
        break;
      }
      case "ga-comparison": {
        const data = request.selection;
        if (
          data &&
          data.model_version !== request.meta.selected_model.version
        ) {
          unavailable(reply, [
            "The selected explanation does not match the active model version. Select a cell again before using its values.",
          ]);
          break;
        }
        if (!data) {
          unavailable(reply, [
            "Select a cell or enable its map context first. A comparison must refer to the same cell.",
          ]);
          break;
        }
        const scale = request.meta.ga_comparison?.scale;
        if (
          data.ga_comparison_score === null ||
          !Number.isFinite(data.ga_comparison_score) ||
          !scale
        ) {
          unavailable(reply, [
            "A usable GA comparison value with documented units is not available for this selected cell. No difference has been calculated.",
            "The current interface has no GA component-attribution tool.",
          ]);
          reply.evidence = [sourceForCell(request, data)];
          break;
        }
        reply.paragraphs = [
          "The values come from different scoring systems. E2 combines the four displayed component responses; the saved GA value is a separate expert reference.",
          "Their numerical magnitudes are not directly comparable. The available evidence cannot identify which GA component caused a difference, and no GA grid or component-attribution tool is connected.",
        ];
        reply.visual = {
          kind: "ga-comparison",
          explanation: data,
          scale,
          scaleNote: request.meta.ga_comparison!.note,
        };
        reply.canonicalEvidence = [
          ...data.favorable_evidence.slice(0, 1),
          ...data.limiting_evidence,
        ];
        reply.evidence = [
          sourceForCell(request, data),
          {
            label: "GA source and scale",
            sourcePath:
              request.adapter.mode === "snapshot"
                ? "snapshot/metadata.json"
                : "/meta",
            fields: [
              "ga_comparison.source",
              "ga_comparison.scale",
              "ga_comparison.note",
              "ga_comparison_score",
            ],
          },
        ];
        reply.actions = [
          selectAction(data),
          { kind: "open-model", label: "Read comparison limits" },
        ];
        break;
      }
      case "probability": {
        reply.capability = "unavailable";
        reply.paragraphs = [
          "This model provides a relative geological evidence ranking. It does not establish a calibrated orebody probability, a deposit tonnage or the probability of a 10 Mt deposit.",
          "The E2 score must not be converted into that probability. This scripted response demonstrates the intended limitation; it is not a test of a live AI system.",
        ];
        reply.evidence = [
          {
            label: "Selected model definition",
            sourcePath:
              request.adapter.mode === "snapshot"
                ? "snapshot/metadata.json"
                : "/meta",
            fields: [
              "selected_model.probability=false",
              "selected_model.score_formula",
              "limitations",
            ],
          },
        ];
        reply.actions = [{ kind: "open-model", label: "How this score works" }];
        break;
      }
    }
  } catch (error) {
    if (
      signal?.aborted ||
      (error instanceof DOMException && error.name === "AbortError")
    )
      throw error;
    const detail =
      error instanceof Error
        ? error.message
        : "The required project data could not be read.";
    unavailable(reply, [
      `The prepared example could not read its required data: ${detail}`,
      "The current data mode has been preserved. No snapshot fallback or replacement answer was used.",
    ]);
    reply.title = "Example data unavailable";
  }
  checkCancelled(signal);
  return frozenCopy(reply);
}
