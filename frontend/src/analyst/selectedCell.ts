import { COMPONENTS } from "../data/types";
import type { Explanation } from "../data/types";
import {
  componentConclusion,
  formatEvidenceValue,
} from "../components/evidence-format";
import { sameSource, sourceIdentity } from "../interactions/dataIdentity";
import type { SourceIdentity } from "../interactions/dataIdentity";
import { frozenCopy } from "./resolve";
import type { DemoReply, DemoRequest } from "./types";

export interface SelectedCellRequest {
  requestId: string;
  cellId: string;
  latitude: number;
  longitude: number;
  identity: SourceIdentity;
}
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const sameScore = (a: unknown, b: unknown) =>
  finite(a) && finite(b)
    ? (a === 0) === (b === 0) && Math.abs(a - b) <= 1e-9
    : !finite(a) && !finite(b);

/** A separate, explicit prepared action; it does not add a free-text alias. */
export async function resolveSelectedCell(
  input: SelectedCellRequest,
  request: DemoRequest,
  signal?: AbortSignal,
): Promise<DemoReply> {
  const selected = frozenCopy(input);
  const meta = frozenCopy(request.meta);
  if (
    !selected.requestId ||
    !sameSource(selected.identity, sourceIdentity(meta, request.adapter.mode))
  )
    throw new Error(
      "This cell request belongs to a different data source or version. Select the cell again in the current source.",
    );
  if (
    !finite(selected.latitude) ||
    !finite(selected.longitude) ||
    Math.abs(selected.latitude) > 90 ||
    Math.abs(selected.longitude) > 180
  )
    throw new Error("The requested cell has invalid coordinates.");
  if (signal?.aborted)
    throw new DOMException("Cell explanation cancelled.", "AbortError");
  const [cell, data] = await Promise.all([
    request.adapter.lookup(selected.latitude, selected.longitude, signal),
    request.adapter.explain(selected.latitude, selected.longitude, signal),
  ]);
  if (signal?.aborted)
    throw new DOMException("Cell explanation cancelled.", "AbortError");
  if (
    cell.cell_id !== selected.cellId ||
    data.cell_id !== selected.cellId ||
    cell.model_version !== selected.identity.modelVersion ||
    data.model_version !== selected.identity.modelVersion ||
    !sameScore(cell.score, data.score)
  )
    throw new Error(
      "The requested cell, explanation and active model disagree. No answer has been substituted.",
    );
  const incomplete = COMPONENTS.some(
    (component) => !finite(data.components[component]),
  );
  const available = !incomplete && finite(data.score);
  const score = available
    ? `The stored E2 score is ${formatEvidenceValue(data.score, 1)} / 100.`
    : "The overall E2 score is unavailable because the required evidence is incomplete.";
  const reply: DemoReply = {
    scenarioId: "selected-cell",
    mode: "scripted-demo",
    title: "Explain this cell",
    context: {
      ...selected.identity,
      selectedCellId: selected.cellId,
      answeredCellId: selected.cellId,
      label: selected.cellId,
    },
    paragraphs: [
      score,
      componentConclusion(data),
      "Prepared from this cell’s canonical explanation. The score is relative geological evidence, not discovery probability.",
    ],
    canonicalEvidence: [
      ...data.drivers,
      ...data.favorable_evidence,
      ...data.limiting_evidence,
      ...(data.zero_score_explanation ? [data.zero_score_explanation] : []),
      data.limitations,
    ],
    evidence: [
      {
        label: "Canonical explanation for the requested cell",
        sourcePath:
          request.adapter.mode === "snapshot"
            ? `snapshot/explanations/r${Math.floor(data.y_m / 50000)}_c${Math.floor(data.x_m / 50000)}.json`
            : `/explain?lat=${data.latitude}&lon=${data.longitude}`,
        fields: [
          "cell_id",
          "score",
          "percentile",
          "components",
          "criteria",
          "winning_criteria",
          "coverage",
          "missing_criteria",
          "thin_coverage",
        ],
      },
    ],
    visual: { kind: "components", explanation: data as Explanation },
    capability: available ? "available" : "unavailable",
    actions: [
      {
        kind: "select-cell",
        label: "Show on map",
        latitude: data.latitude,
        longitude: data.longitude,
        cellId: data.cell_id,
        place: data.cell_id,
      },
    ],
    metadata: meta,
  };
  return frozenCopy(reply);
}
