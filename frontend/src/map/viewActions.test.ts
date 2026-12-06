import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fromLonLat, getPointResolution, toLonLat } from "ol/proj.js";
import {
  SCALE_LINE_MIN_WIDTH,
  analystLocalCamera,
  copyCamera,
  isMapInteractionKey,
  needsSelectionLocator,
  sameCamera,
  shortestProjectedEdge,
  validCamera,
  type MapCamera,
} from "./viewActions";

const fixture = JSON.parse(
  readFileSync(
    new URL("../../public/snapshot/geometry-fixtures.json", import.meta.url),
    "utf8",
  ),
) as {
  cells: {
    cell_id: string;
    centroid_wgs84: [number, number];
    corners_wgs84: [number, number][];
  }[];
  queries: { name: string; longitude: number; latitude: number }[];
};

describe("explicit Analyst ground-scale focus", () => {
  for (const query of fixture.queries.filter((row) =>
    ["Cloncurry", "Tennant Creek"].includes(row.name),
  )) {
    it(`centres ${query.name}'s actual review coordinate with a genuine 50 km scale interval`, () => {
      const camera = analystLocalCamera(query.longitude, query.latitude);
      const roundTrip = toLonLat(camera.center);
      expect(roundTrip[0]).toBeCloseTo(query.longitude, 10);
      expect(roundTrip[1]).toBeCloseTo(query.latitude, 10);
      const metresPerPixel = getPointResolution(
        "EPSG:3857",
        camera.resolution,
        camera.center,
        "m",
      );
      expect(metresPerPixel).toBeCloseTo(500, 10);
      // OpenLayers chooses readable 1/2/5 metric intervals. A 20 km bar is
      // below the native minimum; the next 50 km interval occupies 100 px.
      expect(20_000 / metresPerPixel).toBeLessThan(SCALE_LINE_MIN_WIDTH);
      expect(50_000 / metresPerPixel).toBeGreaterThanOrEqual(
        SCALE_LINE_MIN_WIDTH,
      );
      expect(50_000 / metresPerPixel).toBeCloseTo(100, 10);
    });
  }

  it("adjusts projected resolution with latitude instead of assuming a zoom level", () => {
    const equator = analystLocalCamera(136, 0);
    const south = analystLocalCamera(136, -40);
    expect(south.resolution).toBeGreaterThan(equator.resolution);
    expect(south.resolution).not.toBe(equator.resolution);
    for (const latitude of [-26, -20, -15, -8]) {
      const camera = analystLocalCamera(136, latitude);
      expect(
        getPointResolution("EPSG:3857", camera.resolution, camera.center, "m"),
      ).toBeCloseTo(500, 10);
    }
  });

  it("takes no viewport width or panel state, so the same requested centre has the same scale", () => {
    const first = analystLocalCamera(134.2, -19.65);
    const later = analystLocalCamera(134.2, -19.65);
    expect(first).toEqual(later);
    expect(first).not.toBe(later);
    expect(first.center).not.toBe(later.center);
  });

  it.each([
    [NaN, -20],
    [Infinity, -20],
    [181, -20],
    [-181, -20],
    [136, 90],
    [136, -90],
    [136, NaN],
  ])(
    "rejects an invalid focus at %s, %s without yielding a corrupt camera",
    (longitude, latitude) =>
      expect(() => analystLocalCamera(longitude, latitude)).toThrow(
        /coordinates/,
      ),
  );
});

describe("capture and restoration camera contracts", () => {
  it("preserves full precision and separates the saved centre from the mutable map array", () => {
    const live: MapCamera = {
      center: [14939167.814385001, -2231740.479369257],
      resolution: 533.8967246810038,
    };
    const saved = copyCamera(live);
    expect(saved).toEqual(live);
    expect(saved.center).not.toBe(live.center);
    live.center[0] += 250;
    expect(saved.center[0]).toBe(14939167.814385001);
    const restored = copyCamera(saved);
    restored.center[1] += 1;
    expect(saved.center[1]).toBe(-2231740.479369257);
  });

  it("compares exact camera position and resolution without conflating changed views", () => {
    const camera: MapCamera = {
      center: [12.123456789, -34.123456789],
      resolution: 523.123456789,
    };
    expect(sameCamera(camera, copyCamera(camera))).toBe(true);
    expect(
      sameCamera(camera, {
        ...camera,
        resolution: camera.resolution + 0.000001,
      }),
    ).toBe(false);
    expect(
      sameCamera(camera, {
        ...camera,
        center: [camera.center[0] + 0.000001, camera.center[1]],
      }),
    ).toBe(false);
    expect(sameCamera(camera, null)).toBe(false);
  });

  it("rejects missing, sparse, nonfinite or nonpositive camera values", () => {
    for (const value of [
      null,
      {},
      { center: [1, 2] },
      { center: [1, 2], resolution: 0 },
      { center: [1, 2], resolution: -1 },
      { center: [1, 2], resolution: Infinity },
      { center: [NaN, 2], resolution: 1 },
      { center: [1, "2"], resolution: 1 },
      { center: new Array(2), resolution: 1 },
      { center: [1, 2, 3], resolution: 1 },
    ]) {
      expect(validCamera(value)).toBe(false);
      expect(() => copyCamera(value as MapCamera)).toThrow(/finite map centre/);
    }
    expect(validCamera({ center: [0, 0], resolution: 0.001 })).toBe(true);
  });
});

describe("overview locator without changed grid geometry", () => {
  it("uses actual projected cell edges and leaves every supplied geographic corner unchanged", () => {
    for (const cell of fixture.cells) {
      const before = structuredClone(cell.corners_wgs84);
      const ring = cell.corners_wgs84.map((point) => fromLonLat(point));
      const edge = shortestProjectedEdge(ring);
      expect(edge).toBeGreaterThan(4_800);
      expect(edge).toBeLessThan(6_000);
      expect(needsSelectionLocator(edge, edge / 4)).toBe(true);
      expect(needsSelectionLocator(edge, edge / 24)).toBe(false);
      expect(cell.corners_wgs84).toEqual(before);
      expect(ring).toEqual(
        cell.corners_wgs84.map((point) => fromLonLat(point)),
      );
    }
  });

  it("transitions at the screen-space threshold and never treats invalid geometry as a cell", () => {
    expect(needsSelectionLocator(5_000, 500)).toBe(true);
    expect(needsSelectionLocator(6_000, 500)).toBe(false);
    expect(needsSelectionLocator(6_001, 500)).toBe(false);
    for (const [edge, resolution] of [
      [0, 500],
      [NaN, 500],
      [5_000, 0],
      [5_000, -1],
      [5_000, Infinity],
    ])
      expect(needsSelectionLocator(edge, resolution)).toBe(false);
    expect(shortestProjectedEdge([])).toBe(0);
    expect(
      shortestProjectedEdge([
        [0, 0],
        [NaN, 1],
        [1, 1],
        [0, 0],
      ]),
    ).toBe(0);
  });
});

describe("genuine keyboard navigation", () => {
  it("recognizes map navigation and control activation but does not cancel on Tab or focus alone", () => {
    for (const key of [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "+",
      "-",
      "=",
      "_",
    ])
      expect(isMapInteractionKey(key, false)).toBe(true);
    for (const key of ["Enter", " "]) {
      expect(isMapInteractionKey(key, true)).toBe(true);
      expect(isMapInteractionKey(key, false)).toBe(false);
    }
    for (const key of ["Tab", "Escape", "a", "Shift", "Control"]) {
      expect(isMapInteractionKey(key, false)).toBe(false);
      expect(isMapInteractionKey(key, true)).toBe(false);
    }
  });
});
