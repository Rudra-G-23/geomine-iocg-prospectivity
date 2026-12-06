import { metadataSourceRevision } from "../interactions/dataIdentity";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type {
  Component,
  DataMode,
  Explanation,
  Layer,
  Metadata,
} from "../data/types";
import { COMPONENTS } from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import { serializeCellReference } from "../search/cellTransfer";
import { Icon } from "./Icon";
import { AccessibleDialog } from "./AccessibleDialog";
import { InfoPopover } from "./InfoPopover";
import { CriteriaMaximum } from "./CriteriaMaximum";
import {
  componentConclusion,
  formatEvidenceValue,
  smallPositiveComponents,
} from "./evidence-format";
import {
  criterionAvailability,
  finiteEvidence,
  initialInputComponent,
} from "./evidence-data";
import "../styles/inspect.css";

type Props = {
  data: Explanation | null;
  meta: Metadata | null;
  loading: boolean;
  error: string;
  place: string;
  onLocate: () => void;
  onAsk?: () => void;
  onCandidates?: () => void;
  activeLayer?: Layer;
  mapContextLabel?: string;
  dataMode?: DataMode;
  onDetailOpen?: () => void;
  detailResetKey?: number;
};

function CellLocation({
  data,
  meta,
  place,
  dataMode,
}: {
  data: Explanation;
  meta: Metadata | null;
  place: string;
  dataMode?: DataMode;
}) {
  const [copyState, setCopyState] = useState<
    "ready" | "copied" | "unavailable"
  >("ready");
  const request = useRef(0),
    mounted = useRef(true),
    resetTimer = useRef<number | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      request.current += 1;
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    };
  }, []);
  async function copyLocation() {
    const identity = ++request.current;
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    setCopyState("ready");
    try {
      const text = serializeCellReference({
        cellId: data.cell_id,
        latitude: data.latitude,
        longitude: data.longitude,
        modelVersion: data.model_version,
        sourceMode: dataMode,
        sourceRevision: metadataSourceRevision(meta),
        generatedAt: meta?.generated_at ?? undefined,
      });
      await navigator.clipboard.writeText(text);
      if (!mounted.current || identity !== request.current) return;
      setCopyState("copied");
      resetTimer.current = window.setTimeout(() => {
        if (mounted.current && identity === request.current)
          setCopyState("ready");
      }, 2500);
    } catch {
      if (mounted.current && identity === request.current)
        setCopyState("unavailable");
    }
  }
  return (
    <section aria-label="Selected cell identity">
      <div className="selection-heading">
        <h2>{place || data.cell_id}</h2>
        <span className="cell-size">
          {(meta?.grid_resolution_m ?? 5000) / 1000} km cell
        </span>
      </div>
      <div className="selection-location">
        <div className="selection-meta">
          {place && place !== data.cell_id && <code>{data.cell_id}</code>}
          <span>
            Cell centre: {Math.abs(data.latitude).toFixed(4)}°
            {data.latitude < 0 ? "S" : "N"},{" "}
            {Math.abs(data.longitude).toFixed(4)}°
            {data.longitude < 0 ? "W" : "E"}
          </span>
        </div>
        <button
          type="button"
          className="text-button copy-cell"
          onClick={copyLocation}
          aria-label={`Copy cell ID and centre coordinates for ${data.cell_id}`}
        >
          <Icon name={copyState === "copied" ? "check" : "copy"} size={14} />
          {copyState === "copied" ? "Copied" : "Copy"}
        </button>
      </div>
      <span
        className={copyState === "unavailable" ? "copy-feedback" : "sr-only"}
        role="status"
      >
        {copyState === "copied"
          ? "Cell reference copied. Paste it into Find a location."
          : copyState === "unavailable"
            ? "Could not copy this cell reference. Select the coordinates above or try again."
            : ""}
      </span>
    </section>
  );
}

