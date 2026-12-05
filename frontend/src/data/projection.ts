import proj4 from "proj4";
import type { FeatureCollection, Polygon } from "geojson";
import type { Bounds, GridCell } from "./types";
import { DataError, validateCoordinates } from "./http";

// EPSG:3577 definition verified against the exported PyProj fixture. No network CRS lookup.
export const EPSG3577_PROJ4 =
  "+proj=aea +lat_0=0 +lon_0=132 +lat_1=-18 +lat_2=-36 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs +type=crs";
const WGS84 = "+proj=longlat +datum=WGS84 +no_defs";
export function gridId(row: number, col: number): string {
  return `r${row}_c${col}`;
}
export function gridIndex(
  x: number,
  y: number,
  resolution = 5000,
  origin: [number, number] = [0, 0],
): [number, number] {
  // floor is essential: truncation assigns negative southern-hemisphere rows incorrectly.
  return [
    Math.floor((y - origin[1]) / resolution),
    Math.floor((x - origin[0]) / resolution),
  ];
}
export function toLonLat(
  x: number,
  y: number,
  definition = EPSG3577_PROJ4,
): [number, number] {
  return proj4(definition, WGS84, [x, y]) as [number, number];
}
export function coordinateId(
  lat: number,
  lon: number,
  resolution = 5000,
  origin: [number, number] = [0, 0],
  definition = EPSG3577_PROJ4,
): string {
  validateCoordinates(lat, lon);
  let xy: number[];
  try {
    xy = proj4(WGS84, definition, [lon, lat]);
  } catch {
    throw new DataError(
      "These coordinates cannot be transformed into the analysis grid.",
      "invalid",
      422,
    );
  }
  if (!xy.every(Number.isFinite))
    throw new DataError(
      "These coordinates cannot be transformed into the analysis grid.",
      "invalid",
      422,
    );
  const [row, col] = gridIndex(xy[0], xy[1], resolution, origin);
  return gridId(row, col);
}
export function makeGeometry(
  cells: GridCell[],
  resolution = 5000,
  origin: [number, number] = [0, 0],
  definition = EPSG3577_PROJ4,
): {
  geometry: FeatureCollection<Polygon, { cell_id: string }>;
  bounds: Bounds;
} {
  const vertices = new Map<string, [number, number]>();
  const bounds: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const vertex = (row: number, col: number): [number, number] => {
    const key = `${row},${col}`;
    let value = vertices.get(key);
    if (!value) {
      value = toLonLat(
        origin[0] + col * resolution,
        origin[1] + row * resolution,
        definition,
      );
      if (!value.every(Number.isFinite))
        throw new DataError(
          "The grid contains invalid projected geometry.",
          "malformed",
        );
      vertices.set(key, value);
      bounds[0] = Math.min(bounds[0], value[0]);
      bounds[1] = Math.min(bounds[1], value[1]);
      bounds[2] = Math.max(bounds[2], value[0]);
      bounds[3] = Math.max(bounds[3], value[1]);
    }
    return value;
  };
  const geometry: FeatureCollection<Polygon, { cell_id: string }> = {
    type: "FeatureCollection",
    features: cells.map((cell, index) => ({
      type: "Feature",
      id: index,
      properties: { cell_id: cell.id },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            vertex(cell.row, cell.col),
            vertex(cell.row, cell.col + 1),
            vertex(cell.row + 1, cell.col + 1),
            vertex(cell.row + 1, cell.col),
            vertex(cell.row, cell.col),
          ],
        ],
      },
    })),
  };
  return { geometry, bounds };
}
export function inBounds(lon: number, lat: number, box: Bounds): boolean {
  return lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3];
}
