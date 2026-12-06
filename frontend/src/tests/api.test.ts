import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiAdapter } from "../data/api";
import { createAdapter } from "../data";
import { fetchJson } from "../data/http";
import { metadataSourceRevision, sourceIdentity } from "../interactions/dataIdentity";
import type { Metadata } from "../data/types";

// Explicit synthetic contract fixture: no real-data or snapshot dependency.
const metadata = {
  selected_model: { version: "phase-b3-v1" },
  cell_count: 30380,
};
let requested: string[] = [];
beforeEach(() => { requested = []; });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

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


describe("default runtime and release identity", () => {
  it("defaults to the live API so a clean clone does not require a bundled snapshot", () => {
    expect(createAdapter().mode).toBe("api");
    expect(createAdapter("snapshot").mode).toBe("snapshot");
  });

  it("accepts an explicitly agreed new version and rejects a mixed release grid", async () => {
    let gridVersion = "test-release-v2";
    vi.stubGlobal("fetch", vi.fn(async (input) => {
      const url = String(input);
      if (url.endsWith("/health")) return Response.json({
        status: "ok", dataset_status: "validated", cells: 1,
        selected_model_version: "test-release-v2",
      });
      if (url.endsWith("/meta")) return Response.json({
        ...metadata, cell_count: 1, selected_model: { version: "test-release-v2" },
      });
      return Response.json({
        layer: "score", crs: "EPSG:3577", model_version: gridVersion,
        grid_origin_m: [0, 0], grid_resolution_m: 5000, count: 1,
        cells: [[-451, 175, 0]],
      });
    }));
    expect((await new ApiAdapter().getGrid("score")).modelVersion).toBe("test-release-v2");
    gridVersion = "stale-release-v1";
    await expect(new ApiAdapter().getGrid("score")).rejects.toMatchObject({ kind: "malformed" });
  });
});


describe("runtime bundle provenance", () => {
  it("rejects inconsistent health and metadata bundles even when model versions match", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input) => {
      if (String(input).endsWith("/health")) return Response.json({
        status: "ok", dataset_status: "validated", cells: 30380,
        selected_model_version: "phase-b3-v1", bundle_sha256: "new-bundle",
      });
      return Response.json({ ...metadata, build: {
        run_id: "old-run", bundle_sha256: "old-bundle", artifact_source: "versioned_bundle",
      } });
    }));
    await expect(new ApiAdapter().getMeta()).rejects.toMatchObject({ kind: "malformed" });
  });

  it("uses runtime bundle provenance when metadata has no snapshot export revision", () => {
    const runtimeMeta = { ...metadata, build: {
      run_id: "run-2", bundle_sha256: "bundle-sha-2", artifact_source: "versioned_bundle",
    } } as Metadata;
    expect(sourceIdentity(runtimeMeta, "api").sourceRevision).toBe("bundle-sha-2");
    expect(sourceIdentity({ ...runtimeMeta, source_revision: "explicit-revision" }, "api").sourceRevision).toBe("explicit-revision");
  });
});


describe("measured coverage metadata", () => {
  it.each(["measured", "unknown", undefined])("advertises only verified measured coverage: %s", async (coverage_status) => {
    vi.stubGlobal("fetch", vi.fn(async (input) => {
      if (String(input).endsWith("/health")) return Response.json({
        status: "ok", dataset_status: "validated", cells: 30380,
        selected_model_version: "phase-b3-v1",
      });
      return Response.json({ ...metadata, coverage_status });
    }));
    const meta = await new ApiAdapter().getMeta();
    expect(meta.capabilities.hasMeasuredThinCoverage).toBe(coverage_status === "measured");
  });
});


describe("missing provenance compatibility", () => {
  it("treats null provenance from older ZIP exports as unknown, not a malformed copied token", () => {
    const older = { ...metadata, source_revision: null } as unknown as Metadata;
    expect(metadataSourceRevision(older)).toBeUndefined();
    expect(sourceIdentity(older, "snapshot").sourceRevision).toBeUndefined();
  });
});
