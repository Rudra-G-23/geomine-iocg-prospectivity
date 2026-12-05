import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SnapshotAdapter } from "../data/snapshot";
import type {
  CellRecord,
  DataAdapter,
  DataMode,
  Explanation,
  Metadata,
  Target,
} from "../data/types";
import { sourceIdentity } from "../interactions/dataIdentity";
import { presentReply } from "./presentation";
import { resolveScenario } from "./resolve";
import { SCENARIOS, matchScenario } from "./scenarios";
import { resolveSelectedCell, type SelectedCellRequest } from "./selectedCell";
import type { DemoRequest } from "./types";

const publicRoot = resolve(process.cwd(), "public");
const snapshot = new SnapshotAdapter();
let meta: Metadata;
let targets: Target[];
let positive: Explanation;
let zero: Explanation;

beforeAll(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL, init?: RequestInit) => {
      if (init?.signal?.aborted)
        throw new DOMException("Cancelled", "AbortError");
      const path = String(url).replace(/^\.\//, "").replace(/^\//, "");
      try {
        return new Response(readFileSync(resolve(publicRoot, path), "utf8"), {
          status: 200,
        });
      } catch {
        return new Response("Missing local test fixture", { status: 404 });
      }
    }),
  );
  meta = await snapshot.getMeta();
  targets = await snapshot.getTargets();
  positive = await snapshot.explain(targets[0].latitude, targets[0].longitude);
  zero = await snapshot.explain(-20.7, 140.5);
});
afterAll(() => vi.unstubAllGlobals());

function cellRecord(data: Explanation): CellRecord {
  return {
    cell_id: data.cell_id,
    latitude: data.latitude,
    longitude: data.longitude,
    score: data.score,
    percentile: data.percentile,
    percentile_interpretation: data.percentile_is_informative
      ? "informative"
      : "zero-score tie",
    components: structuredClone(data.components),
    model_version: data.model_version,
  };
}

/** Explicit local adapter fixture for edge cases; never written to snapshot data. */
function prepared(
  data: Explanation,
  mode: DataMode = "snapshot",
  metadata = structuredClone(meta),
) {
  const cell = cellRecord(data);
  const lookup = vi.fn(
    async (_lat: number, _lon: number, _signal?: AbortSignal) => cell,
  );
  const explain = vi.fn(
    async (_lat: number, _lon: number, _signal?: AbortSignal) => data,
  );
  const unexpectedRead = async (): Promise<never> => {
    throw new Error("Unexpected adapter read in selected-cell action");
  };
  const adapter: DataAdapter = {
    mode,
    lookup,
    explain,
    getMeta: unexpectedRead,
    getGrid: unexpectedRead,
    getDeposits: unexpectedRead,
    getPositiveCells: unexpectedRead,
    getTargets: unexpectedRead,
  };
  const input: SelectedCellRequest = {
    requestId: "selected-test-1",
    cellId: data.cell_id,
    latitude: data.latitude,
    longitude: data.longitude,
    identity: sourceIdentity(metadata, mode),
  };
  const request: DemoRequest = {
    adapter,
    meta: metadata,
    selection: zero,
    targets,
  };
  return { input, request, cell, data, lookup, explain };
}

function pending<T>() {
  let finish!: (value: T) => void;
  const promise = new Promise<T>((resolveValue) => {
    finish = resolveValue;
  });
  return { promise, finish };
}

