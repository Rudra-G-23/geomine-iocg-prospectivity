import { DEFAULT_BACKGROUND, DEFAULT_PALETTE, PALETTES } from "./scales";
import type { BackgroundId, PaletteId } from "./scales";
export interface DisplayPreferences {
  palette: PaletteId;
  background: BackgroundId;
}
const KEY = "geomine.display.v2";
export function loadDisplayPreferences(): DisplayPreferences {
  const fallback = { palette: DEFAULT_PALETTE, background: DEFAULT_BACKGROUND };
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return {
      palette: PALETTES.some((palette) => palette.id === value?.palette)
        ? value.palette
        : fallback.palette,
      background:
        value?.background === "minimal" || value?.background === "light"
          ? value.background
          : fallback.background,
    };
  } catch {
    return fallback;
  }
}
export function saveDisplayPreferences(preferences: DisplayPreferences) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(preferences));
  } catch {
    /* Appearance remains usable when browser storage is unavailable. */
  }
}
