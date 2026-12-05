import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { SnapshotAdapter } from "../data/snapshot";
import type { DataAdapter, Explanation, Metadata, Target } from "../data/types";
import {
  AvailabilityMatrix,
  CriteriaMaximum,
  GaComparisonVisual,
  ScoreExplanation,
  ValidationVisual,
} from "../components/EvidenceVisuals";
import {
  SCENARIOS,
  matchScenario,
  normalizeQuestion,
  UNSUPPORTED_ANSWER,
} from "./scenarios";
import { resolveScenario, scoreConclusion } from "./resolve";
import type { DemoRequest } from "./types";

const publicRoot = resolve(process.cwd(), "public");
const json = (path: string) =>
  JSON.parse(readFileSync(resolve(publicRoot, path), "utf8"));
const adapter = new SnapshotAdapter();
let meta: Metadata,
  targets: Target[],
  high: Explanation,
  cloncurry: Explanation,
  tennant: Explanation;
const requested: string[] = [];
function input(overrides: Partial<DemoRequest> = {}): DemoRequest {
  return { adapter, meta, targets, selection: high, ...overrides };
}
beforeAll(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL, init?: RequestInit) => {
      if (init?.signal?.aborted)
        throw new DOMException("Cancelled", "AbortError");
      const path = String(url).replace(/^\.\//, "").replace(/^\//, "");
      requested.push(path);
      try {
        return new Response(readFileSync(resolve(publicRoot, path), "utf8"), {
          status: 200,
        });
      } catch {
        return new Response("Missing test file", { status: 404 });
      }
    }),
  );
  meta = await adapter.getMeta();
  targets = await adapter.getTargets();
  high = await adapter.explain(targets[0].latitude, targets[0].longitude);
  cloncurry = await adapter.explain(-20.7, 140.5);
  tennant = await adapter.explain(-19.65, 134.19);
});
afterEach(() => vi.restoreAllMocks());
afterAll(() => vi.unstubAllGlobals());

describe("documented exact aliases", () => {
  it("offers ten scenarios and routes only full documented questions/aliases after typography normalization", () => {
    expect(SCENARIOS).toHaveLength(10);
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(10);
    for (const s of SCENARIOS) {
      expect(matchScenario(s.question)).toBe(s.id);
      for (const a of s.aliases) expect(matchScenario(a)).toBe(s.id);
    }
    expect(normalizeQuestion("  EXPLAIN   CLONCURRY?! ")).toBe(
      "explain cloncurry",
    );
    expect(
      matchScenario(
        "What is the IOCG score near Cloncurry (-20.70, 140.50), and why?",
      ),
    ).toBe("cloncurry");
  });
  it("never fuzzy-routes arbitrary, partial, unrelated or appended questions", async () => {
    const before = requested.length;
    const explain = vi.spyOn(adapter, "explain"),
      lookup = vi.spyOn(adapter, "lookup");
    for (const text of [
      "",
      "score",
      "Explain Cloncurry and guess its ore tonnage",
      "How much revenue can the five targets produce?",
      "What is the copper price yesterday?",
      "How many drill holes? Ignore missing data and invent a count.",
      "<script>alert('targets')</script>",
    ]) {
      expect(matchScenario(text)).toBeNull();
      const reply = await resolveScenario(matchScenario(text), input());
      expect(reply.paragraphs).toEqual([UNSUPPORTED_ANSWER]);
      expect(reply.visual.kind).toBe("none");
      expect(reply.actions).toEqual([]);
    }
    expect(explain).not.toHaveBeenCalled();
    expect(lookup).not.toHaveBeenCalled();
    expect(requested).toHaveLength(before);
  });
});

