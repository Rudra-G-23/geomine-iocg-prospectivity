import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SnapshotAdapter } from "../data/snapshot";
import {
  coordinateId,
  gridIndex,
  makeGeometry,
  toLonLat,
} from "../data/projection";
import { LAYERS } from "../data/types";

const publicRoot = resolve(process.cwd(), "public");
const readJSON = (path: string) =>
  JSON.parse(readFileSync(resolve(publicRoot, path), "utf8"));
const fixtures = readJSON("snapshot/geometry-fixtures.json");
const metadata = readJSON("snapshot/metadata.json");
let requested: string[] = [];
function mockFiles() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      if (init?.signal?.aborted)
        throw new DOMException("cancelled", "AbortError");
      const path = String(input).replace(/^\.\//, "").replace(/^\//, "");
      requested.push(path);
      try {
        return new Response(readFileSync(resolve(publicRoot, path), "utf8"), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      } catch {
        return new Response(
          JSON.stringify({ detail: "Missing fixture file" }),
          { status: 404 },
        );
      }
    }),
  );
}
beforeEach(() => {
  requested = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("PyProj reference geometry and lookup parity", () => {
  it("matches the independently exported centers and shared projected square corners", () => {
    for (const cell of fixtures.cells) {
      const result = toLonLat(
        cell.centroid_projected[0],
        cell.centroid_projected[1],
      );
      expect(result[0]).toBeCloseTo(cell.centroid_wgs84[0], 8);
      expect(result[1]).toBeCloseTo(cell.centroid_wgs84[1], 8);
      const { geometry } = makeGeometry([
        {
          id: cell.cell_id,
          row: cell.grid_row,
          col: cell.grid_col,
          longitude: result[0],
          latitude: result[1],
        },
      ]);
      geometry.features[0].geometry.coordinates[0].forEach((vertex, index) => {
        expect(vertex[0]).toBeCloseTo(cell.corners_wgs84[index][0], 8);
        expect(vertex[1]).toBeCloseTo(cell.corners_wgs84[index][1], 8);
      });
      expect(coordinateId(result[1], result[0])).toBe(cell.cell_id);
    }
  });
  it("uses floor for negative rows and preserves the explicit projected-boundary convention", () => {
    for (const edge of fixtures.negative_row_edge_cases) {
      expect(gridIndex(edge.x_m, edge.y_m)).toEqual([
        edge.grid_row,
        edge.grid_col,
      ]);
      // Exact inverse-projected lines can move across a boundary by floating-point roundoff.
      if (!edge.exact_projected_boundary)
        expect(coordinateId(edge.latitude, edge.longitude)).toBe(
          `r${edge.grid_row}_c${edge.grid_col}`,
        );
    }
  });
  it("shares the same corner objects for neighbouring cells and produces closed positive rings", () => {
    const cells = [
      {
        id: "r-451_c175",
        row: -451,
        col: 175,
        longitude: 140.48,
        latitude: -20.71,
      },
      {
        id: "r-451_c176",
        row: -451,
        col: 176,
        longitude: 140.53,
        latitude: -20.71,
      },
    ];
    const result = makeGeometry(cells);
    const a = result.geometry.features[0].geometry.coordinates[0],
      b = result.geometry.features[1].geometry.coordinates[0];
    expect(a[1]).toBe(b[0]);
    expect(a[2]).toBe(b[3]);
    expect(a[0]).toBe(a[4]);
    let area = 0;
    for (let i = 0; i < 4; i++)
      area += a[i][0] * a[i + 1][1] - a[i + 1][0] * a[i][1];
    expect(area).toBeGreaterThan(0);
  });
});

describe("real frozen snapshot adapter", () => {
  beforeEach(mockFiles);
  it("loads every real cell, preserves stored scalars across all five layers and shares one geometry", async () => {
    const adapter = new SnapshotAdapter();
    const [meta, grid] = await Promise.all([
      adapter.getMeta(),
      adapter.getGrid("score"),
      adapter.getPositiveCells(),
    ]);
    expect(grid.cells).toHaveLength(meta.cell_count);
    expect(grid.geometry.features).toHaveLength(meta.cell_count);
    expect(new Set(grid.cells.map((cell) => cell.id)).size).toBe(
      meta.cell_count,
    );
    expect(grid.values.filter((value) => value === 0)).toHaveLength(
      meta.counts!.zero_score_cells,
    );
    for (const layer of LAYERS) {
      const next = await adapter.getGrid(layer);
      expect(next.geometry).toBe(grid.geometry);
      expect(next.cells).toBe(grid.cells);
      expect(next.values).toHaveLength(grid.cells.length);
      expect(
        next.values.every(
          (value) =>
            value === null ||
            (value >= 0 && value <= (layer === "score" ? 100 : 1)),
        ),
      ).toBe(true);
    }
    expect(
      requested.filter((url) => url === "snapshot/metadata.json"),
    ).toHaveLength(1);
    expect(
      requested.filter((url) => url === "snapshot/grid.json"),
    ).toHaveLength(1);
    expect(requested.some((url) => url.includes("/explanations/"))).toBe(false);
  });
  it("looks up both acceptance coordinates and loads faithful explanations only on demand", async () => {
    const adapter = new SnapshotAdapter();
    for (const query of fixtures.queries.filter(
      (item: { cell_id: string | null }) => item.cell_id,
    )) {
      const cell = await adapter.lookup(query.latitude, query.longitude);
      const explanation = await adapter.explain(
        query.latitude,
        query.longitude,
      );
      expect(cell.cell_id).toBe(query.cell_id);
      expect(explanation.cell_id).toBe(cell.cell_id);
      expect(explanation.score).toBe(cell.score);
      expect(explanation.components.deposition).toBe(0);
      expect(explanation.zero_score_explanation).toContain(
        "not proof of mineral absence",
      );
      expect(explanation.percentile_is_informative).toBe(false);
      expect(explanation.thin_coverage).toBeNull();
    }
    expect(
      requested.filter((url) => url.includes("/explanations/")),
    ).toHaveLength(2);
    await expect(adapter.lookup(0, 0)).rejects.toMatchObject({
      kind: "outside",
      status: 404,
    });
    await expect(adapter.lookup(NaN, 140)).rejects.toMatchObject({
      kind: "invalid",
      status: 422,
    });
  });
  it("keeps actual deposit records distinct from serving-positive centroids and saved targets", async () => {
    const adapter = new SnapshotAdapter();
    const deposits = await adapter.getDeposits(),
      positives = await adapter.getPositiveCells(),
      targets = await adapter.getTargets();
    expect(deposits.features).toHaveLength(metadata.counts.known_iocg_records);
    expect(positives.features).toHaveLength(metadata.counts.positive_cells);
    expect(targets).toHaveLength(metadata.counts.saved_targets);
    expect(targets.map((target) => target.rank)).toEqual(
      Array.from({ length: targets.length }, (_, index) => index + 1),
    );
    for (const target of targets) {
      const cell = await adapter.lookup(target.latitude, target.longitude);
      expect(target.cell_id).toBe(cell.cell_id);
      expect(target.score).toBe(cell.score);
      expect(target.score).toBeGreaterThan(0);
      expect(target.nearest_known_deposit_km).toBeGreaterThanOrEqual(10);
    }
    await expect(
      adapter.getTargets({ min_km_from_known: 5 }),
    ).rejects.toMatchObject({ kind: "unavailable" });
    expect(await adapter.getTargets({ bbox: [0, 0, 1, 1] })).toEqual([]);
  });
});
