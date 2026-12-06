import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  Bounds,
  GridDataset,
  Metadata,
  PointCollection,
} from "../data/types";
import { buildLocalSearchIndex, searchLocal } from "./localSearch";
import {
  parseCellReference,
  resolveCellReference,
  serializeCellReference,
} from "./cellTransfer";
import type { CellReference } from "./cellTransfer";

const readJSON = <T>(path: string): T =>
  JSON.parse(
    readFileSync(
      new URL(`../../public/snapshot/${path}`, import.meta.url),
      "utf8",
    ),
  );
const metadata = readJSON<Metadata>("metadata.json");
const raw = readJSON<{
  model_version: string;
  crs: string;
  grid_origin_m: [number, number];
  grid_resolution_m: number;
  bounds: Bounds;
  columns: string[];
  cells: (string | number | null)[][];
}>("grid.json");
const column = (name: string) => {
  const result = raw.columns.indexOf(name);
  if (result < 0) throw new Error(`Missing real fixture column ${name}`);
  return result;
};
// Real shipped cell centres and metadata; no second polygon set is constructed.
const grid: GridDataset = {
  modelVersion: raw.model_version,
  crs: raw.crs,
  origin: raw.grid_origin_m,
  resolution: raw.grid_resolution_m,
  bounds: raw.bounds,
  layer: "score",
  cells: raw.cells.map((row) => ({
    id: row[column("cell_id")] as string,
    row: row[column("grid_row")] as number,
    col: row[column("grid_col")] as number,
    longitude: row[column("longitude")] as number,
    latitude: row[column("latitude")] as number,
  })),
  values: [],
  geometry: { type: "FeatureCollection", features: [] },
};
const empty: PointCollection = { type: "FeatureCollection", features: [] };
const index = buildLocalSearchIndex(
  grid,
  metadata,
  "snapshot",
  empty,
  [],
  empty,
);
const sampleIds = [
  grid.cells[0].id,
  grid.cells.at(-1)!.id,
  "r-335_c41",
  "r-422_c45",
  "r-409_c154",
  "r-332_c101",
  "r-451_c175",
];
function legacy(cellId = "r-409_c154"): CellReference {
  const cell = index.cells.get(cellId);
  if (!cell) throw new Error(`Missing real fixture cell ${cellId}`);
  return {
    cellId,
    latitude: cell.latitude,
    longitude: cell.longitude,
    modelVersion: metadata.selected_model.version,
  };
}
const complete = (): CellReference => ({
  ...legacy(),
  sourceMode: "snapshot",
  sourceRevision: metadata.source_revision,
  generatedAt: metadata.generated_at,
});
function parse(text: string): CellReference {
  const result = parseCellReference(text);
  expect(result.status).toBe("parsed");
  if (result.status !== "parsed")
    throw new Error("Expected a parsed test reference");
  return result.reference;
}

afterEach(() => vi.unstubAllGlobals());