describe("explicit selected-cell action with canonical local evidence", () => {
  it("answers for the explicitly requested positive cell without substituting the current selection", async () => {
    const setup = prepared(structuredClone(positive));
    const signal = new AbortController().signal;
    const reply = await resolveSelectedCell(setup.input, setup.request, signal);
    expect(reply.scenarioId).toBe("selected-cell");
    expect(reply.mode).toBe("scripted-demo");
    expect(reply.context.answeredCellId).toBe(positive.cell_id);
    expect(reply.context.selectedCellId).toBe(positive.cell_id);
    expect(reply.context.answeredCellId).not.toBe(
      setup.request.selection!.cell_id,
    );
    expect(setup.lookup).toHaveBeenCalledExactlyOnceWith(
      positive.latitude,
      positive.longitude,
      signal,
    );
    expect(setup.explain).toHaveBeenCalledExactlyOnceWith(
      positive.latitude,
      positive.longitude,
      signal,
    );
    expect(reply.visual).toEqual({ kind: "components", explanation: positive });
    expect(reply.capability).toBe("available");
    expect(reply.actions).toEqual([
      {
        kind: "select-cell",
        label: "Show on map",
        latitude: positive.latitude,
        longitude: positive.longitude,
        cellId: positive.cell_id,
        place: positive.cell_id,
      },
    ]);
    expect(reply.canonicalEvidence).toEqual([
      ...positive.drivers,
      ...positive.favorable_evidence,
      ...positive.limiting_evidence,
      ...(positive.zero_score_explanation
        ? [positive.zero_score_explanation]
        : []),
      positive.limitations,
    ]);
    const evidenceDocument = JSON.parse(
      readFileSync(resolve(publicRoot, reply.evidence[0].sourcePath), "utf8"),
    );
    expect(evidenceDocument[positive.cell_id]).toEqual(positive);
    const presentation = presentReply(reply);
    expect(presentation.result).toMatchObject({
      value: positive.score.toFixed(1),
      scale: "/ 100 · E2",
    });
    expect(presentation.evidenceRows).toHaveLength(4);
    expect(presentation.limits.join(" ")).toContain(
      "not a discovery probability",
    );
  });

  it("presents the actual zero tie honestly and retains its canonical percentile in frozen evidence", async () => {
    const setup = prepared(structuredClone(zero));
    const reply = await resolveSelectedCell(setup.input, setup.request);
    const view = presentReply(reply);
    expect(reply.capability).toBe("available");
    expect(view.result).toMatchObject({
      value: "0.0",
      state: "Zero-score tie",
    });
    expect(view.interpretation.join(" ")).toContain("zero response");
    expect(view.materialCue).toContain("does not establish mineral absence");
    expect(view.materialCue).toContain(
      "does not indicate moderate prospectivity",
    );
    if (reply.visual.kind !== "components")
      throw new Error("Unexpected visual");
    expect(reply.visual.explanation.percentile).toBe(zero.percentile);
    expect(reply.visual.explanation.percentile_is_informative).toBe(false);
  });

  it("does not add the selected-cell action to the ten original free-text examples", async () => {
    const before = structuredClone(SCENARIOS);
    const setup = prepared(structuredClone(positive));
    await resolveSelectedCell(setup.input, setup.request);
    expect(SCENARIOS.map((scenario) => scenario.id)).toEqual([
      "cloncurry",
      "targets",
      "validation",
      "regions",
      "tennant",
      "drilling",
      "copper",
      "reliability",
      "ga-comparison",
      "probability",
    ]);
    expect(SCENARIOS).toEqual(before);
    expect(matchScenario("Explain this cell")).toBeNull();
    expect(matchScenario(`Explain ${positive.cell_id}`)).toBeNull();
    for (const scenario of SCENARIOS) {
      expect(matchScenario(scenario.question)).toBe(scenario.id);
      for (const alias of scenario.aliases)
        expect(matchScenario(alias)).toBe(scenario.id);
    }
  });
});

describe("synthetic formatting edge cases, separate from canonical snapshot fixtures", () => {
  it("keeps a tiny positive score and component distinct from measured zero", async () => {
    const data = structuredClone(positive);
    data.score = 0.00002;
    data.components = {
      source: 0.8,
      energy: 0.7,
      pathway: 0.000004,
      deposition: 0.9,
    };
    const setup = prepared(data);
    const reply = await resolveSelectedCell(setup.input, setup.request);
    const view = presentReply(reply);
    expect(reply.paragraphs[0]).toContain("<0.1 / 100");
    expect(view.result?.value).toBe("<0.1");
    expect(view.result?.state).not.toBe("Zero-score tie");
    expect(
      view.evidenceRows.find((row) => row.label.startsWith("Pathway"))?.value,
    ).toBe("<0.001");
    expect(view.interpretation.join(" ")).toContain(
      "Pathway is the lowest component at <0.001",
    );
    expect(view.interpretation.join(" ")).not.toContain("zero");
  });

  it("names all tied weakest components instead of inventing one dominant cause", async () => {
    const data = structuredClone(positive);
    data.components = {
      source: 0.2,
      energy: 0.2,
      pathway: 0.8,
      deposition: 0.9,
    };
    const setup = prepared(data);
    const view = presentReply(
      await resolveSelectedCell(setup.input, setup.request),
    );
    expect(view.interpretation.join(" ")).toContain(
      "Source and Energy share the lowest response at 0.200",
    );
    expect(view.limits.join(" ")).toContain(
      "not an additive or causal contribution",
    );
  });

  it("gives missing evidence precedence over a stored zero and does not describe it as a measured zero tie", async () => {
    const data = structuredClone(zero);
    data.components.energy = null;
    const setup = prepared(data);
    const reply = await resolveSelectedCell(setup.input, setup.request);
    const view = presentReply(reply);
    expect(reply.capability).toBe("unavailable");
    expect(reply.paragraphs[0]).toContain("unavailable");
    expect(view.result).toMatchObject({
      value: "Unavailable",
      state: "Required evidence is missing",
    });
    expect(view.interpretation.join(" ")).toContain("Energy is unavailable");
    expect(
      view.evidenceRows.find((row) => row.label.startsWith("Energy"))?.value,
    ).toBe("Missing");
    expect(view.materialCue).not.toMatch(
      /zero proxy|tied percentile|zero-score tie/i,
    );
  });
});

