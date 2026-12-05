import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { COMPONENTS } from "../data/types";
import type {
  Component,
  Explanation,
  Metadata,
  SpatialMetric,
} from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import {
  componentConclusion,
  formatEvidenceValue,
  smallPositiveComponents,
} from "./evidence-format";
import "../styles/analyst.css";

const finite = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);
const percentWidth = (value: number) =>
  `${Math.max(0, Math.min(1, value)) * 100}%`;

function ExactSmallValues({
  data,
  components,
}: {
  data: Explanation;
  components?: Component[];
}) {
  const small = smallPositiveComponents(data).filter(
    (component) => !components || components.includes(component),
  );
  if (!small.length) return null;
  return (
    <p className="evidence-caption">
      Positive values below 0.001 (exact, 0–1):{" "}
      {small
        .map(
          (component) =>
            `${COMPONENT_INFO[component].label} ${data.components[component]}`,
        )
        .join("; ")}
      . They remain distinct from zero.
    </p>
  );
}

export function ComponentBars({
  data,
  meta,
  compact = false,
}: {
  data: Explanation;
  meta?: Metadata;
  compact?: boolean;
}) {
  return (
    <div
      className={`evidence-components${compact ? " is-compact" : ""}`}
      aria-label="Four mineral-system component values, each on a zero to one scale"
    >
      {!compact && (
        <div className="evidence-chart-heading">
          <strong>Mineral-system evidence</strong>
          <span>0–1 scale</span>
        </div>
      )}
      {COMPONENTS.map((component) => {
        const value = data.components[component];
        return (
          <div
            className={`evidence-component${value === 0 ? " is-zero" : ""}`}
            key={component}
          >
            <div className="evidence-component-label">
              <span>{COMPONENT_INFO[component].label}</span>
              <strong>{formatEvidenceValue(value)}</strong>
            </div>
            <div className="evidence-track" aria-hidden="true">
              {finite(value) && <span style={{ width: percentWidth(value) }} />}
            </div>
            {!compact && (
              <span className="evidence-winner-label">
                {data.winning_criteria[component]
                  .map((name) => meta?.criterion_descriptions?.[name] ?? name)
                  .join(" · ") || "No available criterion"}
              </span>
            )}
          </div>
        );
      })}
      <ExactSmallValues data={data} />
    </div>
  );
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Optional finite emphasis; measurements stay visible and unchanged throughout. */
export function ScoreExplanation({
  data,
  meta: _meta,
  active = true,
}: {
  data: Explanation;
  meta?: Metadata;
  active?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    setPlaying(false);
  }, [data.cell_id, active, reducedMotion]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setPlaying(false), 1800);
    return () => window.clearTimeout(timer);
  }, [playing, replay]);
  const missing = COMPONENTS.some(
    (component) => !finite(data.components[component]),
  );
  const zero = COMPONENTS.filter(
    (component) => data.components[component] === 0,
  );
  return (
    <section
      className="score-explanation"
      aria-label="How four component values combine multiplicatively"
    >
      <div className="evidence-chart-heading">
        <strong>Four terms. One geometric mean.</strong>
        <button
          type="button"
          className="evidence-text-button"
          onClick={() => {
            setReplay((value) => value + 1);
            setPlaying(!reducedMotion);
          }}
          disabled={!active}
        >
          Replay
        </button>
      </div>
      <div
        className={`score-terms${playing && active && !reducedMotion ? " is-playing" : ""}`}
        key={`${data.cell_id}-${replay}`}
      >
        {COMPONENTS.map((component, index) => (
          <div
            key={component}
            className={`score-term${data.components[component] === 0 ? " is-zero" : ""}`}
            style={{ "--term-index": index } as CSSProperties}
          >
            <span>{COMPONENT_INFO[component].label}</span>
            <strong>{formatEvidenceValue(data.components[component])}</strong>
            {index < COMPONENTS.length - 1 && (
              <span className="score-multiply" aria-hidden="true">
                ×
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="score-formula">
        100 × (source × energy × pathway × deposition)<sup>¼</sup>
      </p>
      <div className="score-result">
        <span>Stored E2 score</span>
        <strong>
          {missing || !finite(data.score) ? (
            "Unavailable"
          ) : (
            <>
              {formatEvidenceValue(data.score, 1)} <small>/ 100</small>
            </>
          )}
        </strong>
      </div>
      <p className="evidence-caption">
        {missing
          ? "A missing component must not be replaced by zero."
          : zero.length
            ? `${zero.map((component) => COMPONENT_INFO[component].label).join(" and ")} ${zero.length === 1 ? "is" : "are"} zero. A zero term makes the product and its geometric mean zero.`
            : "Each component is a maximum of two available criteria. The four component values then combine multiplicatively."}
      </p>
      <ExactSmallValues data={data} />
      {playing && (
        <button
          type="button"
          className="evidence-text-button"
          onClick={() => setPlaying(false)}
        >
          Stop emphasis
        </button>
      )}
      {reducedMotion && (
        <span className="evidence-caption motion-caption">
          Reduced motion: all values are shown together.
        </span>
      )}
    </section>
  );
}

export { CriteriaMaximum } from "./CriteriaMaximum";

export function AvailabilityMatrix({
  data,
  meta,
}: {
  data: Explanation;
  meta: Metadata;
}) {
  return (
    <section
      className="availability-matrix"
      aria-label="Criterion availability and coverage state"
    >
      <div className="evidence-chart-heading">
        <strong>Evidence availability</strong>
        <span>Values, not area coverage</span>
      </div>
      <dl>
        {Object.keys(data.criteria).map((name) => {
          const valid =
            finite(data.criteria[name]) &&
            data.coverage[name] &&
            !data.missing_criteria.includes(name);
          return (
            <div key={name}>
              <dt>
                <span>{meta.criterion_descriptions?.[name] ?? name}</span>
                <small>{name}</small>
              </dt>
              <dd className={valid ? "available" : "missing"}>
                {valid
                  ? data.criteria[name] === 0
                    ? "Available · zero"
                    : "Available"
                  : "Missing"}
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="coverage-result">
        <span>Thin coverage</span>
        <strong>
          {data.thin_coverage === null
            ? "Not assessed"
            : data.thin_coverage
              ? "Flagged"
              : "Not flagged"}
        </strong>
      </div>
    </section>
  );
}

export function ValidationVisual({ rows }: { rows: SpatialMetric[] }) {
  return (
    <section
      className="validation-visual"
      aria-label="Separate AUC and capture at ten percent area comparisons"
    >
      <div className="validation-quantity">
        <div className="evidence-chart-heading">
          <strong>AUC versus background</strong>
          <span>0–1 scale</span>
        </div>
        {rows.map((row) => (
          <div className="validation-fold" key={row.fold}>
            <span>{row.fold === "west" ? "West" : "East"}</span>
            <div className="evidence-track" aria-hidden="true">
              <span style={{ width: percentWidth(row.auc) }} />
            </div>
            <strong>{row.auc.toFixed(3)}</strong>
          </div>
        ))}
      </div>
      <div className="validation-quantity capture">
        <div className="evidence-chart-heading">
          <strong>Capture in the top 10% of area</strong>
          <span>0–100% scale</span>
        </div>
        {rows.map((row) => (
          <div className="validation-fold" key={row.fold}>
            <span>{row.fold === "west" ? "West" : "East"}</span>
            <div className="evidence-track" aria-hidden="true">
              <span style={{ width: percentWidth(row.capture_10) }} />
            </div>
            <strong>{(row.capture_10 * 100).toFixed(1)}%</strong>
          </div>
        ))}
      </div>
      <p className="validation-positive-counts">
        {rows
          .map(
            (row) =>
              `${row.fold === "west" ? "West" : "East"}: ${row.positives} held-out positive cells`,
          )
          .join(" · ")}
      </p>
      <p className="evidence-caption">
        Capture is tie-aware. It is not rounded into a count of individual
        deposit records.
      </p>
    </section>
  );
}

export function GaComparisonVisual({
  data,
  scale,
  scaleNote,
}: {
  data: Explanation;
  scale: string;
  scaleNote: string;
}) {
  return (
    <section
      className="ga-comparison-visual"
      aria-label="Separate score values with different units; no calculated difference"
    >
      <div className="comparison-value">
        <div>
          <strong>E2 baseline</strong>
          <span>Stored score · 0–100</span>
        </div>
        <strong>
          {data.score.toFixed(1)} <small>/ 100</small>
        </strong>
      </div>
      <div className="comparison-value">
        <div>
          <strong>GA expert reference</strong>
          <span>{scale}</span>
        </div>
        <strong>
          {finite(data.ga_comparison_score)
            ? data.ga_comparison_score.toFixed(4)
            : "Unavailable"}
        </strong>
      </div>
      <p className="evidence-caption">{scaleNote}</p>
      <p className="evidence-caption">
        E2 evidence: {componentConclusion(data)}
      </p>
      <ExactSmallValues data={data} />
    </section>
  );
}