describe("bounded copied-cell serialization and parsing", () => {
  it("preserves the exact legacy report and full numeric precision", () => {
    const reference = legacy();
    const expected = [
      reference.cellId,
      `Cell centre (WGS84): ${reference.latitude}, ${reference.longitude}`,
      `Model: ${reference.modelVersion}`,
    ].join("\n");
    expect(serializeCellReference(reference)).toBe(expected);
    expect(parse(expected)).toEqual(reference);
    // Preserve the current export exactly; PROJ patch versions can differ at machine epsilon.
    expect(parse(expected).latitude).toBe(reference.latitude);
    expect(parse(expected).longitude).toBe(reference.longitude);
    expect(parse(expected).latitude).toBeCloseTo(-18.885149118420614, 12);
    expect(parse(expected).longitude).toBeCloseTo(139.35159412271184, 12);
  });

  it("round-trips actual positive, zero, tiny-positive and footprint-edge cells in raw and flattened forms", () => {
    for (const cellId of sampleIds) {
      const reference = legacy(cellId);
      const report = serializeCellReference(reference);
      for (const text of [
        report,
        report.replaceAll("\n", "\r\n"),
        report.replaceAll("\n", " "),
        report.replaceAll("\n", ""),
      ]) {
        const resolved = resolveCellReference(parse(text), index);
        expect(resolved.status).toBe("ready");
        if (resolved.status !== "ready")
          throw new Error("Real cell did not resolve");
        expect(resolved.result.cellId).toBe(cellId);
        expect(resolved.result.latitude).toBe(reference.latitude);
        expect(resolved.result.longitude).toBe(reference.longitude);
        expect(resolved.result.modelVersion).toBe(index.modelVersion);
        expect(resolved.result.sourceMode).toBe("snapshot");
        expect(resolved.incompleteIdentity).toBe(true);
      }
    }
  });

  it("appends optional source fields in fixed order without discarding any present field", () => {
    const reference = complete();
    const report = serializeCellReference(reference);
    expect(report.split("\n").slice(3)).toEqual([
      "Source mode: snapshot",
      `Source revision: ${metadata.source_revision}`,
      `Generated at: ${metadata.generated_at}`,
    ]);
    expect(parse(report)).toEqual(reference);
    expect(parse(report.replaceAll("\n", ""))).toEqual(reference);
    const resolved = resolveCellReference(
      parse(report.replaceAll("\n", " ")),
      index,
    );
    expect(resolved.status).toBe("ready");
    if (resolved.status === "ready")
      expect(resolved.incompleteIdentity).toBe(false);
    for (const fields of [
      { sourceMode: "snapshot" as const },
      { sourceRevision: metadata.source_revision },
      { generatedAt: metadata.generated_at },
      { sourceMode: "snapshot" as const, generatedAt: metadata.generated_at },
    ]) {
      expect(parse(serializeCellReference({ ...legacy(), ...fields }))).toEqual(
        { ...legacy(), ...fields },
      );
    }
  });

  it("leaves bare IDs, prefix IDs, place names and the separate coordinate workflow unchanged", () => {
    for (const query of [
      "r-422_c45",
      "R-422_C45",
      "r-422",
      "Cloncurry",
      "-20.7, 140.5",
      "Candidate 01",
      "",
    ]) {
      expect(parseCellReference(query)).toEqual({ status: "not-reference" });
    }
    expect(searchLocal(index, "r-422_c45")[0].cellId).toBe("r-422_c45");
  });

  it("rejects pasted prose, duplicate, reordered, missing and unsupported fields without extracting an ID", () => {
    const report = serializeCellReference(complete());
    const short = serializeCellReference(legacy());
    for (const text of [
      `Please inspect ${report}`,
      `${report}\nThis is interesting.`,
      `I think r-409_c154 should be investigated`,
      `${short}\nModel: other-model`,
      `${report}\nSource mode: api`,
      short.split("\n").reverse().join("\n"),
      short.replace("Model: phase-b3-v1", ""),
      `${short}\nScore: 99`,
      short.replace("Cell centre (WGS84)", "Cell centre (EPSG:3577)"),
      report.replace("Source mode: snapshot", "Source mode: live"),
      report.replace("Generated at: ", "Export date: "),
      JSON.stringify(complete()),
    ]) {
      expect(parseCellReference(text).status, text).toBe("invalid");
    }
  });

  it("rejects malformed identifiers and nonfinite, swapped or out-of-range coordinates", () => {
    const reference = legacy();
    const report = serializeCellReference(reference);
    for (const badId of [
      "r-0409_c154",
      "r-0_c154",
      "r-9007199254740992_c154",
    ]) {
      expect(
        parseCellReference(report.replace(reference.cellId, badId)).status,
      ).toBe("invalid");
    }
    for (const pair of [
      "NaN, 140.5",
      "Infinity, 140.5",
      "1e999, 140.5",
      "-91, 140.5",
      "-20.7, 181",
      "140.5, -20.7",
      "20S, 140.5",
      "-20.7, 0x88",
    ]) {
      expect(
        parseCellReference(
          report.replace(`${reference.latitude}, ${reference.longitude}`, pair),
        ).status,
        pair,
      ).toBe("invalid");
    }
  });

  it("validates all serializer arguments instead of emitting a malformed copy report", () => {
    for (const patch of [
      { cellId: "invented" },
      { latitude: NaN },
      { longitude: Infinity },
      { modelVersion: "" },
      { modelVersion: "phase-b3-v1\nSource mode: api" },
      { sourceMode: "live" },
      { sourceRevision: "" },
      { generatedAt: "not-a-date" },
      { generatedAt: "2026-02-30T00:00:00Z" },
      { generatedAt: "2026-12-04T24:00:00Z" },
      { generatedAt: "2026-12-04T00:00:00" },
    ]) {
      expect(() =>
        serializeCellReference({ ...legacy(), ...patch } as CellReference),
      ).toThrow();
    }
    const leap = { ...legacy(), generatedAt: "2024-02-29T23:59:59.123Z" };
    expect(parse(serializeCellReference(leap))).toEqual(leap);
  });
});