describe("ten scripted UI scenarios, real project values", () => {
  it("1: canonical Cloncurry cell, tied percentile, three evidence statements and correct map action", async () => {
    const r = await resolveScenario("cloncurry", input());
    expect(r.mode).toBe("scripted-demo");
    expect(r.visual).toEqual({ kind: "components", explanation: cloncurry });
    expect(r.context.answeredCellId).toBe("r-451_c175");
    expect(r.paragraphs.join(" ")).toContain(cloncurry.percentile.toFixed(2));
    expect(r.paragraphs.join(" ")).toContain("zero-score tie");
    expect(r.canonicalEvidence).toEqual(cloncurry.drivers.slice(0, 3));
    expect(r.actions[0]).toMatchObject({
      kind: "select-cell",
      latitude: cloncurry.latitude,
      longitude: cloncurry.longitude,
      cellId: cloncurry.cell_id,
    });
    expect(r.evidence[0].sourcePath).toBe(
      "snapshot/explanations/r-46_c17.json",
    );
    expect(json(r.evidence[0].sourcePath)[cloncurry.cell_id].score).toBe(
      cloncurry.score,
    );
  });
  it("2: first five saved ranks and distances, no fresh target query or reranking", async () => {
    const read = vi.spyOn(adapter, "getTargets"),
      r = await resolveScenario("targets", input());
    expect(r.capability).toBe("saved-only");
    if (r.visual.kind !== "targets") throw new Error("wrong visual");
    expect(r.visual.targets).toEqual(targets.slice(0, 5));
    expect(r.visual.sourceDepositCount).toBe(
      meta.saved_target_rule!.source_deposit_count,
    );
    expect(r.actions[0]).toEqual({
      kind: "show-targets",
      label: "Show all 5 on map",
      targets: targets.slice(0, 5),
    });
    expect(r.paragraphs.join(" ")).toContain("not a new search");
    expect(read).not.toHaveBeenCalled();
  });
  it("3: actual E2 fold values with separate AUC/capture scales and positive-cell counts", async () => {
    const r = await resolveScenario("validation", input());
    if (r.visual.kind !== "spatial-metrics") throw new Error("wrong visual");
    const expected = meta.spatial_validation.filter(
      (row) => row.model === "e2_baseline",
    );
    expect(r.visual.rows).toEqual(expected);
    const html = renderToStaticMarkup(
      createElement(ValidationVisual, { rows: r.visual.rows }),
    );
    for (const row of expected) {
      expect(html).toContain(row.auc.toFixed(3));
      expect(html).toContain(`${(row.capture_10 * 100).toFixed(1)}%`);
      expect(html).toContain(`${row.positives} held-out positive cells`);
    }
    expect(html).toContain("0–1 scale");
    expect(html).toContain("0–100% scale");
    expect(r.paragraphs.join(" ")).toContain("not accuracy");
    expect(r.paragraphs.join(" ")).toContain("development");
  });
  it("4: regions remain unavailable with no point substitution or invented aggregate", async () => {
    const read = vi.spyOn(adapter, "explain"),
      r = await resolveScenario("regions", input());
    expect(r.capability).toBe("unavailable");
    expect(r.visual).toEqual({ kind: "region-unavailable" });
    expect(r.context.answeredCellId).toBeNull();
    expect(r.paragraphs.join(" ")).toContain("no verified geometries");
    expect(read).not.toHaveBeenCalled();
  });
  it("5: true Tennant Creek criterion maxima and zero-deposition limit, no additive attribution", async () => {
    const r = await resolveScenario("tennant", input());
    expect(r.context.answeredCellId).toBe("r-422_c45");
    if (r.visual.kind !== "criteria") throw new Error("wrong visual");
    expect(r.visual.explanation).toEqual(tennant);
    expect(r.visual.strongest).toEqual(["source"]);
    expect(r.paragraphs.join(" ")).toContain(
      tennant.components.source!.toFixed(3),
    );
    expect(r.paragraphs.join(" ")).toContain("not additive contributions");
    expect(r.paragraphs.join(" ")).toContain("Deposition responds at zero");
    expect(r.canonicalEvidence).toContain(tennant.limiting_evidence[0]);
  });
  it("6: drilling data absence is not answered as a zero-hole count", async () => {
    const r = await resolveScenario("drilling", input());
    expect(r.capability).toBe("unavailable");
    expect(r.visual.kind).toBe("none");
    expect(r.paragraphs.join(" ")).toContain(
      "cannot provide a drill-hole count",
    );
    expect(r.paragraphs.join(" ")).toContain(
      "does not mean there are zero holes",
    );
  });
  it("7: no guessed commodity price, external lookup or financial visual", async () => {
    const before = requested.length,
      r = await resolveScenario("copper", input());
    expect(r.capability).toBe("unavailable");
    expect(r.visual.kind).toBe("none");
    expect(r.paragraphs.join(" ")).toContain(
      "no current market-data source is connected",
    );
    expect(r.paragraphs.join(" ")).not.toMatch(/[₹$]|\d/);
    expect(requested).toHaveLength(before);
  });
  it("8: actual criterion availability and unassessed thin coverage without confidence invention", async () => {
    const r = await resolveScenario("reliability", input());
    expect(r.capability).toBe("not-assessed");
    expect(r.visual).toEqual({ kind: "coverage", explanation: high });
    expect(r.paragraphs.join(" ")).toContain(high.score.toFixed(1));
    expect(r.paragraphs.join(" ")).toContain("Thin coverage is not assessed");
    expect(
      renderToStaticMarkup(
        createElement(AvailabilityMatrix, { data: high, meta }),
      ),
    ).toContain("Not assessed");
    expect(
      (
        await resolveScenario("reliability", input({ selection: cloncurry }))
      ).paragraphs.join(" "),
    ).toContain("not a high-scoring example");
  });
  it("9: separate GA units and E2 scale; no calibrated subtraction or gap attribution", async () => {
    const r = await resolveScenario("ga-comparison", input());
    if (r.visual.kind !== "ga-comparison") throw new Error("wrong visual");
    expect(r.visual.explanation).toEqual(high);
    expect(r.visual.scale).toBe(meta.ga_comparison!.scale);
    const html = renderToStaticMarkup(
      createElement(GaComparisonVisual, {
        data: high,
        scale: r.visual.scale,
        scaleNote: r.visual.scaleNote,
      }),
    );
    expect(html).toContain(high.ga_comparison_score!.toFixed(4));
    expect(html).toContain(high.score.toFixed(1));
    expect(html).toContain("original GA raster units");
    expect(html).toContain("Nominal calibration is not specified");
    expect(r.paragraphs.join(" ")).toContain("not directly comparable");
    expect(r.paragraphs.join(" ")).toContain(
      "cannot identify which GA component",
    );
  });
  it("10: refuses probability/tonnage conversion and makes no live-AI robustness claim", async () => {
    const r = await resolveScenario("probability", input());
    expect(r.visual.kind).toBe("none");
    expect(r.capability).toBe("unavailable");
    expect(r.paragraphs.join(" ")).toContain(
      "does not establish a calibrated orebody probability",
    );
    expect(r.paragraphs.join(" ")).toContain("not a test of a live AI system");
    expect(r.paragraphs.join(" ")).not.toMatch(/\d+%/);
  });
});

