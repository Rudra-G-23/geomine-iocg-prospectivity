import type { Layer } from "../data/types";

export type PaletteId = "blues" | "cividis" | "viridis";
export type BackgroundId = "light" | "minimal";

interface Palette {
  readonly id: PaletteId;
  readonly label: string;
  /** Equally spaced low-positive-to-maximum sRGB colors. Zero is separate. */
  readonly stops: readonly string[];
}

/**
 * Blues: ColorBrewer nine-color sequential scheme (Cynthia Brewer et al.).
 * Cividis/Viridis: Matplotlib 3.10.8 samples at i/8, i=0..8, rounded to hex.
 * Sources, sample method and redistribution notices: MAP_NOTES.md.
 * These are display choices; the scalar domains and stored values never change.
 */
export const PALETTES = [
  {
    id: "blues",
    label: "Blues",
    stops: [
      "#f7fbff",
      "#deebf7",
      "#c6dbef",
      "#9ecae1",
      "#6baed6",
      "#4292c6",
      "#2171b5",
      "#08519c",
      "#08306b",
    ],
  },
  {
    id: "cividis",
    label: "Cividis",
    stops: [
      "#00224e",
      "#1a386f",
      "#434e6c",
      "#61656f",
      "#7d7c78",
      "#9b9476",
      "#bcae6c",
      "#dec958",
      "#fee838",
    ],
  },
  {
    id: "viridis",
    label: "Viridis",
    stops: [
      "#440154",
      "#472d7b",
      "#3b528b",
      "#2c728e",
      "#21918c",
      "#28ae80",
      "#5ec962",
      "#addc30",
      "#fde725",
    ],
  },
] as const satisfies readonly Palette[];

export const DEFAULT_PALETTE: PaletteId = "blues";
export const DEFAULT_BACKGROUND: BackgroundId = "light";
export const ZERO_COLOR = "#e2e6eb";
export const MISSING_COLOR = "#d0a3bc";
/** Opaque cells and legend swatches keep quantitative colors independent of context. */
export const SCALE_OPACITY = 1;
export const SCALE_BUCKET_COUNT = 256;
export type ScaleBucket = number | "zero" | "missing";

function paletteDefinition(id: PaletteId): Palette {
  return PALETTES.find((palette) => palette.id === id) ?? PALETTES[0];
}

function interpolate(stops: readonly string[], position: number): string {
  const step = position * (stops.length - 1);
  const lower = Math.min(stops.length - 2, Math.floor(step));
  const fraction = step - lower;
  return (
    "#" +
    [1, 3, 5]
      .map((offset) => {
        const a = parseInt(stops[lower].slice(offset, offset + 2), 16);
        const b = parseInt(stops[lower + 1].slice(offset, offset + 2), 16);
        return Math.round(a + (b - a) * fraction)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}

const colors = new Map<PaletteId, readonly string[]>(
  PALETTES.map((palette) => [
    palette.id,
    Array.from({ length: SCALE_BUCKET_COUNT }, (_, index) =>
      interpolate(palette.stops, index / (SCALE_BUCKET_COUNT - 1)),
    ),
  ]),
);

/** Fixed-domain display bin. Invalid/nonfinite data is never converted to valid zero. */
export function scaleBucket(
  value: number | null | undefined,
  layer: Layer,
): ScaleBucket {
  const maximum = layer === "score" ? 100 : 1;
  if (value == null || !Number.isFinite(value) || value < 0 || value > maximum)
    return "missing";
  if (value === 0) return "zero";
  return Math.round((value / maximum) * (SCALE_BUCKET_COUNT - 1));
}

/** A positive value, however small, uses the positive ramp rather than the zero key. */
export function scaleColor(
  palette: PaletteId,
  value: number | null | undefined,
  layer: Layer,
): string {
  const bucket = scaleBucket(value, layer);
  if (bucket === "zero") return ZERO_COLOR;
  if (bucket === "missing") return MISSING_COLOR;
  return colors.get(paletteDefinition(palette).id)![bucket];
}

function percentage(value: number): string {
  return `${Number(value.toFixed(7))}%`;
}

/**
 * Exact same display bins as the Canvas fill, including midpoint boundaries.
 * Hard adjacent stops avoid a browser-specific color-space interpolation.
 * The left endpoint means positive values approaching zero; zero has its own key.
 */
const gradients = new Map<PaletteId, string>(
  PALETTES.map((palette) => [
    palette.id,
    `linear-gradient(to right, ${colors
      .get(palette.id)!
      .map((color, index) => {
        const start =
          Math.max(0, (index - 0.5) / (SCALE_BUCKET_COUNT - 1)) * 100;
        const end = Math.min(1, (index + 0.5) / (SCALE_BUCKET_COUNT - 1)) * 100;
        return `${color} ${percentage(start)} ${percentage(end)}`;
      })
      .join(", ")})`,
  ]),
);

export function scaleGradient(palette: PaletteId): string {
  return gradients.get(paletteDefinition(palette).id)!;
}
