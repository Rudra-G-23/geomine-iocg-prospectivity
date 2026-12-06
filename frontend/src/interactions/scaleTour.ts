import type { Explanation, GridDataset, Layer, Metadata } from "../data/types";
import type { SourceIdentity } from "./dataIdentity";
import { sameSource } from "./dataIdentity";

export interface TourOwner {
  id: number;
  identity: SourceIdentity;
}
export function ownsTour(
  owner: TourOwner | null,
  requestId: number,
  identity: SourceIdentity,
): boolean {
  return (
    !!owner && owner.id === requestId && sameSource(owner.identity, identity)
  );
}
/** Selection order is deterministic and independent of score; no favourable example is fabricated. */
export function chooseTourCell(
  grid: GridDataset,
  meta: Metadata,
  selection: Explanation | null,
) {
  if (grid.modelVersion !== meta.selected_model.version) return null;
  const selected =
    selection?.model_version === meta.selected_model.version
      ? grid.cells.find((cell) => cell.id === selection.cell_id)
      : undefined;
  return selected ?? grid.cells[0] ?? null;
}
export function tourValue(data: Explanation, layer: Layer) {
  const value = layer === "score" ? data.score : data.components[layer];
  const missing =
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    (layer === "score" &&
      Object.values(data.components).some(
        (component) =>
          typeof component !== "number" || !Number.isFinite(component),
      ));
  const maximum = layer === "score" ? 100 : 1;
  return {
    value: missing ? null : value,
    maximum,
    state: missing
      ? ("missing" as const)
      : value === 0
        ? ("zero" as const)
        : ("positive" as const),
    position:
      missing || value === 0
        ? null
        : Math.min(1, Math.max(0, value! / maximum)),
  };
}
