import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Bounds, Explanation, GridDataset, Metadata } from "../data/types";
import { COMPONENTS, LAYERS } from "../data/types";
import { identityKey, sameSource, sourceIdentity } from "./dataIdentity";
import type { SourceIdentity } from "./dataIdentity";
import { chooseTourCell, ownsTour, tourValue } from "./scaleTour";

const read = <T>(path: string): T =>
  JSON.parse(
    readFileSync(
      new URL(`../../public/snapshot/${path}`, import.meta.url),
      "utf8",
    ),
  );
const meta = read<Metadata>("metadata.json");
const raw = read<{
  model_version: string;
  crs: string;
  grid_origin_m: [number, number];
  grid_resolution_m: number;
  bounds: Bounds;
  columns: string[];
  cells: (number | string | null)[][];
}>("grid.json");
const column = (name: string) => {
  const index = raw.columns.indexOf(name);
  if (index < 0) throw new Error(`Missing real fixture column ${name}`);
  return index;
};
// Real shipped scalar rows and centres; these helpers do not need a second
// polygon set or any network/API call.
const grid: GridDataset = {
  modelVersion: raw.model_version,
  crs: raw.crs,
  origin: raw.grid_origin_m,
  resolution: raw.grid_resolution_m,
  bounds: raw.bounds,
  cells: raw.cells.map((row) => ({
    id: row[column("cell_id")] as string,
    row: row[column("grid_row")] as number,
    col: row[column("grid_col")] as number,
    longitude: row[column("longitude")] as number,
    latitude: row[column("latitude")] as number,
  })),
  values: raw.cells.map((row) => row[column("score")] as number | null),
  layer: "score",
  geometry: { type: "FeatureCollection", features: [] },
};
function explanation(cellId: string): Explanation {
  const cell = grid.cells.find((value) => value.id === cellId);
  if (!cell) throw new Error(`Missing real fixture cell ${cellId}`);
  const block = `r${Math.floor(cell.row / 10)}_c${Math.floor(cell.col / 10)}`;
  const data = read<Record<string, Explanation>>(`explanations/${block}.json`)[
    cellId
  ];
  if (!data) throw new Error(`Missing real fixture explanation ${cellId}`);
  return data;
}
const positive = explanation("r-335_c41");
const zero = explanation("r-422_c45");
const tiny = explanation("r-409_c154");
const identity = sourceIdentity(meta, "snapshot");

describe("walkthrough ownership is tied to the full active source", () => {
  it("captures actual scientific metadata independently of UI-only metadata", () => {
    const before = JSON.stringify(meta);
    expect(identity).toEqual({
      dataMode: "snapshot",
      modelVersion: meta.selected_model.version,
      sourceRevision: meta.source_revision ?? undefined,
      snapshotGeneratedAt: meta.generated_at,
    });
    expect(
      sourceIdentity(
        { ...meta, ui_build: "synthetic-ui-only-change" },
        "snapshot",
      ),
    ).toEqual(identity);
    expect(JSON.stringify(meta)).toBe(before);
  });

  it("accepts only the current owner and rejects cancelled or superseded asynchronous requests", () => {
    const owner = { id: 9, identity };
    expect(ownsTour(owner, 9, { ...identity })).toBe(true);
    expect(ownsTour(owner, 8, identity)).toBe(false);
    expect(ownsTour({ ...owner, id: 10 }, 9, identity)).toBe(false);
    expect(ownsTour(null, 9, identity)).toBe(false);
  });

  it.each([
    { dataMode: "api" as const },
    { modelVersion: "synthetic-other-model" },
    { sourceRevision: "synthetic-other-source-revision" },
    { snapshotGeneratedAt: "2026-12-03T10:40:30Z" },
  ])("rejects ownership when an identity field changes: %s", (patch) => {
    const changed: SourceIdentity = { ...identity, ...patch };
    expect(sameSource(identity, changed)).toBe(false);
    expect(identityKey(identity)).not.toBe(identityKey(changed));
    expect(ownsTour({ id: 9, identity }, 9, changed)).toBe(false);
  });

  it("distinguishes unknown optional provenance from provided provenance", () => {
    const unknown: SourceIdentity = {
      dataMode: "api",
      modelVersion: meta.selected_model.version,
    };
    expect(sameSource(unknown, { ...unknown })).toBe(true);
    expect(
      sameSource(unknown, { ...unknown, sourceRevision: meta.source_revision ?? "explicit-test-revision" }),
    ).toBe(false);
    expect(
      sameSource(unknown, {
        ...unknown,
        snapshotGeneratedAt: meta.generated_at,
      }),
    ).toBe(false);
  });
});

