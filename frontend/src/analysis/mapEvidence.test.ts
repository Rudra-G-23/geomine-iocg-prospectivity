import { describe, expect, it } from "vitest";
import type { Component, GridDataset, Layer } from "../data/types";
import { classifyComponents, deriveLowestGrid, FULL_RANGE, normalizedValue, requireAlignedGrid, updateRange, visibleInRange } from "./mapEvidence";

const fixture = (layer: Layer, values: (number | null)[]): GridDataset => ({
  layer, values, modelVersion: "phase-b3-v1", crs: "EPSG:3577", origin: [0,0], resolution: 5000, bounds: [133,-22,135,-20],
  cells: values.map((_,i) => ({id:`r-1_c${i}`,row:-1,col:i,longitude:134,latitude:-21})),
  geometry: {type:"FeatureCollection",features:[]},
});
describe("map analysis: stored scalar values and derived categorical layer", () => {
  it("identifies each distinct lowest component, valid zero, exact ties and missing first", () => {
    expect(classifyComponents({source:0,energy:0.2,pathway:0.4,deposition:1})).toEqual({category:"source",minimum:0,weakest:["source"]});
    expect(classifyComponents({source:0.9,energy:0.2,pathway:0.4,deposition:1}).category).toBe("energy");
    expect(classifyComponents({source:0.9,energy:0.2,pathway:0.1,deposition:1}).category).toBe("pathway");
    expect(classifyComponents({source:0.9,energy:0.2,pathway:0.4,deposition:0}).category).toBe("deposition");
    expect(classifyComponents({source:0,energy:0,pathway:0.4,deposition:1})).toEqual({category:"tie",minimum:0,weakest:["source","energy"]});
    expect(classifyComponents({source:0,energy:null,pathway:0.4,deposition:1}).category).toBe("missing");
    expect(classifyComponents({source:0,energy:NaN,pathway:0.4,deposition:1}).category).toBe("missing");
    expect(classifyComponents({source:0,energy:1.01,pathway:0.4,deposition:1}).category).toBe("missing");
    expect(classifyComponents({source:0.1,energy:0.1000000000001,pathway:0.4,deposition:1}).category).toBe("source");
  });
  it("derives one category per aligned cell without mutating geometry or values", () => {
    const base = fixture("score", [0,0,70,0,0,0]);
    const layers: Record<Component,GridDataset> = {
      source: fixture("source", [0,1,1,1,0,null]), energy: fixture("energy", [1,0,1,1,0,1]),
      pathway: fixture("pathway", [1,1,0.1,1,1,1]), deposition: fixture("deposition", [1,1,1,0,1,1]),
    };
    const before = JSON.stringify(layers);
    const result = deriveLowestGrid(base, layers);
    expect(result.categories).toEqual(["source","energy","pathway","deposition","tie","missing"]);
    expect(result.counts).toEqual({source:1,energy:1,pathway:1,deposition:1,tie:1,missing:1});
    expect(result.base).toBe(base);
    expect(JSON.stringify(layers)).toBe(before);
  });
  it("rejects inconsistent model, ordering, coordinates or value lengths", () => {
    const base=fixture("score", [0,1]); const other=fixture("source", [0,1]);
    expect(() => requireAlignedGrid(base,{...other,modelVersion:"other"})).toThrow();
    expect(() => requireAlignedGrid(base,{...other,cells:[...other.cells].reverse()})).toThrow();
    expect(() => requireAlignedGrid(base,{...other,origin:[5000,0]})).toThrow();
    expect(() => requireAlignedGrid(base,{...other,cells:other.cells.map(c => ({...c,latitude:0}))})).toThrow();
    expect(() => requireAlignedGrid(base,{...other,values:[1]})).toThrow();
  });
  it("preserves inclusive fixed normalized range, including exact zero and 100", () => {
    expect(normalizedValue(60,"score")).toBe(0.6);
    expect(visibleInRange(60,"score",[0.6,0.8])).toBe(true);
    expect(visibleInRange(0.6,"source",[0.6,0.8])).toBe(true);
    expect(visibleInRange(59.999,"score",[0.6,0.8])).toBe(false);
    expect(visibleInRange(100,"score",[1,1])).toBe(true);
    expect(visibleInRange(0,"source",[0,0])).toBe(true);
    expect(visibleInRange(null,"source",FULL_RANGE)).toBe(true);
    expect(visibleInRange(null,"source",[0,0.9])).toBe(false);
    expect(updateRange([0.2,0.8],"min",0.9)).toEqual([0.8,0.8]);
    expect(updateRange([0.2,0.8],"max",0.1)).toEqual([0.2,0.2]);
    expect(updateRange(FULL_RANGE,"max",NaN)).toEqual(FULL_RANGE);
  });
});
