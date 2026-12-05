import { useEffect, useRef } from "react";
import type { Explanation, Layer } from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import { tourValue } from "../interactions/scaleTour";
import { formatEvidenceValue } from "./evidence-format";
import { Icon } from "./Icon";
import "../styles/scale-tour.css";

export function ScaleTour({
  step,
  layer,
  data,
  loading,
  error,
  onNext,
  onBack,
  onClose,
  onKeep,
}: {
  step: 1 | 2 | 3;
  layer: Layer;
  data: Explanation | null;
  loading: boolean;
  error: string;
  onNext: () => void;
  onBack: () => void;
  onClose: () => void;
  onKeep: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onClose]);
  const name =
    layer === "score" ? "Prospectivity" : COMPONENT_INFO[layer].label;
  const result = data ? tourValue(data, layer) : null;
  return (
    <section
      className="scale-tour"
      aria-label="Scale walkthrough"
      data-tour-step={step}
    >
      <div className="scale-tour-top">
        <span>Map walkthrough · {step} of 3</span>
        <button
          type="button"
          aria-label="Close walkthrough and restore previous view"
          onClick={onClose}
        >
          <Icon name="close" size={17} />
        </button>
      </div>
      <h2 ref={heading} tabIndex={-1}>
        {step === 1
          ? "Read the active scale"
          : step === 2
            ? "Inspect a real cell"
            : "Place its value on the scale"}
      </h2>
      {step === 1 && (
        <>
          <p>
            <strong>{name}</strong> is painted on the map.{" "}
            {layer === "score"
              ? "The stored E2 score uses 0–100."
              : "This component uses 0–1; it is distinct from the overall E2 score."}
          </p>
          <p>
            The colour ramp shows positive responses. Zero and missing have
            separate swatches. Outside the grid, no cell is modelled.
          </p>
        </>
      )}
      {step === 2 && (
        <>
          {loading ? (
            <p role="status">Reading one cell’s canonical evidence…</p>
          ) : error ? (
            <p role="alert">{error}</p>
          ) : data ? (
            <>
              <p>
                <strong>{data.cell_id}</strong> is the highlighted 5 km cell.
                This uses your selection when available, otherwise the first
                cell in the loaded grid.
              </p>
              <p>
                Its data comes from the current source. The outline identifies
                the cell without replacing its map colour.
              </p>
            </>
          ) : (
            <p>No modelled cell is available.</p>
          )}
        </>
      )}
      {step === 3 && data && result && (
        <>
          <div className="scale-tour-value">
            <span>
              {name} · {data.cell_id}
            </span>
            <strong>
              {result.state === "missing"
                ? "Unavailable"
                : formatEvidenceValue(result.value, layer === "score" ? 1 : 3)}
              <small>
                {result.state !== "missing" && ` / ${result.maximum}`}
              </small>
            </strong>
          </div>
          <p>
            {result.state === "missing"
              ? "Required evidence is missing. The Missing swatch is separate from a measured zero."
              : result.state === "zero"
                ? "This is a measured zero response and uses the Zero response swatch, outside the positive ramp. Zero does not prove mineral absence."
                : "The marker on the legend shows this actual value on the fixed domain. Higher values indicate stronger relative evidence on this layer."}
          </p>
          {layer !== "score" && (
            <p>
              This component is one of four inputs to E2. It is not the overall
              score or a percentage contribution.
            </p>
          )}
        </>
      )}
      <div className="scale-tour-actions">
        {step > 1 && (
          <button type="button" onClick={onBack}>
            Back
          </button>
        )}
        {step < 3 ? (
          <button
            type="button"
            className="button primary"
            onClick={onNext}
            disabled={step === 2 && (loading || !data || !!error)}
          >
            Next <Icon name="chevron" size={13} />
          </button>
        ) : (
          <>
            <button type="button" onClick={onKeep}>
              Keep this cell
            </button>
            <button type="button" className="button primary" onClick={onClose}>
              Done · restore view
            </button>
          </>
        )}
      </div>
      <p className="scale-tour-note">
        Close restores the prior view. Selecting, changing layer or moving the
        map ends the walkthrough.
      </p>
    </section>
  );
}
