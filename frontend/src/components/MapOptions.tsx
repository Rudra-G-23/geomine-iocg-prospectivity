import { useEffect, useRef } from "react";
import { Icon } from "./Icon";
import { RangeControls } from "../analysis/MapAnalysisControls";
import type { ValueRange } from "../analysis/mapEvidence";
import { InfoPopover } from "./InfoPopover";
import { PALETTES, scaleGradient, SCALE_OPACITY } from "../map/scales";
import type { PaletteId, BackgroundId } from "../map/scales";
interface Props {
  open: boolean;
  range: ValueRange;
  onRange: (range: ValueRange) => void;
  categorical?: boolean;
  rangeLocked?: boolean;
  onOpenChange: (open: boolean) => void;
  palette: PaletteId;
  background: BackgroundId;
  onPalette: (palette: PaletteId) => void;
  onBackground: (background: BackgroundId) => void;
  showDeposits: boolean;
  showPositives: boolean;
  depositCount: number;
  positiveCount: number;
  onDeposits: (show: boolean) => void;
  onPositives: (show: boolean) => void;
  onInformation: () => void;
}
export function MapOptions(props: Props) {
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!props.open) return;
    const pointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        props.onOpenChange(false);
    };
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        props.onOpenChange(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", keyboard);
    };
  }, [props.open, props.onOpenChange]);
  return (
    <div className="map-options" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="map-options-trigger"
        aria-expanded={props.open}
        aria-controls="map-options-form"
        onClick={() => props.onOpenChange(!props.open)}
      >
        <Icon name="layers" size={16} />
        <span>Map options</span>
        <Icon name="chevron" size={13} />
      </button>
      {props.open && (
        <div
          id="map-options-form"
          className="map-options-form"
          role="group"
          aria-label="Map options"
        >
          <div className="map-options-heading">
            <strong>Map options</strong>
            <button
              type="button"
              className="icon-button"
              aria-label="Close map options"
              title="Close map options"
              onClick={() => props.onOpenChange(false)}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
          <fieldset>
            <legend>Overlays</legend>
            <div className="map-overlay-row">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={props.showDeposits}
                  onChange={(e) => props.onDeposits(e.target.checked)}
                />
                <i className="deposit-symbol" />
                <span>Known IOCG records</span>
                <small>{props.depositCount}</small>
              </label>
              <InfoPopover label="Known IOCG records">
                <p>
                  Original coordinate locations from the known-deposit
                  workbook. Multiple records can occur in the same model cell.
                </p>
              </InfoPopover>
            </div>
            <div className="map-overlay-row">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={props.showPositives}
                  onChange={(e) => props.onPositives(e.target.checked)}
                />
                <i className="positive-symbol" />
                <span>Positive-cell centres</span>
                <small>{props.positiveCount}</small>
              </label>
              <InfoPopover label="Positive-cell centres">
                <p>
                  Centroids of serving-grid cells labelled positive after
                  known deposits are deduplicated to one cell-level label.
                </p>
              </InfoPopover>
            </div>
            <p className="map-option-note">
              Cell centres are a validation overlay, separate from record
              locations.
            </p>
          </fieldset>
          <RangeControls range={props.range} onChange={props.onRange} disabled={props.categorical || props.rangeLocked} disabledReason={props.rangeLocked ? "The guide shows the full range; your previous filter is restored when you leave." : undefined}/>
          <fieldset disabled={props.categorical}>
            <legend>Colour scale</legend>
            <div className="palette-choices">
              {PALETTES.map((palette) => (
                <label
                  key={palette.id}
                  className={
                    props.palette === palette.id
                      ? "palette-choice is-current"
                      : "palette-choice"
                  }
                >
                  <input
                    type="radio"
                    name="map-palette"
                    value={palette.id}
                    checked={props.palette === palette.id}
                    onChange={() => props.onPalette(palette.id)}
                  />
                  <span>{palette.label}</span>
                  <i
                    aria-hidden="true"
                    style={{
                      backgroundImage: scaleGradient(palette.id),
                      opacity: SCALE_OPACITY,
                    }}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Background</legend>
            <label className="checkbox-row">
              <input
                type="radio"
                name="map-background"
                checked={props.background === "light"}
                onChange={() => props.onBackground("light")}
              />
              <span>Light context</span>
            </label>
            <label className="checkbox-row">
              <input
                type="radio"
                name="map-background"
                checked={props.background === "minimal"}
                onChange={() => props.onBackground("minimal")}
              />
              <span>Minimal context</span>
            </label>
          </fieldset>
          <p className="map-option-note">
            Appearance changes keep the same values and locations.
          </p>
          <button
            type="button"
            className="text-button map-information-link"
            onClick={() => {
              props.onOpenChange(false);
              props.onInformation();
            }}
          >
            <Icon name="info" size={15} />
            Map information
          </button>
        </div>
      )}
    </div>
  );
}
