import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SnapshotAdapter } from "../data/snapshot";
import { ApiAdapter } from "../data/api";
import { fetchJson } from "../data/http";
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

describe("HTTP and API contract behavior (mocked transport, not live service)", () => {
  it.each([
    [404, "outside"],
    [422, "invalid"],
    [500, "service"],
  ] as const)(
    "preserves HTTP %i as %s without switching modes",
    async (status, kind) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(
          async () =>
            new Response(JSON.stringify({ detail: "Specific server reason" }), {
              status,
            }),
        ),
      );
      await expect(new ApiAdapter().lookup(-20.7, 140.5)).rejects.toMatchObject(
        { kind, status, message: "Specific server reason" },
      );
      expect(
        vi
          .mocked(fetch)
          .mock.calls.every((call) => String(call[0]).startsWith("/api/")),
      ).toBe(true);
    },
  );
  it("distinguishes malformed JSON and unavailable service", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () => new Response("<html>wrong server</html>", { status: 200 }),
      ),
    );
    await expect(fetchJson("/api/meta")).rejects.toMatchObject({
      kind: "malformed",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    await expect(fetchJson("/api/meta")).rejects.toMatchObject({
      kind: "offline",
    });
  });
  it("cancels outdated requests and reports timeout separately", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("cancelled", "AbortError")),
              { once: true },
            );
          }),
      ),
    );
    const abort = new AbortController();
    const old = fetchJson("/api/explain", abort.signal);
    const assertion = expect(old).rejects.toMatchObject({ name: "AbortError" });
    abort.abort();
    await assertion;
    const timeout = fetchJson("/api/explain", undefined, 5);
    const timeoutAssertion = expect(timeout).rejects.toMatchObject({
      kind: "timeout",
    });
    await vi.advanceTimersByTimeAsync(10);
    await timeoutAssertion;
  });
  it("uses full compact routes, checks grid alignment, and sends supported target parameters", async () => {
    const smallMeta = { ...metadata, cell_count: 2 };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) => {
        const url = String(input);
        requested.push(url);
        if (url.endsWith("/health"))
          return Response.json({
            status: "ok",
            dataset_status: "validated",
            cells: 2,
            selected_model_version: "phase-b3-v1",
          });
        if (url.endsWith("/meta")) return Response.json(smallMeta);
        if (url.includes("/targets?")) return Response.json([]);
        const layer = url.split("/")[3];
        return Response.json({
          layer,
          crs: "EPSG:3577",
          model_version: "phase-b3-v1",
          grid_origin_m: [0, 0],
          grid_resolution_m: 5000,
          count: 2,
          cells: [
            [-451, 175, 0],
            [-422, 45, layer === "score" ? 50 : 0.5],
          ],
        });
      }),
    );
    const adapter = new ApiAdapter();
    const score = await adapter.getGrid("score"),
      source = await adapter.getGrid("source");
    expect(score.geometry).toBe(source.geometry);
    expect((await adapter.getMeta()).capabilities.targetMode).toBe("dynamic");
    expect(requested).toContain("/api/layers/score/grid");
    expect(requested).toContain("/api/layers/source/grid");
    const targets = await adapter.getTargets({
      n: 3,
      min_km_from_known: 12,
      spacing_km: 25,
      bbox: [130, -23, 142, -13],
    });
    expect(targets).toEqual([]);
    const query = new URL(requested.at(-1)!, "http://localhost").searchParams;
    expect(query.get("n")).toBe("3");
    expect(query.get("bbox")).toBe("130,-23,142,-13");
    expect(() => adapter.getTargets({ n: 0 })).toThrow("1–500");
    expect(
      requested.some(
        (url) =>
          url.includes("/layers/ga") ||
          url.includes("/ask") ||
          url.includes("limit="),
      ),
    ).toBe(false);
  });
  it("rejects an incomplete API grid rather than drawing a silently truncated region", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) => {
        const url = String(input);
        if (url.endsWith("/health"))
          return Response.json({
            status: "ok",
            dataset_status: "validated",
            cells: 30380,
            selected_model_version: "phase-b3-v1",
          });
        if (url.endsWith("/meta")) return Response.json(metadata);
        return Response.json({
          layer: "score",
          crs: "EPSG:3577",
          model_version: "phase-b3-v1",
          grid_origin_m: [0, 0],
          grid_resolution_m: 5000,
          count: 1,
          cells: [[-451, 175, 0]],
        });
      }),
    );
    await expect(new ApiAdapter().getGrid("score")).rejects.toMatchObject({
      kind: "malformed",
    });
  });
});