describe("active-grid agreement and source decisions", () => {
  it("rejects conflicting known-cell fields and coordinates outside actual support", () => {
    const first = legacy("r-422_c45"),
      second = legacy("r-451_c175");
    const conflict = resolveCellReference(
      { ...first, latitude: second.latitude, longitude: second.longitude },
      index,
    );
    expect(conflict.status).toBe("invalid");
    if (conflict.status === "invalid")
      expect(conflict.message).toMatch(
        /fields conflict.*r-451_c175.*r-422_c45/,
      );
    const outside = resolveCellReference(
      { ...first, latitude: 0, longitude: 0 },
      index,
    );
    expect(outside.status).toBe("invalid");
    if (outside.status === "invalid")
      expect(outside.message).toMatch(/outside active model support/);
    const unsupported = resolveCellReference(
      {
        ...first,
        cellId: "r-473_c174",
        latitude: -21.681813,
        longitude: 140.482138,
      },
      index,
    );
    expect(unsupported.status).toBe("invalid");
    if (unsupported.status === "invalid")
      expect(unsupported.message).toMatch(/not in the active grid/);
  });

  it("uses the active projection and origin instead of a hardcoded or copied grid", () => {
    // Synthetic shifted-grid fixture: moving the 5 km origin one column east and
    // two rows south renumbers this unchanged real point by (-1 column,+2 rows).
    const original = index.cells.get("r-335_c41")!;
    const moved = { ...original, id: "r-333_c40", row: -333, col: 40 };
    const shiftedGrid = {
      ...grid,
      origin: [5000, -10000] as [number, number],
      cells: [moved],
    };
    const shifted = buildLocalSearchIndex(
      shiftedGrid,
      metadata,
      "snapshot",
      empty,
      [],
      empty,
    );
    const resolved = resolveCellReference(
      { ...legacy(original.id), cellId: moved.id },
      shifted,
    );
    expect(resolved.status).toBe("ready");
    expect(shifted.gridDefinition.origin).toEqual([5000, -10000]);
    expect(shifted.gridDefinition.origin).not.toBe(shiftedGrid.origin);
    expect(shifted.gridDefinition.proj4).toBe(metadata.grid_proj4);
  });

  it("cannot accept a reference against an unusable active grid definition", () => {
    for (const patch of [
      { resolution: 0 },
      { resolution: Infinity },
      { origin: [NaN, 0] as [number, number] },
      { proj4: "" },
      { proj4: "invalid-projection-fixture" },
    ]) {
      const invalid = {
        ...index,
        gridDefinition: { ...index.gridDefinition, ...patch },
      };
      expect(resolveCellReference(complete(), invalid).status).toBe("invalid");
    }
  });

  it.each([
    [{ modelVersion: "older-model-v0" }, /Model: copied older-model-v0/],
    [{ sourceMode: "api" }, /Source mode: copied api/],
    [
      { sourceRevision: "older-revision" },
      /Source revision: copied older-revision/,
    ],
    [
      { generatedAt: "2026-12-03T10:40:30Z" },
      /Generated at: copied 2026-12-03/,
    ],
  ])(
    "requires an explicit current-model decision for changed identity %s",
    (patch, expected) => {
      const reference = { ...complete(), ...patch } as CellReference;
      const resolved = resolveCellReference(
        parse(serializeCellReference(reference)),
        index,
      );
      expect(resolved.status).toBe("confirm");
      if (resolved.status !== "confirm")
        throw new Error("Missing identity decision");
      expect(resolved.differences.join(" ")).toMatch(expected);
      expect(resolved.message).toMatch(/does not reproduce a historical score/);
      expect(resolved.result.modelVersion).toBe(index.modelVersion);
      expect(resolved.result.sourceMode).toBe(index.sourceMode);
      expect(resolved.result.cellId).toBe(reference.cellId);
    },
  );

  it("treats supplied but unverifiable provenance as a decision, and legacy omissions as visibly incomplete", () => {
    const unknown = {
      ...index,
      sourceRevision: undefined,
      generatedAt: undefined,
    };
    const unresolved = resolveCellReference(complete(), unknown);
    expect(unresolved.status).toBe("confirm");
    if (unresolved.status === "confirm") {
      expect(unresolved.differences).toHaveLength(2);
      expect(unresolved.differences.join(" ")).toMatch(/cannot be verified/);
    }
    const old = resolveCellReference(legacy(), index);
    expect(old.status).toBe("ready");
    if (old.status === "ready") expect(old.incompleteIdentity).toBe(true);
  });

  it("never falls back to snapshot membership or fetches when the supplied active source is API", () => {
    const network = vi.fn(() => {
      throw new Error("No alternate-source request allowed");
    });
    vi.stubGlobal("fetch", network);
    const cell = index.cells.get(complete().cellId)!;
    const apiGrid = {
      ...grid,
      cells: [cell],
      modelVersion: "synthetic-api-model",
    };
    const apiMeta = {
      ...metadata,
      selected_model: {
        ...metadata.selected_model,
        version: apiGrid.modelVersion,
      },
      source_revision: "synthetic-api-revision",
      generated_at: undefined,
    };
    const api = buildLocalSearchIndex(
      apiGrid,
      apiMeta,
      "api",
      empty,
      [],
      empty,
    );
    expect(resolveCellReference(legacy("r-422_c45"), api).status).toBe(
      "invalid",
    );
    const sameCell = resolveCellReference(complete(), api);
    expect(sameCell.status).toBe("confirm");
    if (sameCell.status === "confirm") {
      expect(sameCell.result.sourceMode).toBe("api");
      expect(sameCell.result.modelVersion).toBe("synthetic-api-model");
      expect(sameCell.differences).toHaveLength(4);
    }
    expect(network).not.toHaveBeenCalled();
    expect(index.cells.size).toBe(30380);
    expect(api.cells.size).toBe(1);
  });

  it("does not mutate the copied identity or the active cell while resolving", () => {
    const reference = Object.freeze(complete());
    const cell = index.cells.get(reference.cellId)!;
    const before = JSON.stringify(cell);
    resolveCellReference(reference, index);
    expect(reference).toEqual(complete());
    expect(JSON.stringify(cell)).toBe(before);
    const later = { ...index, modelVersion: "new-current-model" };
    expect(resolveCellReference(reference, later).status).toBe("confirm");
  });
});
