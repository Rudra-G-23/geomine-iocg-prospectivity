import type {
  Component,
  DataAdapter,
  DataMode,
  Explanation,
  Metadata,
  SpatialMetric,
  Target,
} from "../data/types";
import type { ScenarioId } from "./scenarios";

export interface DemoContext {
  modelVersion: string;
  snapshotGeneratedAt?: string;
  sourceRevision?: string;
  dataMode: DataMode;
  /** Selection captured when the question was submitted. */
  selectedCellId: string | null;
  /** An anchored example can answer for a different cell. */
  answeredCellId: string | null;
  label: string;
}
export interface EvidenceSource {
  label: string;
  sourcePath: string;
  fields: string[];
}
export type DemoVisual =
  | { kind: "components"; explanation: Explanation }
  | { kind: "criteria"; explanation: Explanation; strongest: Component[] }
  | { kind: "targets"; targets: Target[]; sourceDepositCount: number }
  | { kind: "spatial-metrics"; rows: SpatialMetric[] }
  | { kind: "region-unavailable" }
  | { kind: "coverage"; explanation: Explanation }
  | {
      kind: "ga-comparison";
      explanation: Explanation;
      scale: string;
      scaleNote: string;
    }
  | { kind: "none" };
export type DemoAction =
  | {
      kind: "select-cell";
      label: string;
      latitude: number;
      longitude: number;
      cellId: string;
      place: string;
    }
  | { kind: "show-targets"; label: string; targets: Target[] }
  | { kind: "open-model"; label: string };
export interface DemoReply {
  scenarioId: ScenarioId | "selected-cell" | "unsupported";
  mode: "scripted-demo";
  title: string;
  context: DemoContext;
  paragraphs: string[];
  canonicalEvidence: string[];
  evidence: EvidenceSource[];
  visual: DemoVisual;
  capability: "available" | "saved-only" | "not-assessed" | "unavailable";
  actions: DemoAction[];
  /** Frozen small metadata document keeps an old response independent of current UI props. */
  metadata: Metadata;
}
export interface DemoRequest {
  adapter: DataAdapter;
  meta: Metadata;
  selection: Explanation | null;
  targets: Target[];
}
export interface DemoMessage {
  id: number;
  question: string;
  timestamp?: string;
  reply: DemoReply;
}
