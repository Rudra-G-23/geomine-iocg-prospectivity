import { COMPONENTS } from "../data/types";
import type { Component, Components, GridDataset, Layer } from "../data/types";

export type LowestCategory = Component | "tie" | "missing";
export const LOWEST_CATEGORIES = [...COMPONENTS, "tie", "missing"] as const;
export const LOWEST_LABELS: Record<LowestCategory, string> = {
  source: "Source", energy: "Energy", pathway: "Pathway", deposition: "Deposition",
  tie: "Tied minimum", missing: "Incomplete evidence",
};
// Fixed categorical colours, deliberately distinct from the continuous scale.
export const LOWEST_COLORS: Record<LowestCategory, string> = {
  source: "#426f9c", energy: "#dc9a32", pathway: "#328778", deposition: "#8859a1",
  tie: "#a7afb9", missing: "#f1c6d9",
};
export type ValueRange = readonly [number, number];
export const FULL_RANGE: ValueRange = [0, 1];
export const isRangeActive = (range: ValueRange = FULL_RANGE) => range[0] !== 0 || range[1] !== 1;
export function updateRange(range: ValueRange, endpoint: "min" | "max", value: number): ValueRange {
  if (!Number.isFinite(value)) return range;
  const bounded = Math.max(0, Math.min(1, value));
  return endpoint === "min" ? [Math.min(bounded, range[1]), range[1]] : [range[0], Math.max(bounded, range[0])];
}
export function nativeMaximum(layer: Layer): number { return layer === "score" ? 100 : 1; }
export function normalizedValue(value: number | null | undefined, layer: Layer): number | null {
  const max = nativeMaximum(layer);
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max ? value / max : null;
}
/** An inactive range shows missing cells; an active range only shows valid in-range values. */
export function visibleInRange(value: number | null | undefined, layer: Layer, range: ValueRange = FULL_RANGE): boolean {
  if (!isRangeActive(range)) return true;
  const normalized = normalizedValue(value, layer);
  return normalized !== null && normalized >= range[0] && normalized <= range[1];
}
export function classifyComponents(components: Components) {
  if (COMPONENTS.some(key => normalizedValue(components[key], key) === null))
    return { category: "missing" as const, minimum: null, weakest: [] as Component[] };
  const minimum = Math.min(...COMPONENTS.map(key => components[key]!));
  const weakest = COMPONENTS.filter(key => components[key] === minimum);
  return { category: (weakest.length === 1 ? weakest[0] : "tie") as LowestCategory, minimum, weakest };
}
export interface LowestGrid {
  base: GridDataset;
  categories: LowestCategory[];
  counts: Record<LowestCategory, number>;
}
/** Require identical grid identity/order before combining any component values. */
export function requireAlignedGrid(base: GridDataset, other: GridDataset) {
  if (base.modelVersion !== other.modelVersion || base.crs !== other.crs || base.resolution !== other.resolution ||
    base.origin[0] !== other.origin[0] || base.origin[1] !== other.origin[1] ||
    base.cells.length !== other.cells.length || base.values.length !== base.cells.length ||
    other.values.length !== other.cells.length || base.cells.some((cell, i) => {
      const candidate = other.cells[i];
      return cell.id !== candidate.id || cell.row !== candidate.row || cell.col !== candidate.col ||
        cell.latitude !== candidate.latitude || cell.longitude !== candidate.longitude;
    })) throw new Error("The layers do not share the same model grid. Reload the current data source before comparing.");
}
export function deriveLowestGrid(base: GridDataset, layers: Record<Component, GridDataset>): LowestGrid {
  for (const key of COMPONENTS) {
    if (layers[key].layer !== key) throw new Error(`Expected the ${key} component grid.`);
    requireAlignedGrid(base, layers[key]);
  }
  const counts: Record<LowestCategory, number> = { source: 0, energy: 0, pathway: 0, deposition: 0, tie: 0, missing: 0 };
  const categories = base.cells.map((_, i) => {
    const values: Components = { source: layers.source.values[i], energy: layers.energy.values[i], pathway: layers.pathway.values[i], deposition: layers.deposition.values[i] };
    const { category } = classifyComponents(values);
    counts[category]++;
    return category;
  });
  return { base, categories, counts };
}