describe("walkthrough cells come from the active loaded grid", () => {
  it("keeps real positive, zero and tiny-positive selections using stored grid centres", () => {
    for (const data of [positive, zero, tiny]) {
      const position = grid.cells.findIndex((cell) => cell.id === data.cell_id);
      const cell = chooseTourCell(grid, meta, data);
      expect(cell).toBe(grid.cells[position]);
      expect(cell?.latitude).toBe(data.latitude);
      expect(cell?.longitude).toBe(data.longitude);
      expect(grid.values[position]).toBe(data.score);
    }
    expect(zero.score).toBe(0);
    expect(tiny.components.deposition).toBeGreaterThan(0);
    expect(tiny.components.deposition).toBeLessThan(0.001);
  });

  it("uses the first loaded cell deterministically when no compatible selection is available", () => {
    const wrongVersion = { ...positive, model_version: "synthetic-old-model" };
    const unsupported = { ...positive, cell_id: "r-99999_c99999" };
    for (const data of [null, wrongVersion, unsupported])
      expect(chooseTourCell(grid, meta, data)).toBe(grid.cells[0]);
    expect(grid.cells[0].id).not.toBe("r-332_c101");
    expect(grid.cells).toHaveLength(30380);
  });

  it("never restores a selected ID outside the current membership, and returns no fabricated cell for an empty grid", () => {
    const only = grid.cells.find((cell) => cell.id === tiny.cell_id)!;
    const restricted = { ...grid, cells: [only] };
    expect(chooseTourCell(restricted, meta, positive)).toBe(only);
    expect(chooseTourCell({ ...grid, cells: [] }, meta, positive)).toBeNull();
  });

  it("does not offer an example from a grid whose model differs from active metadata", () => {
    const stale = { ...grid, modelVersion: "synthetic-stale-grid" };
    expect(chooseTourCell(stale, meta, positive)).toBeNull();
    expect(chooseTourCell(stale, meta, null)).toBeNull();
  });

  it("uses membership and identity rather than fabricated selected coordinates or score ranking", () => {
    const fixture = { ...positive, latitude: 0, longitude: 0, score: 100 };
    const cell = chooseTourCell(grid, meta, fixture);
    expect(cell).toBe(
      grid.cells.find((value) => value.id === positive.cell_id),
    );
    expect(cell?.latitude).toBe(positive.latitude);
    expect(cell?.longitude).toBe(positive.longitude);
  });
});

describe("walkthrough value, domain and missing-state semantics", () => {
  it("reads each real positive layer at its own fixed domain without recomputing the stored score", () => {
    const before = JSON.stringify(positive);
    for (const layer of LAYERS) {
      const value =
        layer === "score" ? positive.score : positive.components[layer]!;
      const maximum = layer === "score" ? 100 : 1;
      expect(tourValue(positive, layer)).toEqual({
        value,
        maximum,
        state: "positive",
        position: value / maximum,
      });
    }
    expect(JSON.stringify(positive)).toBe(before);
  });

  it("preserves the real zero result and its zero component outside the positive ramp", () => {
    expect(tourValue(zero, "score")).toEqual({
      value: 0,
      maximum: 100,
      state: "zero",
      position: null,
    });
    expect(tourValue(zero, "deposition")).toEqual({
      value: 0,
      maximum: 1,
      state: "zero",
      position: null,
    });
    expect(tourValue(zero, "source").state).toBe("positive");
  });

  it("retains the genuine very small positive response rather than converting it to zero or missing", () => {
    const result = tourValue(tiny, "deposition");
    expect(result.value).toBe(tiny.components.deposition);
    expect(result.state).toBe("positive");
    expect(result.position).toBe(tiny.components.deposition);
    expect(result.position).toBeGreaterThan(0);
    expect(tourValue(tiny, "score").value).toBe(tiny.score);
  });

  it.each([null, Number.NaN, Infinity, -Infinity])(
    "gives missing/nonfinite component evidence precedence over an overall zero: %s",
    (missing) => {
      // Isolated missing-data fixtures; no production cell or JSON is changed.
      const fixture = structuredClone(zero);
      fixture.components.source = missing;
      expect(tourValue(fixture, "score")).toEqual({
        value: null,
        maximum: 100,
        state: "missing",
        position: null,
      });
      expect(tourValue(fixture, "source")).toEqual({
        value: null,
        maximum: 1,
        state: "missing",
        position: null,
      });
      expect(tourValue(fixture, "deposition").state).toBe("zero");
      expect(fixture.score).toBe(0);
    },
  );

  it("does not invent a finite overall score when the stored score is unavailable", () => {
    const fixture = { ...positive, score: NaN };
    expect(tourValue(fixture, "score").state).toBe("missing");
    expect(tourValue(fixture, "score").value).toBeNull();
    expect(tourValue(fixture, "score").position).toBeNull();
    expect(tourValue(fixture, "source").value).toBe(positive.components.source);
  });

  it("places exact upper-domain fixtures at the endpoint without treating zero as a ramp value", () => {
    const fixture = structuredClone(positive);
    fixture.score = 100;
    for (const component of COMPONENTS) fixture.components[component] = 1;
    for (const layer of LAYERS) {
      expect(tourValue(fixture, layer).position).toBe(1);
      expect(tourValue(fixture, layer).state).toBe("positive");
    }
    fixture.score = 0;
    for (const component of COMPONENTS) fixture.components[component] = 0;
    for (const layer of LAYERS)
      expect(tourValue(fixture, layer).position).toBeNull();
    expect(positive.score).not.toBe(100);
  });
});
