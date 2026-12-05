import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  Bounds,
  GridDataset,
  Metadata,
  PointCollection,
  Target,
} from "../data/types";
import { inBounds } from "../data/projection";
import {
  REVIEW_POINTS,
  buildLocalSearchIndex,
  modelledCellAt,
  parseCoordinates,
  searchLocal,
} from "./localSearch";

const readJSON = <T>(path: string): T =>
  JSON.parse(
    readFileSync(new URL(`../../public/${path}`, import.meta.url), "utf8"),
  );
interface CompactGrid {
  model_version: string;
  crs: string;
  grid_origin_m: [number, number];
  grid_resolution_m: number;
  bounds: Bounds;
  columns: string[];
  cells: (number | string | null)[][];
}

// Actual shipped metadata, index rows, record locations and saved results. Search
// never reads polygon geometry; no duplicate geometry construction is needed here.
const metadata = readJSON<Metadata>("snapshot/metadata.json");
const rawGrid = readJSON<CompactGrid>("snapshot/grid.json");
const column = (name: string) => {
  const index = rawGrid.columns.indexOf(name);
  if (index < 0) throw new Error(`Missing real fixture column: ${name}`);
  return index;
};
const grid: GridDataset = {
  modelVersion: rawGrid.model_version,
  crs: rawGrid.crs,
  origin: rawGrid.grid_origin_m,
  resolution: rawGrid.grid_resolution_m,
  bounds: rawGrid.bounds,
  layer: "score",
  cells: rawGrid.cells.map((row) => ({
    id: row[column("cell_id")] as string,
    row: row[column("grid_row")] as number,
    col: row[column("grid_col")] as number,
    longitude: row[column("longitude")] as number,
    latitude: row[column("latitude")] as number,
  })),
  values: rawGrid.cells.map((row) => row[column("score")] as number | null),
  geometry: { type: "FeatureCollection", features: [] },
};
const deposits = readJSON<PointCollection>("snapshot/deposits.geojson");
const candidates = readJSON<Target[]>("snapshot/targets.json");
const towns = readJSON<PointCollection>("basemap/towns.geojson");
const index = buildLocalSearchIndex(
  grid,
  metadata,
  "snapshot",
  deposits,
  candidates,
  towns,
);

afterEach(() => vi.unstubAllGlobals());

