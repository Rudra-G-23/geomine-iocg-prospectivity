import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { DataAdapter, Explanation, Metadata, Target } from "../data/types";
import type { DemoAction, DemoMessage, DemoReply } from "../analyst/types";
import {
  INITIAL_SCENARIOS,
  SCENARIOS,
  getScenario,
} from "../analyst/scenarios";
import type { ScenarioId } from "../analyst/scenarios";
import { presentReply } from "../analyst/presentation";
import { resolveSelectedCell } from "../analyst/selectedCell";
import type { SelectedCellRequest } from "../analyst/selectedCell";
import {
  createLiveAnalystClient,
} from "../analyst/liveClient";
import type {
  AnalystIntent,
  AnalystStatus,
  LiveAskResponse,
} from "../analyst/liveClient";
import { canChat, requestHeaders } from "../analyst/session";
import type { AnalystSession } from "../analyst/session";
import type { SourceIdentity } from "../interactions/dataIdentity";
import { LiveAnalystEvidence } from "../analyst/LiveAnalystEvidence";
import {
  identityKey,
  sameSource,
  sourceIdentity,
} from "../interactions/dataIdentity";
import { AccessibleDialog } from "./AccessibleDialog";
import {
  AvailabilityMatrix,
  ComponentBars,
  CriteriaMaximum,
  GaComparisonVisual,
  ScoreExplanation,
  ValidationVisual,
} from "./EvidenceVisuals";
import { Icon } from "./Icon";
import "../styles/analyst.css";

export interface AnalystPanelProps {
  adapter: DataAdapter;
  meta: Metadata;
  selection: Explanation | null;
  targets: Target[];
  onSelectCell: (
    latitude: number,
    longitude: number,
    label?: string,
    cellId?: string,
  ) => void;
  cellRequest?: SelectedCellRequest | null;
  onShowTargets: (targets: Target[]) => void;
  onClearHighlights: () => void;
  onOpenModel: () => void;
  active?: boolean;
  session: AnalystSession;
  liveStatus: AnalystStatus | null;
  onOpenSettings: () => void;
}

type LiveMessage = { id: number; question: string; timestamp: string; result: LiveAskResponse; identity: SourceIdentity };
const EXPLAIN_THINKING_MS = 1800;
function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
function QuestionBubble({ question, timestamp }: { question: string; timestamp?: string }) {
  const label = timestamp ? new Date(timestamp).toLocaleString() : undefined;
  return <div className="analyst-question" tabIndex={0} title={label}><span><Icon name="user" size={13}/> You {timestamp && <time className="question-time" dateTime={timestamp}>{label}</time>}</span>{question}</div>;
}