describe("identity and paired-read guards", () => {
  it.each([
    "dataMode",
    "modelVersion",
    "sourceRevision",
    "snapshotGeneratedAt",
  ] as const)("rejects a changed %s before issuing reads", async (field) => {
    const setup = prepared(structuredClone(positive));
    if (field === "dataMode") setup.input.identity.dataMode = "api";
    else setup.input.identity[field] = "different-source-fixture";
    await expect(
      resolveSelectedCell(setup.input, setup.request),
    ).rejects.toThrow(/different data source or version/);
    expect(setup.lookup).not.toHaveBeenCalled();
    expect(setup.explain).not.toHaveBeenCalled();
  });

  it.each([
    "lookup-id",
    "explanation-id",
    "lookup-model",
    "explanation-model",
    "score",
  ])("rejects paired-read disagreement: %s", async (kind) => {
    const setup = prepared(structuredClone(positive));
    if (kind === "lookup-id") setup.cell.cell_id = "different-cell-fixture";
    if (kind === "explanation-id")
      setup.data.cell_id = "different-cell-fixture";
    if (kind === "lookup-model")
      setup.cell.model_version = "different-model-fixture";
    if (kind === "explanation-model")
      setup.data.model_version = "different-model-fixture";
    if (kind === "score") setup.cell.score += 0.5;
    await expect(
      resolveSelectedCell(setup.input, setup.request),
    ).rejects.toThrow(/disagree/);
  });

  it("does not use floating tolerance to accept zero versus a tiny positive", async () => {
    const data = structuredClone(positive);
    data.score = 1e-10;
    const setup = prepared(data);
    setup.cell.score = 0;
    await expect(
      resolveSelectedCell(setup.input, setup.request),
    ).rejects.toThrow(/disagree/);
  });

  it("uses explicitly supplied API objects and identity without importing snapshot evidence", async () => {
    const apiData = structuredClone(positive);
    apiData.cell_id = "api-selected-cell-fixture";
    apiData.model_version = "api-model-fixture";
    apiData.score = 31.25;
    apiData.drivers = ["Explicit API fixture evidence"];
    const apiMeta = structuredClone(meta);
    apiMeta.selected_model.version = apiData.model_version;
    apiMeta.source_revision = "api-source-fixture";
    delete apiMeta.generated_at;
    apiMeta.capabilities.targetMode = "dynamic";
    const setup = prepared(apiData, "api", apiMeta);
    const reply = await resolveSelectedCell(setup.input, setup.request);
    expect(reply.context).toMatchObject({
      dataMode: "api",
      modelVersion: "api-model-fixture",
      sourceRevision: "api-source-fixture",
      answeredCellId: apiData.cell_id,
    });
    expect(reply.metadata).toEqual(apiMeta);
    expect(reply.metadata).not.toBe(meta);
    expect(reply.visual).toEqual({ kind: "components", explanation: apiData });
    expect(reply.evidence[0].sourcePath).toBe(
      `/explain?lat=${apiData.latitude}&lon=${apiData.longitude}`,
    );
    expect(reply.canonicalEvidence[0]).toBe("Explicit API fixture evidence");
    expect(presentReply(reply).result?.value).toBe("31.3");
  });
});