function ExactValues({ data }: { data: Explanation }) {
  return (
    <dl className="exact-component-values">
      <div>
        <dt>E2 score · 0–100</dt>
        <dd>
          <code>
            {finiteEvidence(data.score) ? String(data.score) : "Unavailable"}
          </code>
        </dd>
      </div>
      {COMPONENTS.map((component) => (
        <div key={component}>
          <dt>{COMPONENT_INFO[component].label} · 0–1</dt>
          <dd>
            <code>
              {finiteEvidence(data.components[component])
                ? String(data.components[component])
                : "Missing"}
            </code>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function EvidenceDetails({
  data,
  meta,
  dataMode,
}: {
  data: Explanation;
  meta: Metadata | null;
  dataMode?: DataMode;
}) {
  const availability = criterionAvailability(data, meta);
  const positive = COMPONENTS.filter(
    (component) =>
      finiteEvidence(data.components[component]) &&
      data.components[component]! > 0,
  );
  const maximum = positive.length
    ? Math.max(...positive.map((component) => data.components[component]!))
    : null;
  const strongest = positive
    .filter((component) => data.components[component] === maximum)
    .map((component) => COMPONENT_INFO[component].label);
  const missing = COMPONENTS.filter(
    (component) => !finiteEvidence(data.components[component]),
  ).map((component) => COMPONENT_INFO[component].label);
  const zero = COMPONENTS.some((component) => data.components[component] === 0);
  return (
    <div className="inspect-evidence-body">
      <section className="inspect-evidence-group">
        <h4>Supporting evidence</h4>
        <p>
          {positive.length
            ? `${positive.length} component${positive.length === 1 ? " has" : "s have"} positive proxy responses. ${strongest.join(" and ")} ${strongest.length === 1 ? "has the strongest available response" : "share the strongest available response"}. The winning inputs are available in Input values.`
            : "No positive component responses are available for this cell."}
        </p>
        <h5>Limiting evidence</h5>
        <p>
          {missing.length
            ? `${missing.join(" and ")} ${missing.length === 1 ? "is" : "are"} unavailable. A zero in another component cannot resolve that missing evidence.`
            : zero
              ? "The geometric mean includes a valid zero response. This is a proxy result and does not establish mineral absence."
              : "Every component enters the geometric mean. A lower response constrains the combined value; it is not an additive contribution or a causal percentage."}
        </p>
        {availability.unavailable.length > 0 && (
          <p>
            Unavailable configured inputs:{" "}
            <code>{availability.unavailable.join(", ")}</code>.
          </p>
        )}
      </section>
      <details className="inspect-technical">
        <summary>
          Calculation & exact values
          <Icon name="chevron" size={14} />
        </summary>
        <p className="cell-formula">
          <code>{data.formula}</code>
        </p>
        <ExactValues data={data} />
        <p className="small muted">
          Each component uses its largest eligible criterion divided by 1000. E2
          is 100 times the fourth root of the four-component product. Missing
          components remain missing.
        </p>
        {smallPositiveComponents(data).length > 0 && (
          <p className="precision-note">
            Some positive values are below 0.001. Canonical prose below rounds
            them to 0.000; those values are positive. The exact values above
            retain their original precision.
          </p>
        )}
      </details>
      <section className="inspect-evidence-group">
        <h4>Sources & limitations</h4>
        <ul>
          <li>
            Relative geological ranking; it does not estimate discovery
            probability, grade or tonnage.
          </li>
          <li>
            {data.thin_coverage === null
              ? "Thin coverage is not assessed."
              : data.thin_coverage
                ? "Thin coverage is flagged for this cell."
                : "Thin coverage is not flagged for this cell."}{" "}
            Input availability does not measure within-cell coverage or
            confidence.
          </li>
          <li>
            These development results informed model selection. Workbook datum
            and parent-source independence retain documented uncertainty.
          </li>
        </ul>
        <dl className="inspect-source-record">
          <div>
            <dt>Source</dt>
            <dd>
              {dataMode === "api"
                ? "Local API"
                : dataMode === "snapshot"
                  ? "Data snapshot"
                  : "Active project data"}
            </dd>
          </div>
          <div>
            <dt>Model</dt>
            <dd>
              <code>{data.model_version}</code>
            </dd>
          </div>
          <div>
            <dt>Cell</dt>
            <dd>
              <code>{data.cell_id}</code>
            </dd>
          </div>
        </dl>
      </section>
      <details className="inspect-technical">
        <summary>
          Full canonical explanation & technical record
          <Icon name="chevron" size={14} />
        </summary>
        <dl className="inspect-source-record">
          <div>
            <dt>Analysis grid</dt>
            <dd>
              {meta?.grid_crs ?? "Not supplied"} ·{" "}
              {(meta?.grid_resolution_m ?? 5000) / 1000} km cells
            </dd>
          </div>
          <div>
            <dt>Centre coordinates</dt>
            <dd>
              WGS84 · {data.latitude}, {data.longitude}
            </dd>
          </div>
          <div>
            <dt>Source revision</dt>
            <dd>
              <code>{meta?.source_revision ?? "Not supplied"}</code>
            </dd>
          </div>
          <div>
            <dt>Snapshot generated</dt>
            <dd>
              <code>{meta?.generated_at ?? "Not a generated snapshot"}</code>
            </dd>
          </div>
        </dl>
        {meta && (
          <ul className="plain-list">
            {meta.data_sources.map((source) => (
              <li key={source}>{source}</li>
            ))}
          </ul>
        )}
        {smallPositiveComponents(data).length > 0 && (
          <p className="small muted">
            The original prose uses rounded values. A printed 0.000 may
            represent a tiny positive; use the exact structured values for that
            distinction.
          </p>
        )}
        <pre className="inspect-canonical-record">
          {JSON.stringify(data, null, 2)}
        </pre>
        {meta?.inputs && (
          <>
            <h4>Original input provenance</h4>
            <pre className="inspect-canonical-record">
              {JSON.stringify(meta.inputs, null, 2)}
            </pre>
          </>
        )}
      </details>
    </div>
  );
}

function SelectedCellDetails({
  data,
  meta,
  place,
  activeLayer = "score",
  mapContextLabel,
  dataMode,
  onAsk,
  onDetailOpen,
  detailResetKey = 0,
}: Omit<Props, "data" | "loading" | "error" | "onLocate"> & {
  data: Explanation;
}) {
  const [inputsOpen, setInputsOpen] = useState(false),
    [inputComponent, setInputComponent] = useState<Component>(() =>
      initialInputComponent(data, activeLayer),
    );
  const [evidenceOpen, setEvidenceOpen] = useState(false),
    [gaOpen, setGaOpen] = useState(false),
    [infoReset, setInfoReset] = useState(0);
  const inputId = useId(),
    whyId = useId();
  useEffect(() => {
    setInputsOpen(false);
    setEvidenceOpen(false);
    setGaOpen(false);
  }, [detailResetKey]);
  const missing = COMPONENTS.filter(
    (component) => !finiteEvidence(data.components[component]),
  );
  const zero = missing.length === 0 && data.score === 0;
  const minimum = Math.min(
    ...COMPONENTS.map((component) =>
      finiteEvidence(data.components[component])
        ? data.components[component]!
        : Infinity,
    ),
  );
  const weakest = missing.length
    ? []
    : COMPONENTS.filter((component) => data.components[component] === minimum);
  const availability = criterionAvailability(data, meta);
  const percentile = finiteEvidence(data.percentile)
    ? data.percentile.toFixed(2)
    : null;
  const infoKey = `${detailResetKey}:${infoReset}`;
  function openInputs() {
    onDetailOpen?.();
    setInfoReset((value) => value + 1);
    setInputComponent(initialInputComponent(data, activeLayer));
    setInputsOpen(true);
  }
  function switchComponent(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const current = COMPONENTS.indexOf(inputComponent);
    const index =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? COMPONENTS.length - 1
          : (current +
              (event.key === "ArrowRight" ? 1 : -1) +
              COMPONENTS.length) %
            COMPONENTS.length;
    const next = COMPONENTS[index];
    setInputComponent(next);
    document.getElementById(`${inputId}-${next}`)?.focus();
  }
  return (
    <div
      className="inspector-body inspect-v3"
      data-inspected-cell={data.cell_id}
    >
      <CellLocation data={data} meta={meta} place={place} dataMode={dataMode} />
      {onAsk && (
        <button
          type="button"
          className="button secondary explain-cell"
          onClick={onAsk}
        >
          <Icon name="chat" size={17} />
          Explain this cell
        </button>
      )}
      <section
        className="inspect-result"
        aria-label="Overall prospectivity score"
      >
        <div className="inspect-score-label">
          <h3>Overall prospectivity score</h3>
          <InfoPopover
            label="About score and percentile"
            resetKey={infoKey}
            onOpen={onDetailOpen}
          >
            <p>
              E2 is a relative geological evidence ranking on a 0–100 scale.
              Percentile is its average rank across the serving grid. Neither
              measure is a discovery probability.
            </p>
            <p>
              {missing.length
                ? "A required component is unavailable. Missing evidence takes precedence over a zero response."
                : zero
                  ? `The zero group shares average-rank percentile ${percentile ?? "unavailable"}. This does not indicate moderate evidence.`
                  : percentile
                    ? `This cell's average-rank percentile is ${percentile}.`
                    : "A percentile is not available for this cell."}
            </p>
          </InfoPopover>
        </div>
        <div className="inspect-result-values">
          <div
            className={`score-number${finiteEvidence(data.score) ? "" : " is-unavailable"}`}
          >
            {finiteEvidence(data.score) ? data.score.toFixed(1) : "Unavailable"}
            {finiteEvidence(data.score) && <span>/ 100</span>}
          </div>
          <div className="score-rank">
            <strong className={zero ? "zero-rank" : ""}>
              {missing.length
                ? "Incomplete inputs"
                : zero
                  ? "Zero-score tie"
                  : data.percentile_is_informative && percentile
                    ? `${data.percentile.toFixed(1)} percentile`
                    : "Rank not informative"}
            </strong>
            <span>E2 · {data.model_version}</span>
          </div>
        </div>
        <p className="inspect-result-meaning">Relative evidence ranking</p>
        {missing.length > 0 && (
          <p className="inspect-result-caution">
            Missing component evidence must be resolved before interpreting this
            result.
          </p>
        )}
      </section>
      <section className="inspect-why" aria-labelledby={whyId}>
        <div className="inspect-why-heading">
          <h3 id={whyId}>Why this score</h3>
          <span>Components · 0–1</span>
        </div>
        <p className="inspect-conclusion">{componentConclusion(data)}</p>
        <div className="component-list">
          {COMPONENTS.map((component) => {
            const value = data.components[component],
              available = finiteEvidence(value),
              active = activeLayer === component;
            return (
              <div
                className={`component-row${active ? " component-active" : ""}`}
                key={component}
              >
                <div className="component-label">
                  <span>
                    <Icon name={component} size={16} />
                    {COMPONENT_INFO[component].label}
                    {active && (
                      <span className="sr-only">, active map layer</span>
                    )}
                  </span>
                  <span className="component-value">
                    {weakest.includes(component) && (
                      <small>
                        {weakest.length > 1 ? "Lowest · tied" : "Lowest"}
                      </small>
                    )}
                    <strong>{formatEvidenceValue(value)}</strong>
                  </span>
                </div>
                <div
                  className={`component-track${available ? "" : " missing-track"}`}
                  role="img"
                  aria-label={`${COMPONENT_INFO[component].label}: ${available ? `${formatEvidenceValue(value)} of 1` : "missing"}`}
                >
                  {available && (
                    <span
                      style={{
                        width: `${Math.max(0, Math.min(1, value)) * 100}%`,
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {(mapContextLabel || activeLayer !== "score") && (
          <p className="inspect-map-cue">
            Map: {mapContextLabel ?? (activeLayer === "score" ? "Prospectivity · 0–100" : `${COMPONENT_INFO[activeLayer].label} · 0–1`)}
          </p>
        )}
      </section>
      <section
        className="inspect-data-status"
        aria-label="Input availability and coverage assessment"
      >
        <dl className="inspect-status-grid">
          <div>
            <dt>Inputs</dt>
            <dd>
              {availability.total
                ? `${availability.count}/${availability.total} available`
                : "Not supplied"}
            </dd>
          </div>
          <div>
            <dt>
              Thin coverage
              <InfoPopover
                label="About input availability and coverage"
                resetKey={infoKey}
                onOpen={onDetailOpen}
              >
                <p>
                  Availability requires a valid canonical flag, a finite value
                  and no missing-input flag. It does not measure the fraction of
                  a cell covered or establish confidence.
                </p>
                <p>
                  {data.thin_coverage === null
                    ? "Thin coverage is not assessed for this cell."
                    : data.thin_coverage
                      ? "The source flags thin coverage for this cell."
                      : "The source does not flag thin coverage for this cell."}
                </p>
                {availability.unavailable.length > 0 && (
                  <p>
                    Unavailable configured inputs:{" "}
                    {availability.unavailable.join(", ")}.
                  </p>
                )}
              </InfoPopover>
            </dt>
            <dd>
              {data.thin_coverage === null
                ? "Not assessed"
                : data.thin_coverage
                  ? "Flagged"
                  : "Not flagged"}
            </dd>
          </div>
        </dl>
        {availability.unavailable.length > 0 && (
          <p className="inspect-status-warning">
            Missing or ineligible: {availability.unavailable.join(", ")}.
          </p>
        )}
      </section>
      <div className="inspect-detail-list">
        <div className="inspect-detail-row">
          <button
            type="button"
            className="inspect-detail-trigger"
            onClick={openInputs}
            disabled={!meta}
            aria-haspopup="dialog"
          >
            <Icon name="layers" size={18} />
            <span className="inspect-detail-title">
              <strong>Input values</strong>
              <small>
                {availability.count}/{availability.total} available ·{" "}
                {COMPONENTS.length} components
              </small>
            </span>
            <Icon name="chevron" size={15} />
          </button>
        </div>
        <details
          className="inspect-detail-row"
          open={evidenceOpen}
          onToggle={(event) => {
            const next = event.currentTarget.open;
            if (next && !evidenceOpen) onDetailOpen?.();
            setEvidenceOpen(next);
          }}
        >
          <summary className="inspect-detail-trigger">
            <Icon name="book" size={18} />
            <span className="inspect-detail-title">
              <strong>Evidence details</strong>
              <small>Calculation, sources & limitations</small>
            </span>
            <Icon name="chevron" size={15} />
          </summary>
          <EvidenceDetails data={data} meta={meta} dataMode={dataMode} />
        </details>
        <details
          className="inspect-detail-row"
          open={gaOpen}
          onToggle={(event) => {
            const next = event.currentTarget.open;
            if (next && !gaOpen) onDetailOpen?.();
            setGaOpen(next);
          }}
        >
          <summary className="inspect-detail-trigger">
            <Icon name="data" size={18} />
            <span className="inspect-detail-title">
              <strong>GA expert reference</strong>
            </span>
            <span className="inspect-detail-value">
              <strong>
                {finiteEvidence(data.ga_comparison_score)
                  ? formatEvidenceValue(data.ga_comparison_score, 4)
                  : "Unavailable"}
              </strong>
              <small>GA units · Separate scale</small>
            </span>
            <Icon name="chevron" size={15} />
          </summary>
          <div className="inspect-ga-body">
            <p>
              Comparison-only reference in{" "}
              {meta?.ga_comparison?.scale ?? "original GA raster units"}. It
              uses a different scale from E2; raw values cannot be subtracted or
              interpreted as a component-level explanation of a gap.
            </p>
            <dl className="inspect-source-record">
              <div>
                <dt>Layer</dt>
                <dd>
                  <code>{meta?.ga_comparison?.source ?? "Not supplied"}</code>
                </dd>
              </div>
              <div>
                <dt>Aggregation</dt>
                <dd>{meta?.ga_comparison?.aggregation ?? "Not supplied"}</dd>
              </div>
              <div>
                <dt>Exact value</dt>
                <dd>
                  <code>
                    {finiteEvidence(data.ga_comparison_score)
                      ? String(data.ga_comparison_score)
                      : "Unavailable"}
                  </code>
                </dd>
              </div>
            </dl>
          </div>
        </details>
      </div>
      {meta && (
        <AccessibleDialog
          open={inputsOpen}
          onClose={() => setInputsOpen(false)}
          labelledBy={`${inputId}-title`}
          describedBy={`${inputId}-identity`}
          className="inspect-input-dialog"
        >
          <header className="inspect-dialog-heading">
            <div>
              <h2 id={`${inputId}-title`}>Input values</h2>
              <p id={`${inputId}-identity`}>
                {place && place !== data.cell_id ? `${place} · ` : ""}
                <code>{data.cell_id}</code> · {data.model_version}
              </p>
            </div>
            <button
              type="button"
              className="button secondary"
              data-dialog-initial-focus
              onClick={() => setInputsOpen(false)}
              aria-label="Close input values"
            >
              <Icon name="close" size={16} />
              Close
            </button>
          </header>
          <div
            className="inspect-input-tabs"
            role="tablist"
            aria-label="Input component"
            onKeyDown={switchComponent}
          >
            {COMPONENTS.map((component) => (
              <button
                key={component}
                id={`${inputId}-${component}`}
                type="button"
                role="tab"
                aria-selected={inputComponent === component}
                tabIndex={inputComponent === component ? 0 : -1}
                aria-controls={`${inputId}-panel`}
                onClick={() => setInputComponent(component)}
              >
                {COMPONENT_INFO[component].label}
              </button>
            ))}
          </div>
          <div
            className="inspect-dialog-body"
            id={`${inputId}-panel`}
            role="tabpanel"
            aria-labelledby={`${inputId}-${inputComponent}`}
          >
            <p className="inspect-component-definition">
              {COMPONENT_INFO[inputComponent].description}
            </p>
            <CriteriaMaximum
              data={data}
              meta={meta}
              component={inputComponent}
            />
          </div>
        </AccessibleDialog>
      )}
    </div>
  );
}

export function CellDetails(props: Props) {
  const { data, meta, loading, error, onLocate, onCandidates, dataMode } =
    props;
  if (loading)
    return (
      <div className="inspector-body" aria-live="polite">
        <div className="loading-line">
          <span className="spinner" />
          Reading cell evidence…
        </div>
        <div className="skeleton tall" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    );
  if (error)
    return (
      <div className="inspector-body">
        <div className="notice warning" role="alert">
          <Icon name="warning" />
          <div>
            <strong>Cell unavailable</strong>
            <p>{error}</p>
          </div>
        </div>
        <p className="muted">
          Choose a cell inside the modelled grid or find a supported location.
        </p>
        <button className="button secondary full" onClick={onLocate}>
          <Icon name="search" />
          Find a place
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="inspector-body empty-selection">
        <Icon name="crosshair" size={28} />
        <h2>Explore the evidence</h2>
        <p>
          Find a place or select a map cell to see its score and the evidence
          behind it.
        </p>
        <button className="button primary" onClick={onLocate}>
          <Icon name="search" />
          Find a place
        </button>
        {onCandidates && (
          <button className="button secondary" onClick={onCandidates}>
            <Icon name="target" size={17} />
            Browse candidates
          </button>
        )}
        <p className="empty-selection-note">
          Scores rank relative geological evidence for IOCG exploration.
        </p>
      </div>
    );
  const identity = [
    data.cell_id,
    data.model_version,
    data.latitude,
    data.longitude,
    dataMode,
    meta?.source_revision,
    meta?.generated_at,
  ].join("|");
  return <SelectedCellDetails key={identity} {...props} data={data} />;
}