const SCENARIO_INTENTS: Record<ScenarioId, AnalystIntent> = {
  cloncurry: "explain",
  targets: "targets",
  validation: "validation",
  regions: "regions",
  tennant: "contributor",
  drilling: "drilling",
  copper: "price",
  reliability: "coverage",
  "ga-comparison": "ga",
  probability: "probability",
};
function ActionButton({
  action,
  onAction,
  primary = false,
}: {
  action: DemoAction;
  onAction: (action: DemoAction) => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      className={`analyst-action${primary ? " is-primary" : ""}`}
      onClick={() => onAction(action)}
    >
      <Icon
        name={
          action.kind === "select-cell"
            ? "pin"
            : action.kind === "show-targets"
              ? "layers"
              : "book"
        }
        size={15}
      />
      {action.kind === "select-cell" ? "Show on map" : action.label}
    </button>
  );
}
function ReplyVisual({
  reply,
  onSelectCell,
  active,
  motionContext,
}: {
  reply: DemoReply;
  onSelectCell: AnalystPanelProps["onSelectCell"];
  active: boolean;
  motionContext: string;
}) {
  const [explainVisually, setExplainVisually] = useState(false);
  const visual = reply.visual;
  switch (visual.kind) {
    case "components":
      return (
        <div className="analyst-primary-visual">
          {!explainVisually && (
            <div className="evidence-chart-heading">
              <strong>Four component responses</strong>
              <span>0–1 scale</span>
            </div>
          )}
          {explainVisually ? (
            <ScoreExplanation
              key={motionContext}
              data={visual.explanation}
              meta={reply.metadata}
              active={active}
            />
          ) : (
            <ComponentBars
              data={visual.explanation}
              meta={reply.metadata}
              compact
            />
          )}
          <button
            type="button"
            className="evidence-text-button visual-toggle"
            aria-pressed={explainVisually}
            onClick={() => setExplainVisually((value) => !value)}
          >
            {explainVisually ? "Show component bars" : "Explain visually"}
          </button>
        </div>
      );
    case "criteria":
      return (
        <CriteriaMaximum
          data={visual.explanation}
          meta={reply.metadata}
          components={visual.strongest}
        />
      );
    case "targets":
      return (
        <div className="analyst-target-visual">
          <div className="analyst-target-rule">
            Saved run · at least{" "}
            {reply.metadata.saved_target_rule?.min_km_from_known} km from
            recorded deposits · at least{" "}
            {reply.metadata.saved_target_rule?.spacing_km} km apart
          </div>
          <ol className="analyst-targets">
            {visual.targets.map((target) => (
              <li key={target.cell_id}>
                <button
                  type="button"
                  onClick={() =>
                    onSelectCell(
                      target.latitude,
                      target.longitude,
                      `Saved candidate ${target.rank}`,
                      target.cell_id,
                    )
                  }
                  aria-label={`Show saved candidate ${target.rank}, ${target.cell_id} on map`}
                >
                  <span className="analyst-target-rank">{target.rank}</span>
                  <span className="analyst-target-name">
                    <strong>{target.cell_id}</strong>
                    <span>
                      {target.nearest_known_deposit_km.toFixed(1)} km from
                      recorded deposit
                    </span>
                  </span>
                  <span className="analyst-target-score">
                    <strong>{target.score.toFixed(1)}</strong>
                    <small>/ 100</small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="analyst-target-reference">
            Distance reference:{" "}
            {visual.sourceDepositCount.toLocaleString("en-US")} workbook records
            across commodities.
          </p>
        </div>
      );
    case "spatial-metrics":
      return <ValidationVisual rows={visual.rows} />;
    case "region-unavailable":
      return (
        <div
          className="region-unavailable"
          aria-label="Two undefined regions, no statistics available"
        >
          <div>
            <strong>East of Tennant Creek</strong>
            <span>Boundary needed</span>
          </div>
          <div>
            <strong>Around Mount Isa</strong>
            <span>Boundary needed</span>
          </div>
          <p>
            Define the areas, summary rule and provenance before comparison.
          </p>
        </div>
      );
    case "coverage":
      return (
        <AvailabilityMatrix data={visual.explanation} meta={reply.metadata} />
      );
    case "ga-comparison":
      return (
        <GaComparisonVisual
          data={visual.explanation}
          scale={visual.scale}
          scaleNote={visual.scaleNote}
        />
      );
    case "none":
      return null;
  }
}

function ReplyCard({
  message,
  onAction,
  onSelectCell,
  active,
  currentCellId,
  sourceCompatible,
}: {
  message: DemoMessage;
  onAction: (action: DemoAction) => void;
  onSelectCell: AnalystPanelProps["onSelectCell"];
  active: boolean;
  currentCellId: string | null;
  sourceCompatible: boolean;
}) {
  const { reply } = message;
  const view = presentReply(reply);
  const primaryAction = reply.actions[0];
  const mismatch =
    !!reply.context.answeredCellId &&
    reply.context.answeredCellId !== currentCellId;
  return (
    <article
      className="analyst-message"
      data-scenario={reply.scenarioId}
      data-message-cell={reply.context.answeredCellId ?? "none"}
    >
      <QuestionBubble question={message.question} timestamp={message.timestamp}/>
      <div className="analyst-answer">
        <div className="analyst-answer-heading">
          <span>
            {reply.capability === "saved-only"
              ? "Saved run"
              : reply.capability === "not-assessed"
                ? "Not assessed"
                : reply.capability === "unavailable"
                  ? "Unavailable"
                  : "Verified cell evidence"}
          </span>
        </div>
        <h3>{reply.title}</h3>
        <div className="analyst-answer-context">
          <span>{reply.context.label}</span>
          {reply.context.answeredCellId &&
            reply.context.answeredCellId !== reply.context.label && (
              <code>{reply.context.answeredCellId}</code>
            )}
        </div>
        {!sourceCompatible ? (
          <p className="analyst-context-notice">
            Saved answer from a different source or version. Map actions are
            unavailable.
          </p>
        ) : mismatch ? (
          <p className="analyst-context-notice">
            Answer for {reply.context.answeredCellId} · current selection:{" "}
            {currentCellId ?? "none"}.
          </p>
        ) : null}
        {view.result && (
          <div className="analyst-result">
            <span>{view.result.label}</span>
            <div>
              <strong>{view.result.value}</strong>
              <span>{view.result.scale}</span>
            </div>
            <small>{view.result.state}</small>
          </div>
        )}
        {view.interpretation.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <ReplyVisual
          reply={reply}
          onSelectCell={onSelectCell}
          active={active}
          motionContext={`${message.id}:${currentCellId ?? "none"}:${sourceCompatible}`}
        />
        {view.materialCue && (
          <p className="analyst-material-cue">
            <Icon name="info" size={14} />
            {view.materialCue}
          </p>
        )}
        <div className="analyst-actions">
          {primaryAction && (
            <ActionButton action={primaryAction} onAction={onAction} primary />
          )}
        </div>
        <details className="analyst-evidence">
          <summary>
            Evidence & limitations{" "}
            <span>
              {reply.evidence.length
                ? `${reply.evidence.length} source record${reply.evidence.length === 1 ? "" : "s"}`
                : "Scope"}
            </span>
          </summary>
          <div className="analyst-evidence-content">
            <section>
              <h4>Evidence used</h4>
              {view.evidenceRows.length > 0 ? (
                <dl className="analyst-message-context">
                  {view.evidenceRows.map((row) => (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p>
                  {reply.evidence.map((source) => source.label).join(" · ") ||
                    "Prepared question registry and capability limits."}
                </p>
              )}
              {reply.visual.kind === "targets" && (
                <p>
                  Scores, coordinates and exact geological reasons are retained
                  in the technical source record.
                </p>
              )}
            </section>
            <section>
              <h4>Limits for this answer</h4>
              <ul>
                {(view.limits.length
                  ? view.limits
                  : [
                      "Only this bounded prepared capability is available. No live analyst or external data source is connected.",
                    ]
                ).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {reply.actions.slice(1).map((action, index) => (
                <ActionButton key={index} action={action} onAction={onAction} />
              ))}
            </section>
            <section>
              <h4>Source record</h4>
              <dl className="analyst-message-context">
                <div>
                  <dt>Data mode</dt>
                  <dd>
                    {reply.context.dataMode === "snapshot"
                      ? "Snapshot"
                      : "Local API"}
                  </dd>
                </div>
                <div>
                  <dt>Model</dt>
                  <dd>{reply.context.modelVersion}</dd>
                </div>
                <div>
                  <dt>Answered cell</dt>
                  <dd>{reply.context.answeredCellId ?? "Not a cell answer"}</dd>
                </div>
                {reply.context.snapshotGeneratedAt && (
                  <div>
                    <dt>Exported</dt>
                    <dd>{reply.context.snapshotGeneratedAt}</dd>
                  </div>
                )}
              </dl>
              <details className="analyst-technical">
                <summary>Technical source & full prepared record</summary>
                <dl className="analyst-message-context">
                  <div>
                    <dt>Source revision</dt>
                    <dd>{reply.context.sourceRevision ?? "Not supplied"}</dd>
                  </div>
                  <div>
                    <dt>Selection when asked</dt>
                    <dd>{reply.context.selectedCellId ?? "No cell context"}</dd>
                  </div>
                </dl>
                {reply.evidence.map((source, index) => (
                  <div className="analyst-source" key={index}>
                    <strong>{source.label}</strong>
                    <code>{source.sourcePath}</code>
                    <span>Fields: {source.fields.join(", ")}</span>
                  </div>
                ))}
                <h5>Full prepared response</h5>
                {reply.paragraphs.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
                {reply.canonicalEvidence.length > 0 && (
                  <>
                    <h5>Canonical evidence</h5>
                    <ul>
                      {reply.canonicalEvidence.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </>
                )}
                {reply.visual.kind === "targets" && (
                  <>
                    <h5>Exact saved target records</h5>
                    {reply.visual.targets.map((target) => (
                      <div
                        key={target.cell_id}
                        className="analyst-target-source"
                      >
                        <strong>
                          Rank {target.rank} · {target.cell_id}
                        </strong>
                        <dl className="analyst-message-context">
                          <div>
                            <dt>Centre (latitude, longitude)</dt>
                            <dd>
                              {target.latitude}, {target.longitude}
                            </dd>
                          </div>
                          <div>
                            <dt>E2 score / 100</dt>
                            <dd>{target.score}</dd>
                          </div>
                          <div>
                            <dt>Recorded-deposit distance</dt>
                            <dd>{target.nearest_known_deposit_km} km</dd>
                          </div>
                        </dl>
                        <p>{target.geological_reason}</p>
                      </div>
                    ))}
                  </>
                )}
                {reply.metadata.limitations.length > 0 && (
                  <>
                    <h5>Recorded project limitations</h5>
                    <ul>
                      {reply.metadata.limitations.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </>
                )}
              </details>
              <p className="analyst-source-note">
                This answer keeps its requested cell and data identity. Moving
                the map does not change it.
              </p>
            </section>
          </div>
        </details>
      </div>
    </article>
  );
}

export function AnalystPanel({
  adapter,
  meta,
  selection,
  targets,
  cellRequest,
  onSelectCell,
  onShowTargets,
  onClearHighlights,
  onOpenModel,
  active = true,
  session, liveStatus, onOpenSettings,
}: AnalystPanelProps) {
  const [messages, setMessages] = useState<DemoMessage[]>([]);
  const [liveMessages, setLiveMessages] = useState<LiveMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showExamples, setShowExamples] = useState(false);
  const [useSelection, setUseSelection] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  const chatEnabled = canChat(session, liveStatus, adapter.mode);
  const [pendingQuestion, setPendingQuestion] = useState<{ question: string; timestamp: string } | null>(null);
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 700px)").matches,
  );
  const counter = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const scrolling = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const examplesButton = useRef<HTMLButtonElement>(null);
  const examplesList = useRef<HTMLDivElement>(null);
  const examplesSurface = useRef<HTMLDivElement>(null);
  const pendingId = useRef(0);
  const consumedRequests = useRef(new Set<string>());
  const liveClient = useRef(createLiveAnalystClient(import.meta.env.VITE_API_BASE || "/api"));
  const effectiveSelection = useSelection ? selection : null;
  const identity = sourceIdentity(meta, adapter.mode);
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const activeIdentity = identityKey(identity);
  const previousIdentity = useRef(activeIdentity);
  function cancelRead() {
    controller.current?.abort();
    ++pendingId.current;
    setBusy(false);
    setPendingQuestion(null);
  }
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (previousIdentity.current === activeIdentity) return;
    previousIdentity.current = activeIdentity;
    cancelRead();
    setError("");
    setShowExamples(false);
    setAnnouncement(
      "Data source changed. Earlier answers retain their original source record.",
    );
  }, [activeIdentity]);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 700px)");
    const update = () => setMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  function closeExamples(returnFocus = true) {
    setShowExamples(false);
    if (returnFocus) examplesButton.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!active || !chatEnabled) setShowExamples(false);
  }, [active, chatEnabled]);
  useEffect(() => {
    if (!showExamples || mobile) return;
    examplesList.current
      ?.querySelector<HTMLButtonElement>("button")
      ?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !examplesSurface.current?.contains(event.target)
      )
        closeExamples();
    };
    const focusOutside = (event: FocusEvent) => {
      if (
        event.target instanceof Node &&
        !examplesSurface.current?.contains(event.target)
      )
        closeExamples(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", focusOutside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", focusOutside);
    };
  }, [showExamples, mobile]);
  useEffect(() => {
    const container = scrolling.current;
    const last = container?.querySelector<HTMLElement>(
      ".analyst-message:last-child",
    );
    if (container && last)
      container.scrollTop = Math.max(0, container.scrollTop + last.getBoundingClientRect().top - container.getBoundingClientRect().top - 12);
  }, [messages.length, liveMessages.length, pendingQuestion]);
  async function read(
    question: string,
    selected?: SelectedCellRequest,
    scenario?: ScenarioId,
  ) {
    if (!selected && !chatEnabled) { onOpenSettings(); return; }
    cancelRead();
    const timestamp = new Date().toISOString();
    setPendingQuestion({question, timestamp});
    const request = new AbortController();
    controller.current = request;
    const requestId = ++pendingId.current;
    const requestedIdentity = identityRef.current;
    setError("");
    setBusy(true);
    setShowExamples(false);
    setText("");
    if (selected) setUseSelection(true);
    if (selected)
      setMessages((previous) =>
        previous.filter((message) => message.reply.scenarioId !== "selected-cell"),
      );
    const frozenSelection = effectiveSelection
      ? structuredClone(effectiveSelection)
      : null;
    try {
      if (adapter.mode === "api" && !selected) {
        const liveRequestId = `${Date.now()}-${requestId}`;
        const context = frozenSelection ? {
          lat: frozenSelection.latitude, lon: frozenSelection.longitude,
          cell_id: frozenSelection.cell_id, model_version: frozenSelection.model_version,
        } : undefined;
        const result = await liveClient.current.ask(
          {
            question,
            scenario: scenario ? SCENARIO_INTENTS[scenario] : undefined,
            context,
            provider: session.provider,
            request_id: liveRequestId,
          },
          request.signal, requestHeaders(session),
        );
        if (
          result.focus_cells.some(
            (cell) =>
              cell.model_version &&
              cell.model_version !== requestedIdentity.modelVersion,
          )
        )
          throw new Error(
            "The analyst returned a different model identity. No map action was presented.",
          );
        if (
          request.signal.aborted ||
          requestId !== pendingId.current ||
          !sameSource(requestedIdentity, identityRef.current)
        )
          return;
        const messageId = ++counter.current;
        setLiveMessages((previous) => [
          ...previous,
          { id: messageId, question, timestamp, result, identity: requestedIdentity },
        ]);
        setAnnouncement(
          `Live analyst answer received from ${result.provider}.`,
        );
        return;
      }
      if (!selected) throw new Error("Select a cell in Inspect, or connect an answer provider.");
      const input = { adapter, meta, selection: effectiveSelection, targets };
      const [reply] = await Promise.all([
        resolveSelectedCell(selected, input, request.signal),
        wait(EXPLAIN_THINKING_MS),
      ]);
      if (
        request.signal.aborted ||
        requestId !== pendingId.current ||
        !sameSource(requestedIdentity, identityRef.current)
      )
        return;
      const messageId = ++counter.current;
      setMessages((previous) => [
        ...previous,
        { id: messageId, question, timestamp, reply },
      ]);
      setAnnouncement(
        `Cell evidence: ${reply.title}. ${reply.context.answeredCellId ?? reply.context.label}.`,
      );
    } catch (reason) {
      if (request.signal.aborted || requestId !== pendingId.current) return;
      if (!selected) setText(question);
      setError(
        reason instanceof Error
          ? reason.message
          : "The evidence could not be read.",
      );
    } finally {
      if (requestId === pendingId.current) { setBusy(false); setPendingQuestion(null); }
    }
  }
  useEffect(() => {
    if (!cellRequest || consumedRequests.current.has(cellRequest.requestId))
      return;
    consumedRequests.current.add(cellRequest.requestId);
    // Pass the explicit request directly: the previously cleared context is irrelevant.
    void read(`Explain this cell: ${cellRequest.cellId}`, cellRequest);
  }, [cellRequest]);
  function send(question: string, scenario?: ScenarioId) {
    if (busy) return;
    const clean = question.trim();
    if (!clean || clean.length > 600) {
      setError(
        !clean
          ? "Enter a question about project evidence."
          : "Keep the question to 600 characters or fewer.",
      );
      composer.current?.focus();
      return;
    }
    void read(clean, undefined, scenario);
  }
  function choose(id: ScenarioId) {
    closeExamples(false);
    composer.current?.focus({ preventScroll: true });
    send(getScenario(id).question, id);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    send(text);
  }
  function compatible(reply: DemoReply) {
    return sameSource(reply.context, identityRef.current);
  }
  function guardMap(reply: DemoReply, action: () => void) {
    if (!compatible(reply)) {
      setError(
        "This answer belongs to a different source or version. Ask again using the current data before locating it.",
      );
      return;
    }
    action();
  }
  function act(reply: DemoReply, action: DemoAction) {
    if (action.kind === "open-model") onOpenModel();
    else
      guardMap(reply, () => {
        if (action.kind === "select-cell")
          onSelectCell(
            action.latitude,
            action.longitude,
            action.place,
            action.cellId,
          );
        else onShowTargets(action.targets);
      });
  }
  function clearAnswers() {
    cancelRead();
    setMessages([]);
    setLiveMessages([]);
    setError("");
    setAnnouncement("Conversation cleared.");
    onClearHighlights();
  }
  const exampleItems = (
    <div
      className="analyst-all-examples"
      id="analyst-example-list"
      ref={examplesList}
      role="group"
      aria-label="Ten prepared questions"
    >
      <p>Choose a prepared question. No exact typing needed.</p>
      <ol>
        {SCENARIOS.map((scenario, index) => (
          <li key={scenario.id}>
            <button
              type="button"
              onClick={() => choose(scenario.id)}
              disabled={busy}
            >
              <span>{index + 1}</span>
              {scenario.question}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
  return (
    <section
      className="analyst-panel"
      aria-label="GeoMine Analyst"
      onKeyDown={(event) => {
        if (event.key === "Escape" && showExamples) {
          event.preventDefault();
          event.stopPropagation();
          closeExamples();
        }
      }}
    >
      <div className="analyst-disclosure product-analyst-header">
        <div className="analyst-header-title"><div><Icon name="chat" size={17}/><h2>Analyst</h2><span className="analyst-mode"><i className={`connection-dot ${chatEnabled ? 'is-ready' : ''}`}/>{chatEnabled ? 'AI enabled' : 'Evidence only'}</span></div><button type="button" className="icon-button" aria-label="Analyst settings" title="Configure answer provider" onClick={onOpenSettings}><Icon name="settings" size={19}/></button></div>
      </div>
      <div className="analyst-context-strip">
        <div className="analyst-context-chip">
          <Icon name="pin" size={14} />
          <span>Context</span>
          <strong>{effectiveSelection?.cell_id ?? "No cell context"}</strong>
        </div>
        {effectiveSelection ? (
          <div className="analyst-context-actions">
            <button type="button" disabled={busy} className="analyst-context-explain" onClick={() => {
              const current = effectiveSelection;
              void read(`Explain this cell: ${current.cell_id}`, {requestId: `analyst-${Date.now()}`, cellId: current.cell_id, latitude: current.latitude, longitude: current.longitude, identity: identityRef.current});
            }}><Icon name="chat" size={13}/>Explain</button>
            <button
              type="button"
              className="analyst-context-clear"
              aria-label="Clear analyst cell context; keep map selection"
              onClick={() => {
                setUseSelection(false);
                setAnnouncement(
                  "Question context cleared. Map selection is unchanged.",
                );
              }}
            >
              Clear
            </button>
          </div>
        ) : selection ? (
          <button
            type="button"
            className="analyst-context-use"
            onClick={() => setUseSelection(true)}
            aria-label={`Use map selection ${selection.cell_id} as question context`}
          >
            Use selection
          </button>
        ) : (
          <span className="analyst-context-hint">Optional</span>
        )}
      </div>
      <div
        className="analyst-scroll"
        ref={scrolling}
        tabIndex={0}
        aria-label="Conversation"
      >
        {!messages.length && !liveMessages.length && !busy && (
          <div className="analyst-welcome">
            <div className="analyst-welcome-icon"><Icon name="chat" size={25}/></div>
            <h3>Understand the evidence</h3>
            <p>{chatEnabled ? 'Ask about a cell, candidates or model validation. Answers are grounded in the project data.' : 'Explore a selected cell’s model score and geological evidence. Connect a provider to ask other questions.'}</p>
            {effectiveSelection && <button className="analyst-start-cell" type="button" onClick={() => {
              const current = effectiveSelection;
              void read(`Explain this cell: ${current.cell_id}`, {requestId: `analyst-${Date.now()}`, cellId: current.cell_id, latitude: current.latitude, longitude: current.longitude, identity: identityRef.current});
            }}><Icon name="crosshair" size={17}/> Explain selected cell <Icon name="chevron" size={15}/></button>}
            {chatEnabled ? <div className="analyst-suggestions">{INITIAL_SCENARIOS.map(id => <button type="button" key={id} onClick={() => choose(id)} disabled={busy}><span>{getScenario(id).label}</span><Icon name="chevron" size={15}/></button>)}</div> : null}
          </div>
        )}
        <div className="analyst-transcript" aria-live="polite">
          {[...liveMessages, ...messages].sort((a,b) => a.id - b.id).map(message => 'result' in message ? (
            <article className="analyst-message" key={message.id}>
              <QuestionBubble question={message.question} timestamp={message.timestamp}/>
              {!sameSource(message.identity, identityRef.current) && <p className="analyst-context-notice">Earlier data source · map actions disabled.</p>}
              <LiveAnalystEvidence result={message.result} status={liveStatus} onFocus={sameSource(message.identity, identityRef.current) ? (cell) => {
                if (cell.model_version && cell.model_version !== meta.selected_model.version) { setError('This answer belongs to a different model version.'); return; }
                onSelectCell(cell.lat, cell.lon, `Analyst focus · ${cell.cell_id ?? 'cell'}`, cell.cell_id);
              } : undefined}/>
            </article>
          ) : (
            <ReplyCard key={message.id} message={message} onAction={(action) => act(message.reply, action)} onSelectCell={(lat,lon,label,id) => guardMap(message.reply, () => onSelectCell(lat,lon,label,id))} active={active} currentCellId={selection?.cell_id ?? null} sourceCompatible={compatible(message.reply)}/>
          ))}
          {pendingQuestion && <article className="analyst-message"><QuestionBubble {...pendingQuestion}/></article>}
        </div>
        {busy && (
          <div className="analyst-reading" role="status" aria-live="polite">
            <div className="analyst-reading-status">
              <span className="spinner" aria-hidden="true" />
              <span>
                {pendingQuestion?.question.startsWith("Explain this cell")
                  ? "Preparing this cell’s explanation…"
                  : "Reading the requested project evidence…"}
              </span>
              <button
                type="button"
                onClick={() => {
                  cancelRead();
                  setAnnouncement("Data read cancelled.");
                }}
              >
                Cancel
              </button>
            </div>
            <div className="analyst-reading-loop" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>
      {chatEnabled ? <form className="analyst-composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="analyst-question">Ask about project evidence</label>
        <div>
          <textarea
            id="analyst-question"
            ref={composer}
            rows={1}
            value={text}
            maxLength={601}
            placeholder="Ask about project evidence…"
            onChange={(event) => {
              setText(event.target.value);
              if (error) setError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && !busy) {
                event.preventDefault();
                send(text);
              }
            }}
            aria-describedby={
              error ? "analyst-composer-error" : "analyst-composer-help"
            }
          />
          <button type="submit" disabled={busy || !text.trim()} aria-label="Send question"><Icon name="send" size={19}/></button>
        </div>
        {error ? (
          <p
            className="analyst-form-error"
            id="analyst-composer-error"
            role="alert"
          >
            {error}
          </p>
        ) : (
          <p id="analyst-composer-help">
            Project evidence only · Enter to send · Shift+Enter for a new line
          </p>
        )}
      </form> : <div className="analyst-locked-composer"><div><strong>Enable conversational questions</strong><span>Use a hosted key or an installed local model.</span></div><button className="button secondary" onClick={onOpenSettings}>Set up <Icon name="chevron" size={14}/></button>{error && <p role="alert" className="analyst-form-error">{error}</p>}</div>}
      <div className="analyst-example-footer" ref={examplesSurface}>
        {chatEnabled && <button
          type="button"
          ref={examplesButton}
          onClick={() => setShowExamples((value) => !value)}
          aria-expanded={showExamples}
          aria-controls="analyst-example-list"
          aria-haspopup={mobile ? "dialog" : undefined}
        >
          Example questions
          <Icon name={showExamples ? "close" : "chevron"} size={14} />
        </button>}
        {(messages.length > 0 || liveMessages.length > 0) && (
          <button type="button" onClick={clearAnswers}>
            Clear conversation
          </button>
        )}
        {showExamples && !mobile && (
          <div className="analyst-example-popover">
            <div className="analyst-example-title">
              <strong>Prepared questions</strong>
              <button
                type="button"
                aria-label="Close examples"
                onClick={() => closeExamples()}
              >
                <Icon name="close" size={17} />
              </button>
            </div>
            {exampleItems}
          </div>
        )}
      </div>
      <AccessibleDialog
        open={showExamples && mobile}
        onClose={() => closeExamples()}
        labelledBy="analyst-mobile-examples-title"
        className="analyst-examples-dialog"
      >
        <header className="inspect-dialog-heading">
          <div>
            <h2 id="analyst-mobile-examples-title">Prepared questions</h2>
            <p>Ten bounded examples from project evidence.</p>
          </div>
          <button
            type="button"
            className="button secondary"
            onClick={() => closeExamples()}
            aria-label="Close examples"
          >
            <Icon name="close" size={18} />
            Close
          </button>
        </header>
        <div className="inspect-dialog-body">{mobile && exampleItems}</div>
      </AccessibleDialog>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </section>
  );
}
