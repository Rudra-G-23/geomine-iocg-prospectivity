import type { FeatureCollection, Point, Polygon } from "geojson";

export const COMPONENTS = [
  "source",
  "energy",
  "pathway",
  "deposition",
] as const;
export const LAYERS = ["score", ...COMPONENTS] as const;
export type Component = (typeof COMPONENTS)[number];
export type Layer = (typeof LAYERS)[number];
export type DataMode = "snapshot" | "api";
export type Bounds = [number, number, number, number];
export type Components = Record<Component, number | null>;
export interface Capabilities {
  targetMode: "saved" | "dynamic" | "unavailable";
  hasDepositSubtypes: boolean;
  hasGaGrid: boolean;
  hasMeasuredThinCoverage: boolean;
}
export interface CellRecord {
  cell_id: string;
  latitude: number;
  longitude: number;
  score: number;
  percentile: number;
  percentile_interpretation: string;
  components: Components;
  model_version: string;
}
export interface Explanation {
  cell_id: string;
  latitude: number;
  longitude: number;
  x_m: number;
  y_m: number;
  score: number;
  percentile: number;
  percentile_is_informative: boolean;
  components: Components;
  criteria: Record<string, number | null>;
  winning_criteria: Record<Component, string[]>;
  drivers: string[];
  favorable_evidence: string[];
  limiting_evidence: string[];
  zero_score_explanation: string | null;
  coverage: Record<string, boolean>;
  missing_criteria: string[];
  complete_coverage: boolean;
  thin_coverage: boolean | null;
  ga_comparison_score: number | null;
  model_version: string;
  formula: string;
  limitations: string;
}
export interface Target extends CellRecord {
  rank: number;
  nearest_known_deposit_km: number;
  geological_reason: string;
}
export interface SpatialMetric {
  fold: string;
  model: string;
  cells: number;
  positives: number;
  auc: number;
  capture_5: number;
  capture_10: number;
  capture_20: number;
  zero_scores: number;
  cells_in_ties: number;
  distinct_scores: number;
}
export interface Metadata {
  study_area: string;
  grid_resolution_m: number;
  grid_crs: string;
  display_crs: string;
  cell_count: number;
  data_sources: string[];
  feature_definitions: { column: string; layer: string; parent: string }[];
  component_definitions: Record<Component, string[]>;
  selected_model: {
    name: string;
    version: string;
    score_formula: string;
    component_rule: string;
    probability: boolean;
  };
  evaluated_alternatives: string[];
  comparison_only: string;
  spatial_validation: SpatialMetric[];
  limitations: string[];
  capabilities: Capabilities;
  coverage_status?: "measured" | "unknown";
  generated_at?: string;
  source_revision?: string;
  build?: { run_id: string | null; bundle_sha256: string | null; artifact_source: string };
  grid_proj4?: string;
  grid_origin_m?: [number, number];
  counts?: {
    cells: number;
    zero_score_cells: number;
    nonzero_score_cells: number;
    known_iocg_records: number;
    covered_iocg_records: number;
    positive_cells: number;
    saved_targets: number;
    audited_cell_ids?: number;
    zero_score_percentile?: number;
  };
  inputs?: Record<string, unknown> | Record<string, unknown>[];
  score_distribution?: {
    label: string;
    min: number;
    max: number;
    count: number;
  }[];
  saved_target_rule?: {
    min_km_from_known: number;
    spacing_km: number;
    source_deposit_count: number;
    distances_independently_recomputed: boolean;
  };
  criterion_descriptions?: Record<string, string>;
  ga_comparison?: {
    label?: string;
    source?: string;
    aggregation?: string;
    scale: string;
    note: string;
  };
  [key: string]: unknown;
}
export interface GridCell {
  id: string;
  row: number;
  col: number;
  longitude: number;
  latitude: number;
}
export interface GridDataset {
  cells: GridCell[];
  geometry: FeatureCollection<Polygon, { cell_id: string }>;
  bounds: Bounds;
  values: (number | null)[];
  layer: Layer;
  modelVersion: string;
  crs: string;
  origin: [number, number];
  resolution: number;
}
export interface PointProperties {
  cell_id?: string;
  deposit_name?: string;
  record_type?: string;
  name?: string;
  [key: string]: unknown;
}
export type PointCollection = FeatureCollection<Point, PointProperties> & {
  count?: number;
};
export interface TargetParams {
  n?: number;
  min_km_from_known?: number;
  spacing_km?: number;
  bbox?: Bounds;
}
export interface DataAdapter {
  readonly mode: DataMode;
  getMeta(signal?: AbortSignal): Promise<Metadata>;
  getGrid(layer: Layer, signal?: AbortSignal): Promise<GridDataset>;
  getDeposits(signal?: AbortSignal): Promise<PointCollection>;
  getPositiveCells(signal?: AbortSignal): Promise<PointCollection>;
  lookup(lat: number, lon: number, signal?: AbortSignal): Promise<CellRecord>;
  explain(lat: number, lon: number, signal?: AbortSignal): Promise<Explanation>;
  getTargets(params?: TargetParams, signal?: AbortSignal): Promise<Target[]>;
}
