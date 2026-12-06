import { afterEach, describe, expect, it, vi } from "vitest";
import {
  loadDisplayPreferences,
  saveDisplayPreferences,
} from "./displayPreferences";

afterEach(() => vi.unstubAllGlobals());

describe("safe local display preferences", () => {
  it("keeps the interface usable when browser storage access is denied", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("Storage access denied in this test fixture");
      },
    });
    expect(loadDisplayPreferences()).toEqual({
      palette: "blues",
      background: "light",
    });
    expect(() =>
      saveDisplayPreferences({ palette: "viridis", background: "minimal" }),
    ).not.toThrow();
  });

  it("ignores malformed or unsupported settings without inventing new appearance modes", () => {
    for (const value of [
      "{invalid",
      "null",
      "[]",
      '{"palette":"rainbow","background":"satellite"}',
    ]) {
      vi.stubGlobal("window", { localStorage: { getItem: () => value } });
      expect(loadDisplayPreferences()).toEqual({
        palette: "blues",
        background: "light",
      });
    }
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => '{"palette":"cividis","background":"unsupported"}',
      },
    });
    expect(loadDisplayPreferences()).toEqual({
      palette: "cividis",
      background: "light",
    });
  });

  it("round-trips only the two display preferences, without scientific or selection state", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });
    saveDisplayPreferences({ palette: "viridis", background: "minimal" });
    expect(loadDisplayPreferences()).toEqual({
      palette: "viridis",
      background: "minimal",
    });
    expect([...values.keys()]).toEqual(["geomine.display.v2"]);
    expect(JSON.parse(values.get("geomine.display.v2")!)).toEqual({
      palette: "viridis",
      background: "minimal",
    });
  });
});
