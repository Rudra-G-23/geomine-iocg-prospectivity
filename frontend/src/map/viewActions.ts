import { fromLonLat, getPointResolution } from "ol/proj.js";
import type { ProjectionLike } from "ol/proj.js";

/** Centre and resolution in the map view projection (EPSG:3857 in this app). */
export interface MapCamera {
  center: [number, number];
  resolution: number;
}

export interface MapRestoreRequest extends MapCamera {
  key: string;
}

export const SCALE_LINE_MIN_WIDTH = 72;
export const ANALYST_SCALE_DISTANCE_METRES = 50_000;
export const ANALYST_SCALE_WIDTH_PIXELS = 100;
export const SELECTION_LOCATOR_BELOW_PIXELS = 12;

export function validCamera(value: unknown): value is MapCamera {
  if (!value || typeof value !== "object") return false;
  const camera = value as Partial<MapCamera>;
  return (
    Array.isArray(camera.center) &&
    camera.center.length === 2 &&
    Number.isFinite(camera.center[0]) &&
    Number.isFinite(camera.center[1]) &&
    typeof camera.resolution === "number" &&
    Number.isFinite(camera.resolution) &&
    camera.resolution > 0
  );
}

/** Copy the captured view without rounding or retaining a mutable centre array. */
export function copyCamera(camera: MapCamera): MapCamera {
  if (!validCamera(camera))
    throw new Error(
      "A finite map centre and positive resolution are required.",
    );
  return {
    center: [camera.center[0], camera.center[1]],
    resolution: camera.resolution,
  };
}

export function sameCamera(a: MapCamera | null, b: MapCamera | null): boolean {
  return (
    !!a &&
    !!b &&
    a.center[0] === b.center[0] &&
    a.center[1] === b.center[1] &&
    a.resolution === b.resolution
  );
}

/**
 * A 50 km native scale bar occupies about 100 CSS pixels at the requested centre.
 * This sets a ground resolution, not a radius, viewport extent or static label.
 * OpenLayers ScaleLine still calculates its own displayed distance and units.
 */
export function analystLocalCamera(
  longitude: number,
  latitude: number,
  projection: ProjectionLike = "EPSG:3857",
): MapCamera {
  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude <= -90 ||
    latitude >= 90
  )
    throw new Error(
      "The requested map location must contain valid finite coordinates.",
    );
  const center = fromLonLat([longitude, latitude], projection) as [
    number,
    number,
  ];
  const metresPerMapUnit = getPointResolution(projection, 1, center, "m");
  const camera = {
    center,
    resolution:
      ANALYST_SCALE_DISTANCE_METRES /
      ANALYST_SCALE_WIDTH_PIXELS /
      metresPerMapUnit,
  };
  return copyCamera(camera);
}

/** Shortest true projected edge; the closed geographic polygon is never modified. */
export function shortestProjectedEdge(
  ring: readonly (readonly number[])[],
): number {
  if (ring.length < 4) return 0;
  let shortest = Infinity;
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1],
      b = ring[i];
    if (![a[0], a[1], b[0], b[1]].every(Number.isFinite)) return 0;
    shortest = Math.min(shortest, Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return Number.isFinite(shortest) ? shortest : 0;
}

export function needsSelectionLocator(
  projectedEdge: number,
  resolution: number,
): boolean {
  return (
    Number.isFinite(projectedEdge) &&
    projectedEdge > 0 &&
    Number.isFinite(resolution) &&
    resolution > 0 &&
    projectedEdge / resolution < SELECTION_LOCATOR_BELOW_PIXELS
  );
}

/** Tab/focus alone does not constitute a deliberate map-navigation action. */
export function isMapInteractionKey(
  key: string,
  activatesControl: boolean,
): boolean {
  return (
    [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "+",
      "-",
      "=",
      "_",
    ].includes(key) ||
    (activatesControl && (key === "Enter" || key === " "))
  );
}