describe("cancellation, late completions and frozen answer context", () => {
  it("does not issue reads for a request that was already cancelled", async () => {
    const setup = prepared(structuredClone(positive));
    const controller = new AbortController();
    controller.abort();
    await expect(
      resolveSelectedCell(setup.input, setup.request, controller.signal),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(setup.lookup).not.toHaveBeenCalled();
    expect(setup.explain).not.toHaveBeenCalled();
  });

  it("rejects late adapter completion after cancellation, even when the adapter ignores abort", async () => {
    const old = prepared(structuredClone(positive));
    const oldLookup = pending<CellRecord>();
    const oldExplanation = pending<Explanation>();
    old.lookup.mockImplementation(() => oldLookup.promise);
    old.explain.mockImplementation(() => oldExplanation.promise);
    const controller = new AbortController();
    const oldAnswer = resolveSelectedCell(
      old.input,
      old.request,
      controller.signal,
    );
    const oldRejected = expect(oldAnswer).rejects.toMatchObject({
      name: "AbortError",
    });
    controller.abort();
    const current = prepared(structuredClone(zero));
    current.input.requestId = "selected-test-2";
    const currentAnswer = await resolveSelectedCell(
      current.input,
      current.request,
    );
    oldLookup.finish(old.cell);
    oldExplanation.finish(old.data);
    await oldRejected;
    expect(currentAnswer.context.answeredCellId).toBe(zero.cell_id);
    expect(currentAnswer.visual).toEqual({
      kind: "components",
      explanation: zero,
    });
  });

  it("captures request and metadata before awaiting, then deeply freezes the returned evidence", async () => {
    const setup = prepared(structuredClone(positive));
    const waiting = pending<Explanation>();
    setup.explain.mockImplementation(() => waiting.promise);
    const answer = resolveSelectedCell(setup.input, setup.request);
    setup.input.cellId = zero.cell_id;
    setup.input.identity.modelVersion = "later-ui-model-fixture";
    setup.request.meta.selected_model.version = "later-ui-model-fixture";
    setup.request.selection = zero;
    waiting.finish(setup.data);
    const reply = await answer;
    expect(reply.context.answeredCellId).toBe(positive.cell_id);
    expect(reply.context.modelVersion).toBe(positive.model_version);
    expect(reply.metadata.selected_model.version).toBe(positive.model_version);
    if (reply.visual.kind !== "components")
      throw new Error("Unexpected visual");
    expect(Object.isFrozen(reply)).toBe(true);
    expect(Object.isFrozen(reply.visual.explanation.components)).toBe(true);
    expect(Object.isFrozen(reply.visual.explanation.drivers)).toBe(true);
    expect(Object.isFrozen(reply.metadata.selected_model)).toBe(true);
    expect(Object.isFrozen(reply.actions)).toBe(true);
    setup.data.score = 99;
    setup.data.drivers.push("Later adapter mutation");
    expect(reply.visual.explanation.score).toBe(positive.score);
    expect(reply.visual.explanation.drivers).toEqual(positive.drivers);
  });
});

describe("structured presentation of the unchanged ten scenarios", () => {
  it("preserves bounded capabilities without inventing missing data or deriving a probability", async () => {
    const request: DemoRequest = {
      adapter: snapshot,
      meta,
      selection: positive,
      targets,
    };
    for (const scenario of SCENARIOS) {
      const reply = await resolveScenario(scenario.id, request);
      const view = presentReply(reply);
      expect(view.interpretation.length).toBeGreaterThan(0);
      if (
        ["drilling", "copper", "probability", "regions"].includes(scenario.id)
      ) {
        expect(reply.capability).toBe("unavailable");
        expect(view.result).toBeUndefined();
      }
      if (scenario.id === "targets") {
        expect(view.materialCue).toContain("Saved result");
        expect(view.evidenceRows).toContainEqual({
          label: "Saved entries shown",
          value: "5",
        });
      }
      if (scenario.id === "reliability") {
        expect(view.evidenceRows).toContainEqual({
          label: "Thin coverage",
          value: "Not assessed",
        });
        expect(view.limits.join(" ")).toContain("No confidence percentage");
      }
      if (scenario.id === "ga-comparison") {
        expect(view.materialCue).toContain("Different units");
        expect(view.limits.join(" ")).toContain("No numerical difference");
      }
      if (scenario.id === "validation")
        expect(view.limits.join(" ")).toContain("AUC is not accuracy");
    }
  });
});
