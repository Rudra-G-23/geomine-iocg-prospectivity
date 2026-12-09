import { COMPONENTS } from "../data/types";
import type { Layer } from "../data/types";
export const GUIDE_LAYERS = [...COMPONENTS, "score"] as const satisfies readonly Layer[];
export const GUIDE_STEP_MS = 4200;
export function guideLayer(step: number): Layer {
  if (!Number.isInteger(step) || step < 0 || step >= GUIDE_LAYERS.length) throw new Error("Invalid mineral-system guide step.");
  return GUIDE_LAYERS[step];
}
export function nextGuideStep(step: number): number | null {
  guideLayer(step);
  return step < GUIDE_LAYERS.length - 1 ? step + 1 : null;
}