describe("local search against the actual saved project", () => {
  it("retains both exact review coordinates and independently expected cell IDs", () => {
    const expected = [
      {
        query: "Tennant Creek review",
        latitude: -19.65,
        longitude: 134.19,
        cellId: "r-422_c45",
      },
      {
        query: "Cloncurry review",
        latitude: -20.7,
        longitude: 140.5,
        cellId: "r-451_c175",
      },
    ];
    expect(REVIEW_POINTS).toHaveLength(2);
    for (const point of expected) {
      const [result] = searchLocal(index, point.query);
      expect(result).toMatchObject({
        kind: "review",
        latitude: point.latitude,
        longitude: point.longitude,
        cellId: point.cellId,
        supported: true,
        sourceMode: "snapshot",
        modelVersion: metadata.selected_model.version,
      });
      expect(
        modelledCellAt(
          grid,
          metadata,
          point.latitude,
          point.longitude,
          index.cells,
        )?.id,
      ).toBe(point.cellId);
      const row = grid.cells.findIndex((cell) => cell.id === point.cellId);
      expect(grid.values[row]).toBe(0);
    }
  });

  it("keeps local town points distinct from review points and ranks exact place names first", () => {
    for (const name of ["Cloncurry", "Tennant Creek"]) {
      const actualTown = towns.features.find(
        (feature) => feature.properties.name === name,
      )!;
      const results = searchLocal(index, name);
      const town = results.find((result) => result.kind === "place")!;
      const review = results.find((result) => result.kind === "review")!;
      expect(results[0]).toBe(town);
      expect([town.longitude, town.latitude]).toEqual(
        actualTown.geometry.coordinates,
      );
      expect([town.longitude, town.latitude]).not.toEqual([
        review.longitude,
        review.latitude,
      ]);
      expect(town.detail).toContain("Town label point");
      expect(review.detail).toContain("Exact project review coordinates");
    }
    expect(searchLocal(index, "  CLÓNCURRY  ")[0].label).toBe("Cloncurry");
  });

  it("identifies Starra at its original location inside the bbox but outside the actual serving index", () => {
    const actual = deposits.features.find((feature) =>
      String(feature.properties.deposit_name).startsWith("Starra"),
    )!;
    const [longitude, latitude] = actual.geometry.coordinates;
    expect(inBounds(longitude, latitude, grid.bounds)).toBe(true);
    expect(index.cells.has("r-473_c174")).toBe(false);
    expect(
      modelledCellAt(grid, metadata, latitude, longitude, index.cells),
    ).toBeUndefined();
    const [result] = searchLocal(index, "Starra");
    expect(result).toMatchObject({
      kind: "deposit",
      supported: false,
      latitude,
      longitude,
      cellId: "r-473_c174",
      label: actual.properties.deposit_name,
    });
    expect(result.detail).not.toMatch(/E2|score/i);
  });

  it("shows only supported study-relevant defaults while retaining honest outside-support named results", () => {
    const defaults = searchLocal(index, "");
    expect(defaults.length).toBeGreaterThanOrEqual(2);
    expect(defaults.length).toBeLessThanOrEqual(6);
    expect(defaults.every((result) => result.supported)).toBe(true);
    expect(
      defaults.slice(0, 2).every((result) => result.kind === "review"),
    ).toBe(true);
    for (const result of defaults)
      expect(index.cells.has(result.cellId!)).toBe(true);
    for (const name of ["Alice Springs", "Darwin", "Katherine", "Winton"]) {
      expect(defaults.some((result) => result.label === name)).toBe(false);
      const [outside] = searchLocal(index, name);
      expect(outside).toMatchObject({
        label: name,
        kind: "place",
        supported: false,
      });
    }
  });

  it("returns exact IDs at real cell centres and bounded prefixes without listing every cell", () => {
    const id = "r-451_c175";
    const cell = index.cells.get(id)!;
    expect(searchLocal(index, id)).toEqual([
      expect.objectContaining({
        kind: "cell",
        cellId: id,
        latitude: cell.latitude,
        longitude: cell.longitude,
        supported: true,
        modelVersion: grid.modelVersion,
        sourceMode: "snapshot",
      }),
    ]);
    expect(searchLocal(index, " R-451_C175 ")[0].cellId).toBe(id);
    for (const [limit, expectedCount] of [
      [undefined, 8],
      [3, 3],
      [999, 12],
      [0, 1],
      [-4, 1],
      [3.9, 3],
      [Infinity, 12],
    ] as const) {
      const matches = searchLocal(index, "r-", limit);
      expect(matches).toHaveLength(expectedCount);
      expect(
        matches.every(
          (match) =>
            match.kind === "cell" &&
            match.label.startsWith("r-") &&
            index.cells.has(match.cellId!),
        ),
      ).toBe(true);
    }
    expect(searchLocal(index, "r-473_c174")).toEqual([]);
    expect(searchLocal(index, "r-99999_c99999")).toEqual([]);
  });

  it("keeps even a nonfinite caller limit bounded for a broad cell prefix", () => {
    const matches = searchLocal(index, "r", NaN);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.length).toBeLessThanOrEqual(12);
  });

  it("finds the real candidate by its visible label and keeps unknown queries empty", () => {
    const first = candidates[0];
    const candidate = searchLocal(index, "Candidate 01").find(
      (result) => result.kind === "candidate",
    )!;
    expect(candidate).toMatchObject({
      latitude: first.latitude,
      longitude: first.longitude,
      cellId: first.cell_id,
      supported: true,
      modelVersion: first.model_version,
    });
    expect(candidate.detail).toContain(first.score.toFixed(1));
    expect(searchLocal(index, "target 1").map((result) => result.id)).toEqual([
      "candidate-1",
    ]);
    for (const actual of candidates) {
      expect(
        searchLocal(
          index,
          `Candidate ${String(actual.rank).padStart(2, "0")}`,
        ).map((result) => result.cellId),
      ).toEqual([actual.cell_id]);
    }
    expect(searchLocal(index, "No such mine zqxv 91827")).toEqual([]);
    expect(searchLocal(index, "-20.7, 140.5")).toEqual([]);
  });
});

