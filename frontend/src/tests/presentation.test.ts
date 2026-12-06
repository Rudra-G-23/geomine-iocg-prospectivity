import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CellDetails } from "../components/CellDetails";
import { ModelPage } from "../components/ModelGuide";
import {
  ComponentBars,
  CriteriaMaximum,
  GaComparisonVisual,
  ScoreExplanation,
} from "../components/EvidenceVisuals";
import { formatEvidenceValue } from "../components/evidence-format";
import {
  componentInputData,
  criterionAvailability,
  initialInputComponent,
  isCriterionAvailable,
} from "../components/evidence-data";
import { LAYERS } from "../data/types";
import type { Explanation, Layer, Metadata } from "../data/types";

const snapshot = resolve(process.cwd(), "public/snapshot");
const read = (path: string) =>
  JSON.parse(readFileSync(resolve(snapshot, path), "utf8"));
const meta = read("metadata.json") as Metadata;
const high = read("explanations/r-34_c10.json")["r-332_c101"] as Explanation;
const zero = read("explanations/r-46_c17.json")["r-451_c175"] as Explanation;
const reviewPositive = read("explanations/r-34_c4.json")[
  "r-335_c41"
] as Explanation;
const lowestPositive = read("explanations/r-41_c15.json")[
  "r-409_c154"
] as Explanation;
const inspect = (data: Explanation, activeLayer: Layer = "score") =>
  renderToStaticMarkup(
    createElement(CellDetails, {
      data,
      meta,
      loading: false,
      error: "",
      place: "",
      onLocate: () => {},
      onAsk: () => {},
      dataMode: "snapshot",
      activeLayer,
    }),
  );