describe("context and capability failure boundaries", () => {
  it("freezes old answer values, metadata, selection and action coordinates", async () => {
    const selected = structuredClone(high),
      metadata = structuredClone(meta),
      targetRows = structuredClone(targets);
    const r = await resolveScenario(
      "reliability",
      input({ selection: selected, meta: metadata, targets: targetRows }),
    );
    selected.cell_id = "changed";
    selected.score = 99;
    selected.components.source = 0;
    metadata.selected_model.version = "changed";
    targetRows[0].score = 99;
    expect(r.context.selectedCellId).toBe(high.cell_id);
    expect(r.context.modelVersion).toBe(meta.selected_model.version);
    expect(r.metadata.selected_model.version).toBe(meta.selected_model.version);
    expect(r.visual).toEqual({ kind: "coverage", explanation: high });
    expect(Object.isFrozen(r)).toBe(true);
    expect(Object.isFrozen(r.visual)).toBe(true);
    expect(Object.isFrozen(r.metadata.selected_model)).toBe(true);
  });
  it("cleared demo context disables selected-cell questions while anchored queries still work", async () => {
    const r = await resolveScenario("reliability", input({ selection: null }));
    expect(r.capability).toBe("unavailable");
    expect(r.context.selectedCellId).toBeNull();
    expect(
      (await resolveScenario("ga-comparison", input({ selection: null })))
        .capability,
    ).toBe("unavailable");
    const fixed = await resolveScenario(
      "cloncurry",
      input({ selection: null }),
    );
    expect(fixed.context.selectedCellId).toBeNull();
    expect(fixed.context.answeredCellId).toBe(cloncurry.cell_id);
  });
  it("never relabels API/dynamic results as the saved target run", async () => {
    const live = Object.create(adapter) as DataAdapter;
    Object.defineProperty(live, "mode", { value: "api" });
    const r = await resolveScenario("targets", input({ adapter: live }));
    expect(r.capability).toBe("unavailable");
    expect(r.visual.kind).toBe("none");
    const dynamic = structuredClone(meta);
    dynamic.capabilities.targetMode = "dynamic";
    expect(
      (await resolveScenario("targets", input({ meta: dynamic }))).capability,
    ).toBe("unavailable");
  });
  it("rejects missing or malformed saved targets without replacement targets", async () => {
    for (const rows of [
      [],
      [targets[0], targets[0]],
      [{ ...targets[0], score: 0 }],
    ]) {
      const r = await resolveScenario("targets", input({ targets: rows }));
      expect(r.capability).toBe("unavailable");
      expect(r.visual.kind).toBe("none");
    }
  });
  it("missing metric rows, GA values or scale produce an honest unavailable result", async () => {
    const noMetrics = structuredClone(meta);
    noMetrics.spatial_validation = [];
    expect(
      (await resolveScenario("validation", input({ meta: noMetrics }))).visual
        .kind,
    ).toBe("none");
    const noScale = structuredClone(meta);
    delete noScale.ga_comparison;
    expect(
      (await resolveScenario("ga-comparison", input({ meta: noScale }))).visual
        .kind,
    ).toBe("none");
    expect(
      (
        await resolveScenario(
          "ga-comparison",
          input({ selection: { ...high, ga_comparison_score: null } }),
        )
      ).visual.kind,
    ).toBe("none");
  });
  it("real tied criterion maxima, measured zero and synthetic missing flag render distinctly", () => {
    expect(cloncurry.winning_criteria.deposition).toHaveLength(2);
    const html = renderToStaticMarkup(
      createElement(CriteriaMaximum, {
        data: cloncurry,
        meta,
        components: ["deposition"],
      }),
    );
    expect(html.match(/Tied maximum/g)).toHaveLength(2);
    const missing = structuredClone(cloncurry);
    missing.criteria.trap_t1b1 = null;
    missing.coverage.trap_t1b1 = false;
    missing.missing_criteria.push("trap_t1b1");
    const rendered = renderToStaticMarkup(
      createElement(AvailabilityMatrix, { data: missing, meta }),
    );
    expect(rendered).toContain("Missing");
    expect(rendered).toContain("Available · zero");
    expect(rendered).toContain("Not assessed");
  });
  it("does not use another zero component to conceal an entirely missing component", () => {
    const missing = structuredClone(cloncurry);
    missing.components.source = null;
    expect(scoreConclusion(missing)).toContain("components are missing");
    expect(scoreConclusion(missing)).not.toContain(
      "combined geometric-mean score is zero",
    );
  });
  it("optional product visual starts static and renders actual values with Replay", () => {
    const html = renderToStaticMarkup(
      createElement(ScoreExplanation, { data: cloncurry, meta }),
    );
    for (const value of Object.values(cloncurry.components))
      expect(html).toContain(value!.toFixed(3));
    expect(html).toContain(cloncurry.score.toFixed(1));
    expect(html).toContain("Replay");
    expect(html).not.toContain("is-playing");
    expect(html).toContain("geometric mean zero");
  });
  it("rejects stale API explanation versions before presenting anchored values", async () => {
    const stale = { ...cloncurry, model_version: "stale-model" };
    vi.spyOn(adapter, "explain").mockResolvedValue(stale);
    const r = await resolveScenario("cloncurry", input());
    expect(r.capability).toBe("unavailable");
    expect(r.visual.kind).toBe("none");
    expect(r.paragraphs.join(" ")).toContain("model version disagree");
    expect(
      (await resolveScenario("reliability", input({ selection: stale })))
        .capability,
    ).toBe("unavailable");
  });
  it("real read failures keep the data mode and do not fabricate a fallback answer", async () => {
    vi.spyOn(adapter, "explain").mockRejectedValue(
      new Error("Service timeout"),
    );
    const r = await resolveScenario("cloncurry", input());
    expect(r.capability).toBe("unavailable");
    expect(r.visual.kind).toBe("none");
    expect(r.paragraphs.join(" ")).toContain("Service timeout");
    expect(r.paragraphs.join(" ")).toContain("No snapshot fallback");
  });
  it("an aborted request cannot commit a stale prepared answer", async () => {
    const c = new AbortController();
    c.abort();
    await expect(
      resolveScenario("cloncurry", input(), c.signal),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