describe("coordinate syntax, range and served support are separate checks", () => {
  it.each([
    [" −20.70 ", " 140.50 ", -20.7, 140.5],
    ["-19.65", "+134.19", -19.65, 134.19],
    [".5", "-.25", 0.5, -0.25],
    ["-2.07e1", "1.405e2", -20.7, 140.5],
    ["-90", "-180", -90, -180],
    ["90", "180", 90, 180],
  ])(
    "parses valid decimal input %s, %s without changing order",
    (lat, lon, expectedLat, expectedLon) => {
      expect(parseCoordinates(String(lat), String(lon))).toEqual({
        latitude: expectedLat,
        longitude: expectedLon,
      });
    },
  );

  it.each([
    ["", "140.5"],
    ["-20.7", ""],
    ["NaN", "140.5"],
    ["Infinity", "140.5"],
    ["20S", "140.5"],
    ["-20,70", "140.5"],
    ["0x14", "140.5"],
    ["1_000", "140.5"],
    ["-20.7 140.5", "140.5"],
    ["-20.7", "140.5°"],
    ["--20.7", "140.5"],
  ])("rejects malformed input %s, %s", (lat, lon) => {
    expect(() => parseCoordinates(lat, lon)).toThrow(/decimal degrees/);
  });

  it.each([
    ["90.0001", "140.5"],
    ["-90.0001", "140.5"],
    ["-20.7", "180.0001"],
    ["-20.7", "-180.0001"],
    ["1e999", "140.5"],
    ["140.5", "-20.7"],
  ])(
    "rejects global bounds/nonfinite input %s, %s rather than clamping or swapping",
    (lat, lon) => {
      expect(() => parseCoordinates(lat, lon)).toThrow(
        /never swapped or clamped/,
      );
    },
  );

  it("accepts globally valid unmodelled coordinates as syntax, then returns no served cell", () => {
    const point = parseCoordinates("0", "0");
    expect(
      modelledCellAt(
        grid,
        metadata,
        point.latitude,
        point.longitude,
        index.cells,
      ),
    ).toBeUndefined();
    expect(() =>
      modelledCellAt(grid, metadata, NaN, 140.5, index.cells),
    ).toThrow();
    expect(() =>
      modelledCellAt(grid, metadata, -20.7, 181, index.cells),
    ).toThrow();
  });
});

describe("active-source identity and explicit API-only fixtures", () => {
  it("rejects inconsistent grid/metadata, candidate versions and contradictory in-support object IDs", () => {
    const wrongMeta = {
      ...metadata,
      selected_model: { ...metadata.selected_model, version: "wrong-model" },
    };
    expect(() =>
      buildLocalSearchIndex(
        grid,
        wrongMeta,
        "snapshot",
        deposits,
        candidates,
        towns,
      ),
    ).toThrow(/versions disagree/);
    expect(() =>
      modelledCellAt(grid, wrongMeta, -20.7, 140.5, index.cells),
    ).toThrow(/versions disagree/);
    expect(() =>
      buildLocalSearchIndex(
        grid,
        metadata,
        "snapshot",
        deposits,
        [{ ...candidates[0], model_version: "wrong-model" }],
        towns,
      ),
    ).toThrow(/another model version/);
    expect(() =>
      buildLocalSearchIndex(
        grid,
        metadata,
        "snapshot",
        deposits,
        [{ ...candidates[0], cell_id: "r-451_c175" }],
        towns,
      ),
    ).toThrow(/containing grid cell/);
  });

  it("indexes only the supplied API objects and version, without reading snapshot records or scores", () => {
    // Synthetic API response fixture, deliberately a different model, one-cell
    // membership, record name, candidate rank and score. It is not a live API run.
    const apiCell = { ...index.cells.get(candidates[0].cell_id)! };
    const version = "synthetic-api-fixture-v2";
    const apiGrid: GridDataset = {
      ...grid,
      cells: [apiCell],
      values: [17.25],
      modelVersion: version,
    };
    const apiMeta: Metadata = {
      ...metadata,
      selected_model: { ...metadata.selected_model, version },
    };
    const apiDeposits: PointCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [apiCell.longitude, apiCell.latitude],
          },
          properties: {
            deposit_name: "API fixture record only",
            cell_id: apiCell.id,
            record_type: "known_iocg_deposit",
          },
        },
      ],
    };
    const apiCandidate: Target = {
      ...candidates[0],
      rank: 7,
      score: 17.25,
      model_version: version,
      geological_reason: "Synthetic test evidence only",
    };
    const network = vi.fn(() => {
      throw new Error("Search must not fetch an alternate source");
    });
    vi.stubGlobal("fetch", network);
    const api = buildLocalSearchIndex(
      apiGrid,
      apiMeta,
      "api",
      apiDeposits,
      [apiCandidate],
      towns,
    );
    expect(api.sourceMode).toBe("api");
    expect(api.modelVersion).toBe(version);
    expect(api.cells.size).toBe(1);
    expect(api.cells.get(apiCell.id)).toBe(apiCell);
    expect(
      api.named.every(
        (result) =>
          result.sourceMode === "api" && result.modelVersion === version,
      ),
    ).toBe(true);
    expect(searchLocal(api, "API fixture record only")).toHaveLength(1);
    expect(searchLocal(api, "Candidate 07")[0].detail).toContain("17.3 / 100");
    expect(searchLocal(api, "Candidate 01")).toEqual([]);
    expect(searchLocal(api, "Starra")).toEqual([]);
    expect(searchLocal(api, "r-451_c175")).toEqual([]);
    expect(searchLocal(api, "Cloncurry review")[0].supported).toBe(false);
    expect(
      searchLocal(api, "Cloncurry").find((result) => result.kind === "place")
        ?.supported,
    ).toBe(false);
    expect(network).not.toHaveBeenCalled();
    expect(index.cells.size).toBe(metadata.cell_count);
  });
});
