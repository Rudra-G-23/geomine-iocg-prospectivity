import { useMemo } from "react";
import { LAYERS } from "../data/types";
import type { Explanation, GridDataset, Layer } from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import { formatEvidenceValue } from "../components/evidence-format";
import { scaleGradient, ZERO_COLOR, MISSING_COLOR } from "../map/scales";
import type { PaletteId } from "../map/scales";
import { classifyComponents, FULL_RANGE, isRangeActive, LOWEST_CATEGORIES, LOWEST_COLORS, LOWEST_LABELS, nativeMaximum, updateRange, visibleInRange } from "./mapEvidence";
import type { LowestGrid, ValueRange } from "./mapEvidence";

export const layerLabel = (layer: Layer) => layer === "score" ? "Prospectivity" : COMPONENT_INFO[layer].label;
export function LayerPicker({ label, value, onChange, disabled, allowLowest = false }: {
  label: string; value: Layer | "lowest"; onChange: (value: Layer | "lowest") => void; disabled?: boolean; allowLowest?: boolean;
}) {
  return <label className="analysis-layer-picker"><span>{label}</span><select aria-label={label} value={value} disabled={disabled} onChange={event => onChange(event.target.value as Layer | "lowest")}>
    {LAYERS.map(layer => <option key={layer} value={layer}>{layerLabel(layer)}</option>)}
    {allowLowest && <option value="lowest">Lowest component</option>}
  </select></label>;
}
export function RangeControls({ range, onChange, disabled, disabledReason }: { range: ValueRange; onChange: (range: ValueRange) => void; disabled?: boolean; disabledReason?: string }) {
  return <fieldset className="analysis-range" disabled={disabled}>
    <legend>Visible value range</legend>
    <div className="range-summary"><strong>{range[0].toFixed(3)} – {range[1].toFixed(3)}</strong><button type="button" className="text-button" onClick={() => onChange(FULL_RANGE)} disabled={!isRangeActive(range)}>Reset</button></div>
    {(["min", "max"] as const).map((endpoint, i) => <label className="range-control" key={endpoint}>
      <span>{endpoint === "min" ? "Minimum" : "Maximum"}</span>
      <input aria-label={`${endpoint === "min" ? "Minimum" : "Maximum"} visible value`} type="range" min={0} max={1} step={0.001} value={range[i]} onChange={event => onChange(updateRange(range, endpoint, Number(event.target.value)))} />
    </label>)}
    <p className="map-option-note">Normalized 0–1. For E2, 0.6 means 60/100. Applied to both scalar maps in Compare. Hidden cells and missing values are not deleted; overlay markers stay visible. Colours keep their full scale.</p>
    {disabled && <p className="map-option-note">{disabledReason ?? "Not applied to the categorical Lowest component layer."}</p>}
  </fieldset>;
}
export function RangeSummary({ range, onReset }: { range: ValueRange; onReset: () => void }) {
  if (!isRangeActive(range)) return null;
  return <div className="analysis-filter-summary" role="status"><span>Showing {range[0].toFixed(3)}–{range[1].toFixed(3)} (normalized)</span><button className="text-button" type="button" onClick={onReset}>Clear</button></div>;
}
export function ScalarLegend({ layer, palette, grid, range, selection }: { layer: Layer; palette: PaletteId; grid: GridDataset | null; range: ValueRange; selection?: Explanation | null }) {
  const visible = useMemo(() => grid?.values.reduce<number>((count, value) => count + Number(visibleInRange(value, layer, range)), 0), [grid, layer, range]);
  const max = nativeMaximum(layer);
  const value = selection ? (layer === "score" ? selection.score : selection.components[layer]) : null;
  return <div className="analysis-scalar-legend" aria-label={`${layerLabel(layer)} legend`}>
    <div className="analysis-legend-title"><strong>{layerLabel(layer)}</strong><span>{layer === "score" ? "E2 · 0–100" : "0–1"}</span></div>
    <div className="legend-ramp" style={{backgroundImage: scaleGradient(palette)}}/>
    <div className="analysis-legend-ticks"><span>&gt;0</span><span>{max / 2}</span><span>{max}</span></div>
    <div className="analysis-legend-states"><span><i style={{background: ZERO_COLOR}}/>Zero</span><span><i style={{background: MISSING_COLOR}}/>Missing</span></div>
    {grid && isRangeActive(range) && <p>{visible?.toLocaleString()} of {grid.cells.length.toLocaleString()} cells shown · whole grid</p>}
    {selection && <p className="analysis-selected-value">Selected cell <strong>{formatEvidenceValue(value, layer === "score" ? 1 : 3)}</strong>{!visibleInRange(value, layer, range) && <small>Hidden by range</small>}</p>}
  </div>;
}
export function LowestLegend({ result, selection }: { result: LowestGrid; selection: Explanation | null }) {
  const selected = selection && classifyComponents(selection.components);
  return <div className="map-legend analysis-lowest-legend" aria-label="Lowest component legend">
    <div className="analysis-legend-title"><strong>Lowest component</strong><span>Whole grid</span></div>
    <p>Which of the four responses is smallest?</p>
    <div className="lowest-keys">{LOWEST_CATEGORIES.map(key => <div key={key}><span><i style={{background: LOWEST_COLORS[key]}}/>{LOWEST_LABELS[key]}</span><strong>{result.counts[key].toLocaleString()}</strong></div>)}</div>
    {selected && <p className="analysis-lowest-selection"><strong>Selected: </strong>{selected.category === "tie" ? selected.weakest.map(key => COMPONENT_INFO[key].label).join(" / ") + " (tie)" : LOWEST_LABELS[selected.category]}{selected.minimum !== null && ` · ${formatEvidenceValue(selected.minimum)}`}</p>}
    <details><summary>How to interpret</summary><p>Exact ties are grouped; missing or invalid component values take precedence. A low response is not proof of a missing geological process. Counts describe grid cells, not deposits.</p></details>
  </div>;
}
