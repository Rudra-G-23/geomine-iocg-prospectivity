import { useId, useState } from "react";
import type { Component, Explanation, Metadata } from "../data/types";
import { COMPONENTS } from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import { componentInputData } from "./evidence-data";
import { formatEvidenceValue } from "./evidence-format";
import { Icon } from "./Icon";
import "../styles/inspect.css";

/** Neutral, eligibility-aware maximum visual, shared by Inspect and prepared answers. */
export function CriteriaMaximum({
  data,
  meta,
  components,
  component: controlled,
  onComponentChange,
  showTechnical = true,
}: {
  data: Explanation;
  meta: Metadata;
  components?: Component[];
  component?: Component;
  onComponentChange?: (component: Component) => void;
  showTechnical?: boolean;
}) {
  const choices = components?.length ? components : [...COMPONENTS];
  const [chosen, setChosen] = useState<Component>(choices[0]);
  const component =
    controlled ?? (choices.includes(chosen) ? chosen : choices[0]);
  const id = useId();
  const inputs = componentInputData(data, meta, component);
  return (
    <section
      className="criterion-comparison"
      aria-label="Maximum of two criteria, preserving tied maxima"
    >
      {controlled === undefined && choices.length > 1 && (
        <label className="criterion-component-select" htmlFor={id}>
          Component
          <select
            id={id}
            value={component}
            onChange={(event) => {
              const next = event.target.value as Component;
              setChosen(next);
              onComponentChange?.(next);
            }}
          >
            {choices.map((item) => (
              <option key={item} value={item}>
                {COMPONENT_INFO[item].label}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="criterion-comparison-heading">
        <h3>{COMPONENT_INFO[component].label} inputs</h3>
        <span>Normalized criterion scale · 0–1000</span>
      </div>
      <div className="criterion-axis" aria-hidden="true">
        <span>0</span>
        <span>500</span>
        <span>1000</span>
      </div>
      <div className="criterion-comparison-rows">
        {inputs.criteria.map((input) => (
          <div
            className={`criterion-comparison-row${input.available ? "" : " is-unavailable"}`}
            key={input.key}
          >
            <div className="criterion-comparison-label">
              <span>{input.label}</span>
              <strong>
                {input.available
                  ? formatEvidenceValue(input.value, 1)
                  : "Unavailable"}
              </strong>
            </div>
            <div
              className="criterion-bar"
              role="img"
              aria-label={`${input.label}: ${input.available ? `${formatEvidenceValue(input.value, 1)} of 1000` : "unavailable; excluded from maximum"}`}
            >
              {input.available && (
                <span
                  style={{
                    width: `${Math.max(0, Math.min(1000, input.value!)) / 10}%`,
                  }}
                />
              )}
            </div>
            <div className="criterion-comparison-state">
              <code>{input.key}</code>
              <span>
                {!input.available
                  ? "Excluded · unavailable"
                  : input.winner
                    ? inputs.winners.length > 1
                      ? "Tied maximum"
                      : "Maximum"
                    : input.value === inputs.maximum
                      ? "Maximum not confirmed"
                      : input.value === 0
                        ? "Available · zero"
                        : "Lower response"}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div
        className="criterion-calculation"
        aria-label="Largest eligible criterion divided by 1000 and canonical component response"
      >
        <div>
          <span>Largest available input</span>
          <strong>{formatEvidenceValue(inputs.maximum, 1)}</strong>
        </div>
        <span className="criterion-operator" aria-hidden="true">
          ÷ 1000
        </span>
        <span className="criterion-operator" aria-hidden="true">
          {inputs.reconciled ? "=" : "·"}
        </span>
        <div>
          <span>Stored {COMPONENT_INFO[component].label}</span>
          <strong>
            {formatEvidenceValue(inputs.storedComponent)}
            <small> / 1</small>
          </strong>
        </div>
      </div>
      {!inputs.reconciled && (
        <p className="criterion-reconciliation" role="status">
          The eligible inputs, reported winners and stored response do not
          agree. The stored response is preserved; review the source record
          before interpreting this calculation.
        </p>
      )}
      <p className="criterion-calculation-note">
        The maximum sets this component. The two inputs are not added. The four
        components combine through E2's geometric mean.
      </p>
      {showTechnical && (
        <details className="criterion-technical">
          <summary>
            Exact values & source record
            <Icon name="chevron" size={14} />
          </summary>
          <dl>
            {inputs.criteria.map((input) => (
              <div key={input.key}>
                <dt>
                  <code>{input.key}</code>
                </dt>
                <dd>
                  <strong>
                    {input.value === null ? "Missing" : String(input.value)}
                  </strong>
                  <span>
                    {input.available ? "Available" : "Unavailable / excluded"}
                    {input.winner
                      ? inputs.winners.length > 1
                        ? " · tied maximum"
                        : " · maximum"
                      : ""}
                  </span>
                  <span>
                    {input.layer ?? "Layer not supplied"} ·{" "}
                    {input.parent ?? "Parent source not supplied"}
                  </span>
                </dd>
              </div>
            ))}
            <div>
              <dt>Stored component · 0–1</dt>
              <dd>
                <strong>
                  {inputs.storedComponent === null
                    ? "Missing"
                    : String(inputs.storedComponent)}
                </strong>
              </dd>
            </div>
          </dl>
          <p>
            Model <code>{data.model_version}</code> · cell{" "}
            <code>{data.cell_id}</code>. Eligibility uses the canonical validity
            flag, missing-input list and finite-value check.
          </p>
        </details>
      )}
    </section>
  );
}