describe("scientific presentation boundaries", () => {
  it("keeps the real lowest-positive response distinct from zero in Inspect and shared evidence visuals", () => {
    expect(lowestPositive.score).toBeGreaterThan(0);
    expect(lowestPositive.components.deposition).toBeGreaterThan(0);
    expect(lowestPositive.components.deposition).toBeLessThan(0.001);
    const html = inspect(lowestPositive);
    const summary = html.split("<details")[0];
    expect(summary).toContain("at &lt;0.001");
    expect(summary).not.toContain(">0.000<");
    expect(html).toContain(String(lowestPositive.components.deposition));
    expect(html).toContain("Canonical prose below rounds them to 0.000");
    const visuals = [
      createElement(ComponentBars, { data: lowestPositive, meta }),
      createElement(ScoreExplanation, { data: lowestPositive, meta }),
      createElement(CriteriaMaximum, {
        data: lowestPositive,
        meta,
        components: ["deposition"],
      }),
      createElement(GaComparisonVisual, {
        data: lowestPositive,
        scale: "original GA raster units",
        scaleNote: "Comparison-only, separate scale.",
      }),
    ];
    for (const visual of visuals) {
      const rendered = renderToStaticMarkup(visual);
      expect(rendered).toContain("&lt;0.001");
      expect(rendered).toContain(String(lowestPositive.components.deposition));
    }
    expect(formatEvidenceValue(lowestPositive.criteria.trap_t1c4, 1)).toBe(
      "<0.1",
    );
    expect(formatEvidenceValue(zero.components.deposition)).toBe("0.000");
    expect(formatEvidenceValue(0.001)).toBe("0.001");
  });

  it("preserves the real overall score and values under every map layer", () => {
    const before = JSON.stringify(high);
    for (const layer of LAYERS) {
      const html = inspect(high, layer);
      expect(html).toContain("Overall prospectivity score");
      expect(html).toContain(high.score.toFixed(1));
      expect(html).toContain(high.cell_id);
      for (const value of Object.values(high.components))
        expect(html).toContain(value!.toFixed(3));
    }
    expect(JSON.stringify(high)).toBe(before);
  });

  it("keeps a synthetic tiny positive overall score positive in the optional visual", () => {
    const fixture = structuredClone(high);
    fixture.score = 0.00002;
    fixture.components = {
      source: 0.0000002,
      energy: 0.0000002,
      pathway: 0.0000002,
      deposition: 0.0000002,
    };
    const html = renderToStaticMarkup(
      createElement(ScoreExplanation, { data: fixture, meta }),
    );
    const result = html.match(
      /<div class="score-result">([\s\S]*?)<\/div>/,
    )?.[1];
    expect(result).toContain("&lt;0.1");
    expect(result).toContain("/ 100");
    expect(result).not.toContain("0.0 ");
    expect(result).not.toContain("Unavailable");
    expect(html).not.toContain("A zero term makes the product");
  });

  it("keeps missing components and a nonfinite score unavailable in the optional visual", () => {
    const incomplete = structuredClone(zero);
    incomplete.components.source = null;
    const missingScore = structuredClone(high);
    missingScore.score = Number.NaN;
    for (const fixture of [incomplete, missingScore]) {
      const html = renderToStaticMarkup(
        createElement(ScoreExplanation, { data: fixture, meta }),
      );
      const result = html.match(
        /<div class="score-result">([\s\S]*?)<\/div>/,
      )?.[1];
      expect(result).toContain("Unavailable");
      expect(result).not.toContain("/ 100");
      expect(result).not.toContain("NaN");
      expect(result).not.toContain("0.0");
      expect(html).not.toContain("A zero term makes the product");
    }
  });

  it("identifies the genuine zero-score tie without presenting it as moderate evidence", () => {
    const html = inspect(zero);
    const summary = html.split("<details")[0];
    expect(html).toContain("Zero-score tie");
    expect(html).toContain(zero.percentile.toFixed(2));
    expect(summary).toContain('aria-label="About score and percentile"');
    expect(summary).not.toContain(`${zero.percentile.toFixed(1)} percentile`);
    expect(html).toContain("Not assessed");
    expect(html).toContain("8/8 available");
  });

  it("gives missing or nonfinite component evidence precedence over another valid zero", () => {
    // Isolated adversarial fixtures; no serving data or model result is changed.
    for (const value of [null, Number.NaN]) {
      const fixture = structuredClone(zero);
      fixture.components.source = value;
      fixture.score = Number.NaN;
      fixture.criteria.source_s6 = null;
      fixture.coverage.source_s6 = false;
      const html = inspect(fixture);
      expect(html).toContain("Source is unavailable");
      expect(html).toContain("Incomplete inputs");
      expect(html).not.toContain("Zero-score tie");
      expect(html).not.toContain("which makes the E2 score zero");
      expect(html).toContain("7/8 available");
    }
  });

  it("shows the genuine V3 positive review cell and puts the selected-cell action before its score", () => {
    const html = inspect(reviewPositive);
    expect(html).toContain(reviewPositive.cell_id);
    expect(html).toContain(reviewPositive.score.toFixed(1));
    expect(html).toContain(reviewPositive.percentile.toFixed(1));
    expect(html.indexOf("Cell centre:")).toBeLessThan(
      html.indexOf("Explain this cell"),
    );
    expect(html.indexOf("Explain this cell")).toBeLessThan(
      html.indexOf("Overall prospectivity score"),
    );
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('role="tablist" aria-label="Input component"');
    expect(initialInputComponent(reviewPositive, "score")).toBe("deposition");
  });

  it("uses the configured denominator and all eligibility signals, including finite-but-missing inputs", () => {
    const fixture = structuredClone(high);
    fixture.coverage.source_s2 = false;
    fixture.missing_criteria.push("driver_d3");
    fixture.criteria.pathway_p3 = Number.NaN;
    fixture.criteria.unrelated_debug_field = 1000;
    fixture.coverage.unrelated_debug_field = true;
    const result = criterionAvailability(fixture, meta);
    expect(result.total).toBe(8);
    expect(result.count).toBe(5);
    expect(result.keys).not.toContain("unrelated_debug_field");
    expect(result.unavailable).toEqual(
      expect.arrayContaining(["source_s2", "driver_d3", "pathway_p3"]),
    );
    expect(isCriterionAvailable(fixture, "driver_d3")).toBe(false);
    expect(isCriterionAvailable(zero, "trap_t1b1")).toBe(true);
    expect(inspect(fixture)).toContain("5/8 available");
  });

  it("excludes an ineligible reported winner without replacing the stored canonical response", () => {
    const fixture = structuredClone(high);
    fixture.coverage.source_s2 = false;
    const input = componentInputData(fixture, meta, "source");
    expect(
      input.criteria.find((item) => item.key === "source_s2"),
    ).toMatchObject({ available: false, winner: false });
    expect(input.maximum).toBe(fixture.criteria.source_s6);
    expect(input.storedComponent).toBe(fixture.components.source);
    expect(input.reconciled).toBe(false);
    const html = renderToStaticMarkup(
      createElement(CriteriaMaximum, {
        data: fixture,
        meta,
        component: "source",
      }),
    );
    expect(html).toContain("Excluded · unavailable");
    expect(html).toContain(
      "The eligible inputs, reported winners and stored response do not agree",
    );
    expect(fixture.components.source).toBe(high.components.source);
  });

  it("keeps real tied maxima, unavailable inputs and independent initial selection distinct", () => {
    const tied = componentInputData(zero, meta, "deposition");
    expect(tied.maximum).toBe(0);
    expect(tied.winners).toEqual(zero.winning_criteria.deposition);
    expect(tied.winners).toHaveLength(2);
    expect(tied.reconciled).toBe(true);
    const fixture = structuredClone(zero);
    for (const key of meta.component_definitions.source) {
      fixture.coverage[key] = false;
      fixture.missing_criteria.push(key);
    }
    fixture.components.source = null;
    fixture.winning_criteria.source = [];
    const missing = componentInputData(fixture, meta, "source");
    expect(missing.maximum).toBeNull();
    expect(missing.storedComponent).toBeNull();
    expect(missing.winners).toEqual([]);
    expect(initialInputComponent(fixture, "score")).toBe("source");
    expect(initialInputComponent(fixture, "energy")).toBe("energy");
    const allTied = structuredClone(high);
    allTied.components = {
      source: 0.5,
      energy: 0.5,
      pathway: 0.5,
      deposition: 0.5,
    };
    expect(initialInputComponent(allTied, "score")).toBe("source");
  });

  it("keeps the full canonical record and a labelled GA preview available without changing units", () => {
    const html = inspect(reviewPositive);
    const encodedRecord = renderToStaticMarkup(
      createElement("pre", null, JSON.stringify(reviewPositive, null, 2)),
    ).slice(5, -6);
    expect(html).toContain(encodedRecord);
    expect(html).toContain("GA expert reference");
    expect(html).toContain("GA units · Separate scale");
    expect(html).toContain(reviewPositive.ga_comparison_score!.toFixed(4));
    const fixture = { ...reviewPositive, ga_comparison_score: null };
    const missing = inspect(fixture);
    expect(missing).toMatch(/inspect-detail-value[^]*?Unavailable/);
  });

  it("names all tied limiting components in separate positive and valid-zero fixtures", () => {
    const fixture = structuredClone(high);
    fixture.components = {
      source: 0.2,
      energy: 0.2,
      pathway: 0.8,
      deposition: 0.9,
    };
    fixture.score = 100 * (0.2 * 0.2 * 0.8 * 0.9) ** 0.25;
    expect(inspect(fixture)).toContain(
      "Source and Energy share the lowest response at 0.200",
    );
    fixture.components.source = 0;
    fixture.components.energy = 0;
    fixture.score = 0;
    expect(inspect(fixture)).toContain(
      "Source and Energy have a zero response",
    );
  });

  it("binds Model charts/tables to actual E2 folds and rejects a selected example from another model version", () => {
    const html = renderToStaticMarkup(
      createElement(ModelPage, {
        meta,
        onExplore: () => {},
        selectedExplanation: high,
      }),
    );
    expect(html).toContain("0–1 scale");
    expect(html).toContain("0–100% scale");
    for (const metric of meta.spatial_validation.filter(
      (row) => row.model === "e2_baseline",
    )) {
      expect(html).toContain(String(metric.auc));
      expect(html).toContain(`${metric.capture_10 * 100}%`);
      expect(html).toContain(
        `${metric.fold === "west" ? "West" : "East"} ${metric.positives}`,
      );
    }
    expect(html).toContain("Selected-cell example");
    const stale = { ...high, model_version: "different-model-fixture" };
    const guarded = renderToStaticMarkup(
      createElement(ModelPage, {
        meta,
        onExplore: () => {},
        selectedExplanation: stale,
      }),
    );
    expect(guarded).not.toContain("Selected-cell example");
    expect(guarded).not.toContain(stale.model_version);
    expect(guarded).toContain(
      "Dynamic filtering is not enabled in this preview",
    );
  });
});
