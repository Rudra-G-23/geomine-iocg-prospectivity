import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COMPONENTS } from "../data/types";
import {
  DEFAULT_PALETTE,
  MISSING_COLOR,
  PALETTES,
  SCALE_BUCKET_COUNT,
  SCALE_OPACITY,
  ZERO_COLOR,
  scaleBucket,
  scaleColor,
  scaleGradient,
  type PaletteId,
} from "./scales";

describe("shared quantitative map and legend scale", () => {
  it("uses the fixed 0–100 score and 0–1 component domains for every palette", () => {
    for (const palette of PALETTES) {
      for (const fraction of [0, 0.001, 0.125, 0.25, 0.5, 0.675, 0.85, 1]) {
        for (const component of COMPONENTS) {
          expect(scaleColor(palette.id, fraction * 100, "score")).toBe(
            scaleColor(palette.id, fraction, component),
          );
        }
      }
      expect(scaleColor(palette.id, 1, "score")).not.toBe(
        scaleColor(palette.id, 1, "source"),
      );
    }
  });

  it("keeps exact zero, arbitrarily small positive and invalid/missing values distinct", () => {
    expect(ZERO_COLOR).not.toBe(MISSING_COLOR);
    for (const palette of PALETTES) {
      expect(scaleColor(palette.id, 0, "score")).toBe(ZERO_COLOR);
      expect(scaleColor(palette.id, -0, "deposition")).toBe(ZERO_COLOR);
      expect(scaleColor(palette.id, Number.MIN_VALUE, "score")).toBe(
        palette.stops[0],
      );
      expect(scaleColor(palette.id, Number.MIN_VALUE, "source")).not.toBe(
        ZERO_COLOR,
      );
      for (const value of [null, undefined, NaN, Infinity, -Infinity, -1]) {
        expect(scaleColor(palette.id, value, "score")).toBe(MISSING_COLOR);
      }
      expect(scaleColor(palette.id, 100.1, "score")).toBe(MISSING_COLOR);
      expect(scaleColor(palette.id, 1.01, "source")).toBe(MISSING_COLOR);
      expect(scaleColor(palette.id, 100, "score")).toBe(palette.stops.at(-1));
    }
  });

  it("maps every CSS legend bin to the same opaque color as the Canvas fill", () => {
    expect(SCALE_OPACITY).toBe(1);
    for (const palette of PALETTES) {
      const bins = [
        ...scaleGradient(palette.id).matchAll(
          /(#[a-f0-9]{6}) ([\d.]+)% ([\d.]+)%/g,
        ),
      ];
      expect(bins).toHaveLength(SCALE_BUCKET_COUNT);
      expect(Number(bins[0][2])).toBe(0);
      expect(Number(bins.at(-1)![3])).toBe(100);
      bins.forEach((bin, index) => {
        const fraction =
          index === 0 ? 0.00001 : index / (SCALE_BUCKET_COUNT - 1);
        expect(scaleColor(palette.id, fraction * 100, "score")).toBe(bin[1]);
        expect(scaleColor(palette.id, fraction, "energy")).toBe(bin[1]);
        expect(fraction * 100).toBeGreaterThanOrEqual(Number(bin[2]));
        expect(fraction * 100).toBeLessThanOrEqual(Number(bin[3]));
        if (index) expect(bin[2]).toBe(bins[index - 1][3]);
        expect(bin[1]).not.toBe(ZERO_COLOR);
        expect(bin[1]).not.toBe(MISSING_COLOR);
      });
    }
  });

  it("does not retain stale colors when switching palettes and restoring the default", () => {
    const before = [0, 12, 50, 85, 100, null].map((value) =>
      scaleColor(DEFAULT_PALETTE, value, "score"),
    );
    expect(
      new Set(PALETTES.map((palette) => scaleColor(palette.id, 50, "score")))
        .size,
    ).toBe(3);
    for (const palette of PALETTES) {
      expect(scaleColor(palette.id, 0, "score")).toBe(before[0]);
      expect(scaleColor(palette.id, null, "score")).toBe(before[5]);
    }
    expect(
      [0, 12, 50, 85, 100, null].map((value) =>
        scaleColor(DEFAULT_PALETTE, value, "score"),
      ),
    ).toEqual(before);
    expect(scaleColor("unsupported" as PaletteId, 85, "score")).toBe(before[3]);
    expect(scaleGradient("unsupported" as PaletteId)).toBe(
      scaleGradient(DEFAULT_PALETTE),
    );
  });

  it("keeps the renderer's display bins bounded and does not merge low positives with zero", () => {
    const bins = new Set(
      Array.from({ length: 10001 }, (_, i) =>
        scaleBucket((i + 1) / 10001, "pathway"),
      ),
    );
    expect(bins.size).toBe(SCALE_BUCKET_COUNT);
    expect(bins.has("zero")).toBe(false);
    expect(bins.has("missing")).toBe(false);
    expect(scaleBucket(0, "pathway")).toBe("zero");
  });

  it.skipIf(!existsSync(new URL("../../public/snapshot", import.meta.url)))("preserves the actual snapshot's zero/positive membership in all three palettes", () => {
    const grid = JSON.parse(
      readFileSync(
        new URL("../../public/snapshot/grid.json", import.meta.url),
        "utf8",
      ),
    ) as {
      columns: string[];
      cells: unknown[][];
    };
    const metadata = JSON.parse(
      readFileSync(
        new URL("../../public/snapshot/metadata.json", import.meta.url),
        "utf8",
      ),
    ) as {
      cell_count: number;
      counts: { zero_score_cells: number; nonzero_score_cells: number };
    };
    const scoreIndex = grid.columns.indexOf("score");
    expect(scoreIndex).toBeGreaterThan(-1);
    expect(grid.cells.length).toBe(metadata.cell_count);
    for (const palette of PALETTES) {
      let zeros = 0;
      let positives = 0;
      let missing = 0;
      for (const row of grid.cells) {
        const color = scaleColor(
          palette.id,
          row[scoreIndex] as number,
          "score",
        );
        if (color === ZERO_COLOR) zeros++;
        else if (color === MISSING_COLOR) missing++;
        else positives++;
      }
      expect(zeros).toBe(metadata.counts.zero_score_cells);
      expect(positives).toBe(metadata.counts.nonzero_score_cells);
      expect(missing).toBe(0);
    }
  });
});
