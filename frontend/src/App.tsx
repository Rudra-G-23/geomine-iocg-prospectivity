import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import type View from "ol/View.js";
import { classifyComponents, deriveLowestGrid, FULL_RANGE, requireAlignedGrid, visibleInRange, isRangeActive } from "./analysis/mapEvidence";
import type { LowestGrid, ValueRange } from "./analysis/mapEvidence";
import { LayerPicker, LowestLegend, RangeSummary, ScalarLegend, layerLabel } from "./analysis/MapAnalysisControls";
import { MineralGuide } from "./analysis/MineralGuide";
import { guideLayer, nextGuideStep, GUIDE_STEP_MS } from "./analysis/guideState";
import { CandidateComparison, CandidateTray } from "./analysis/CandidateComparison";
import { MAX_PINNED_CANDIDATES, toggleCandidatePin } from "./analysis/candidateEvidence";
import { createAdapter, isCancelled } from "./data";
import type {
  Bounds,
  Component,
  DataMode,
  Explanation,
  GridDataset,
  Layer,
  Metadata,
  PointCollection,
  Target,
} from "./data/types";
import { COMPONENTS } from "./data/types";
import { COMPONENT_INFO } from "./data/glossary";
import { MapView } from "./map/MapView";
import type {
  DepositSelection,
  MapCamera,
  MapFocus,
  MapRestoreRequest,
} from "./map/MapView";
import { ScaleTour } from "./components/ScaleTour";
import { chooseTourCell, ownsTour, tourValue } from "./interactions/scaleTour";
import { sourceIdentity, sameSource } from "./interactions/dataIdentity";
import type { SourceIdentity } from "./interactions/dataIdentity";
import type { SelectedCellRequest } from "./analyst/selectedCell";
import { formatEvidenceValue } from "./components/evidence-format";
import { MapOptions } from "./components/MapOptions";
import { SearchDialog } from "./components/SearchDialog";
import {
  buildLocalSearchIndex,
  modelledCellAt,
  parseCoordinates,
} from "./search/localSearch";
import type { SearchKind, SearchResult } from "./search/localSearch";
import {
  loadDisplayPreferences,
  saveDisplayPreferences,
} from "./map/displayPreferences";
import {
  scaleGradient,
  ZERO_COLOR,
  MISSING_COLOR,
  SCALE_OPACITY,
} from "./map/scales";
import { fetchJson } from "./data/http";
import { BrandMark, Icon } from "./components/Icon";
import type { IconName } from "./components/Icon";
import { CellDetails } from "./components/CellDetails";
import { GuidePage, ModelPage } from "./components/ModelGuide";
import { AnalystPanel } from "./components/AnalystPanel";
import { ProductSettings } from "./components/ProductSettings";
import type { SettingsSection } from "./components/ProductSettings";
import { createLiveAnalystClient } from "./analyst/liveClient";
import type { AnalystStatus } from "./analyst/liveClient";
import { DEFAULT_SESSION } from "./analyst/session";
import { InfoPopover } from "./components/InfoPopover";
import "./styles/app.css";
import "./styles/search.css";
import "./styles/product.css";
import "./styles/map-analysis.css";
import "./styles/review-analysis.css";

const LAYER_ITEMS: {
  id: Layer;
  label: string;
  icon: IconName;
  description: string;
}[] = [
  {
    id: "score",
    label: "Prospectivity",
    icon: "layers",
    description: "Stored E2 geological evidence · 0–100",
  },
  ...COMPONENTS.map((id) => ({
    id,
    label: COMPONENT_INFO[id].label,
    icon: id,
    description: COMPONENT_INFO[id].description + " · 0–1",
  })),
];
const EMPTY_CATEGORIES = [] as const;
const EMPTY_POINTS: PointCollection = {
  type: "FeatureCollection",
  features: [],
};
type Page = "explore" | "model" | "guide";
type Panel = "inspect" | "targets" | "analyst";
type Workspace = "explore" | "compare" | "explain";
type GuideReturn = { workspace: Exclude<Workspace,"explain">; panel: Panel; layer: Layer; categorical: boolean; range: ValueRange };
type GuideSession = { cellId: string; identity: SourceIdentity; step: number };
type TourSnapshot = {
  selection: Explanation | null;
  place: string;
  record: DepositSelection | null;
  error: string;
  layer: Layer;
  panel: Panel;
  camera: MapCamera | null;
  targets: Target[];
};
type ActiveTour = {
  id: number;
  identity: SourceIdentity;
  step: 1 | 2 | 3;
  cellId: string | null;
  original: TourSnapshot;
};
const PANELS: Panel[] = ["inspect", "targets", "analyst"];
const initialPage = (): Page =>
  location.hash.startsWith("#model")
    ? "model"
    : location.hash.startsWith("#guide")
      ? "guide"
      : "explore";
const errText = (error: unknown) =>
  error instanceof Error ? error.message : String(error);
function targetReason(target: Target) {
  const { category, weakest } = classifyComponents(target.components);
  if (category === "missing") return "Read available inputs";
  return "Lowest: " + weakest.map(component => COMPONENT_INFO[component].label).join(" / ");
}
function exportTargets(rows: Target[]) {
  const header = [
    "rank",
    "cell_id",
    "longitude",
    "latitude",
    "E2_score",
    "percentile",
    "nearest_coordinate_valid_workbook_deposit_km",
  ];
  const csv = [
    header.join(","),
    ...rows.map((target) =>
      [
        target.rank,
        target.cell_id,
        target.longitude,
        target.latitude,
        target.score,
        target.percentile,
        target.nearest_known_deposit_km,
      ].join(","),
    ),
  ].join("\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "geomine-candidates.csv";
  link.click();
  URL.revokeObjectURL(url);
}
function TargetsPanel({
  meta,
  targets,
  loading,
  error,
  bounds,
  selectedId,
  onSelect,
  onInspect,
  onFit,
  onRefresh,
  pinnedRows, onTogglePin, onClearPins, onReviewPins,
}: {
  pinnedRows: Target[];
  onTogglePin: (id: string) => void;
  onClearPins: () => void;
  onReviewPins: () => void;
  meta: Metadata | null;
  targets: Target[];
  loading: boolean;
  error: string;
  bounds: Bounds | null;
  selectedId?: string;
  onSelect: (target: Target) => void;
  onInspect: () => void;
  onFit: (targets: Target[]) => void;
  onRefresh: (
    n: number,
    distance: number,
    spacing: number,
    bbox?: Bounds,
  ) => void;
}) {
  const saved = meta?.capabilities.targetMode !== "dynamic";
  const [inView, setInView] = useState(false),
    [n, setN] = useState(20),
    [distance, setDistance] = useState(10),
    [spacing, setSpacing] = useState(20),
    [formError, setFormError] = useState(""),
    [requested, setRequested] = useState({ distance: 10, spacing: 20 });
  const list = useMemo(
    () =>
      inView && bounds
        ? targets.filter(
            (target) =>
              target.longitude >= bounds[0] &&
              target.longitude <= bounds[2] &&
              target.latitude >= bounds[1] &&
              target.latitude <= bounds[3],
          )
        : targets,
    [targets, inView, bounds],
  );
  function apply(event: FormEvent) {
    event.preventDefault();
    if (
      !Number.isFinite(n) ||
      n < 1 ||
      n > 500 ||
      !Number.isInteger(n) ||
      !Number.isFinite(distance) ||
      distance < 0 ||
      !Number.isFinite(spacing) ||
      spacing <= 0
    ) {
      setFormError(
        "Use 1–500 targets, a nonnegative distance and spacing greater than zero.",
      );
      return;
    }
    setFormError("");
    setRequested({ distance, spacing });
    onRefresh(n, distance, spacing, inView && bounds ? bounds : undefined);
  }
  return (
    <div className="targets-panel">
      <div className="target-intro">
        <div className="panel-heading">
          <h2>Candidates</h2>
          <span className="count-label">{targets.length} cells</span>
          <InfoPopover label="Explain candidate distance and spacing rules"><strong>How candidates are selected</strong><p>Exclusion distance is the minimum distance from coordinate-valid workbook deposit records across commodities, not only the visible IOCG markers. Spacing is the minimum distance between shortlisted cell centres. The rules reduce clustering and proximity to known records; they do not establish economic viability or discovery probability.</p></InfoPopover>
        </div>
        <p className="target-description">
          High-ranking cells selected for further assessment using distance and
          spacing rules.
        </p>
        <p className="target-rule">
          {saved
            ? "Saved run · at least " +
              (meta?.saved_target_rule?.min_km_from_known ?? 10) +
              " km from recorded deposits · at least " +
              (meta?.saved_target_rule?.spacing_km ?? 20) +
              " km apart"
            : "Local API · latest requested: " +
              requested.distance +
              " km exclusion · " +
              requested.spacing +
              " km spacing"}
        </p>
        <details className="target-source-note">
          <summary>
            <Icon name="info" size={14} />
            {saved ? "Saved run and distance source" : "Target filters"}
            <Icon name="chevron" size={14} />
          </summary>
          <div>
            <p>
              Distances use{" "}
              {meta?.saved_target_rule?.source_deposit_count?.toLocaleString() ??
                "all"}{" "}
              coordinate-valid workbook deposits across commodities. They are
              separate from the visible IOCG markers.
            </p>
            {saved ? (
              <p>
                Dynamic filtering is not enabled in this preview. These are the
                verified saved candidates, with their original ranks and
                distances.
              </p>
            ) : (
              <form onSubmit={apply}>
                <div className="target-fields">
                  <label>
                    Exclusion (km)
                    <input
                      type="number"
                      value={distance}
                      min="0"
                      step="any"
                      onChange={(event) =>
                        setDistance(Number(event.target.value))
                      }
                    />
                  </label>
                  <label>
                    Spacing (km)
                    <input
                      type="number"
                      value={spacing}
                      min="0.000001"
                      step="any"
                      onChange={(event) =>
                        setSpacing(Number(event.target.value))
                      }
                    />
                  </label>
                  <label>
                    Maximum cells
                    <input
                      type="number"
                      value={n}
                      min="1"
                      max="500"
                      onChange={(event) => setN(Number(event.target.value))}
                    />
                  </label>
                </div>
                {formError && (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                )}
                <button className="button primary" disabled={loading}>
                  Apply filters
                </button>
              </form>
            )}
          </div>
        </details>
        <div className="target-list-tools">
          <label className="checkbox-row">
            <input
              type="checkbox"
              disabled={!bounds}
              checked={inView}
              onChange={(event) => setInView(event.target.checked)}
            />
            <span>
              {saved ? "Saved candidates in view" : "Candidates in view"}
            </span>
          </label>
          <button
            className="text-button"
            onClick={() => exportTargets(list)}
            disabled={!list.length}
          >
            Export CSV
          </button>
        </div>
        <div className="target-overview-actions">
          <button
            type="button"
            className="text-button candidate-fit-button"
            disabled={!list.length || loading}
            onClick={() => onFit(list)}
          >
            <Icon name="map" size={15} />
            Show {list.length} on map
          </button>
        </div>
        <CandidateTray rows={pinnedRows} onRemove={onTogglePin} onClear={onClearPins} onReview={onReviewPins}/>
        <div className="target-column-labels">
          <span>
            {list.length} {saved ? "saved" : "candidate"} cells
          </span>
          <span>E2 score</span>
          <span>Distance</span>
        </div>
      </div>
      {loading ? (
        <div className="loading-line padded">
          <span className="spinner" />
          Reading candidates…
        </div>
      ) : error ? (
        <div role="alert" className="notice warning padded">
          {error}
        </div>
      ) : !list.length ? (
        <div className="empty-targets">
          <Icon name="target" size={30} />
          <h3>No candidates in this view</h3>
          <p>
            {saved
              ? "Zoom out or clear the view filter to return to the saved list."
              : "No candidates meet these filters. Adjust the settings if appropriate."}
          </p>
        </div>
      ) : (
        <ol className="target-list">
          {list.map((target) => (
            <li
              key={target.cell_id}
              className={selectedId === target.cell_id ? "is-selected" : ""}
              data-target-cell={target.cell_id}
            >
              <button
                className="target-row"
                aria-pressed={selectedId === target.cell_id}
                onClick={() => onSelect(target)}
              >
                <span className="target-rank">
                  {String(target.rank).padStart(2, "0")}
                </span>
                <span className="target-main">
                  <strong>{target.cell_id}</strong>
                  <span>{targetReason(target)}</span>
                </span>
                <span className="target-score">{target.score.toFixed(1)}</span>
                <span className="target-distance">
                  {target.nearest_known_deposit_km.toFixed(1)}
                  <small>km</small>
                </span>
              </button>
              {selectedId === target.cell_id && (
                <div className="target-expanded">
                  <div>
                    <Icon name="pin" size={14} />
                    <span>
                      {Math.abs(target.latitude).toFixed(4)}°S ·{" "}
                      {target.longitude.toFixed(4)}°E
                    </span>
                    <strong>Selected</strong>
                  </div>
                  <p>
                    {target.geological_reason
                      .split(". ")
                      .slice(0, 1)
                      .join(". ")}
                    .
                  </p>
                  <div className="candidate-selected-actions"><button className="button secondary" onClick={onInspect}>Inspect evidence <Icon name="crosshair" size={15}/></button>
                  <button type="button" className="button secondary" aria-pressed={pinnedRows.some(row => row.cell_id === target.cell_id)} disabled={pinnedRows.length >= MAX_PINNED_CANDIDATES && !pinnedRows.some(row => row.cell_id === target.cell_id)} onClick={() => onTogglePin(target.cell_id)}>{pinnedRows.some(row => row.cell_id === target.cell_id) ? "Unpin" : "Pin to compare"}</button></div>
                  {pinnedRows.length >= MAX_PINNED_CANDIDATES && !pinnedRows.some(row => row.cell_id === target.cell_id) && <p className="guide-caption">Remove a pinned candidate to add another.</p>}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      <p className="target-footnote">
        {inView
          ? saved
            ? "Filtered saved entries keep their original ranks; this is not regional reranking."
            : "View filtering preserves the ranks from the latest API result."
          : "Choose a row to locate it, then inspect its evidence."}
      </p>
    </div>
  );
}
export default function App() {
  const bootStart = useRef(performance.now());
  const [readyMs, setReadyMs] = useState<number | null>(null),
    [page, setPage] = useState<Page>(initialPage);
  const mode: DataMode =
    import.meta.env.VITE_DATA_MODE === "snapshot" ? "snapshot" : "api";
  const adapter = useMemo(
    () =>
      createAdapter(
        mode,
        mode === "api" ? import.meta.env.VITE_API_BASE : undefined,
      ),
    [mode],
  );
  const [meta, setMeta] = useState<Metadata | null>(null),
    [grid, setGrid] = useState<GridDataset | null>(null),
    [deposits, setDeposits] = useState<PointCollection>(EMPTY_POINTS),
    [positiveCells, setPositiveCells] = useState<PointCollection>(EMPTY_POINTS),
    [targets, setTargets] = useState<Target[]>([]);
  const [layer, setLayer] = useState<Layer>("score"),
    [loadedLayer, setLoadedLayer] = useState<Layer>("score"),
    [loading, setLoading] = useState(true),
    [layerLoading, setLayerLoading] = useState(false),
    [loadError, setLoadError] = useState(""),
    [layerError, setLayerError] = useState(""),
    [targetLoading, setTargetLoading] = useState(false),
    [targetError, setTargetError] = useState("");
  const [towns, setTowns] = useState<PointCollection>(EMPTY_POINTS);
  const [townsUnavailable, setTownsUnavailable] = useState(false);
  const [preferences, setPreferences] = useState(loadDisplayPreferences);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [workspace, setWorkspace] = useState<Workspace>("explore");
  const [guideSession, setGuideSession] = useState<GuideSession | null>(null);
  const [guidePlaying, setGuidePlaying] = useState(false);
  const guideReturn = useRef<GuideReturn | null>(null);
  const [guideReducedMotion, setGuideReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [candidateReviewOpen, setCandidateReviewOpen] = useState(false);
  const pinnedRows = useMemo(() => pinnedIds.map(id => targets.find(row => row.cell_id === id)).filter((row): row is Target => !!row), [pinnedIds, targets]);
  const [rightLayer, setRightLayer] = useState<Layer>("deposition");
  const [rightGrid, setRightGrid] = useState<GridDataset | null>(null);
  const [compareError, setCompareError] = useState("");
  const [compareRenderError, setCompareRenderError] = useState("");
  const [primaryView, setPrimaryView] = useState<View | null>(null);
  const [range, setRange] = useState<ValueRange>(FULL_RANGE);
  const [lowestActive, setLowestActive] = useState(false);
  const [lowestResult, setLowestResult] = useState<LowestGrid | null>(null);
  const [lowestError, setLowestError] = useState("");
  const [analysisRetry, setAnalysisRetry] = useState(0);
  const [recordPoint, setRecordPoint] = useState<DepositSelection | null>(null);
  const currentGrid = useRef<GridDataset | null>(null);
  const currentMeta = useRef<Metadata | null>(null);
  currentGrid.current = grid;
  currentMeta.current = meta;
  const [selection, setSelection] = useState<Explanation | null>(null),
    [selectionLoading, setSelectionLoading] = useState(false),
    [selectionError, setSelectionError] = useState(""),
    [selectedPlace, setSelectedPlace] = useState("");
  const [showDeposits, setShowDeposits] = useState(true),
    [showPositives, setShowPositives] = useState(false),
    [panel, setPanel] = useState<Panel>("inspect");
  const [focus, setFocus] = useState<MapFocus>();
  const [restoreView, setRestoreView] = useState<MapRestoreRequest | null>(
    null,
  );
  const camera = useRef<MapCamera | null>(null);
  const cameraIntent = useRef(0);
  const tourTrigger = useRef<HTMLButtonElement>(null);
  const [cellRequest, setCellRequest] = useState<SelectedCellRequest | null>(
    null,
  );
  const cellRequestId = useRef(0);
  const [detailResetKey, setDetailResetKey] = useState(0);
  const [tour, setTour] = useState<ActiveTour | null>(null);
  const currentTour = useRef<ActiveTour | null>(null);
  const tourCounter = useRef(0);
  const cancelTourRef = useRef<(restore?: boolean) => void>(() => {});
  const [highlightedTargets, setHighlightedTargets] = useState<Target[]>([]),
    [targetFitRequest, setTargetFitRequest] = useState(0);
  const [bounds, setBounds] = useState<Bounds | null>(null),
    [mapReady, setMapReady] = useState(false),
    [mapError, setMapError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false),
    [sourceOpen, setSourceOpen] = useState(false),
    [reload, setReload] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>("analyst");
  const [analystSession, setAnalystSession] = useState(DEFAULT_SESSION);
  const [analystStatus, setAnalystStatus] = useState<AnalystStatus | null>(null);
  const [statusRefreshing, setStatusRefreshing] = useState(false);
  const providerClient = useMemo(() => createLiveAnalystClient(import.meta.env.VITE_API_BASE || "/api"), []);
  const statusRequest = useRef<AbortController | null>(null);
  const providerTouched = useRef(false);
  const refreshAnalyst = useCallback(() => {
    statusRequest.current?.abort();
    if (mode !== "api") { setAnalystStatus(null); setStatusRefreshing(false); return; }
    const request = new AbortController();
    statusRequest.current = request;
    setStatusRefreshing(true);
    void providerClient.status(request.signal).then(status => {
      if (request.signal.aborted) return;
      setAnalystStatus(status);
      if (!providerTouched.current) setAnalystSession(previous => ({ ...previous, provider: status.configured_provider }));
    }).catch(() => { if (!request.signal.aborted) setAnalystStatus(null); }).finally(() => { if (!request.signal.aborted) setStatusRefreshing(false); });
  }, [mode, providerClient]);
  useEffect(() => { refreshAnalyst(); return () => statusRequest.current?.abort(); }, [refreshAnalyst, reload]);
  function openSettings(section: SettingsSection = "analyst") {
    cancelTour(false);
    setSettingsSection(section);
    setSettingsOpen(true);
    refreshAnalyst();
  }
  const selectionController = useRef<AbortController | null>(null),
    selectionId = useRef(0),
    targetsController = useRef<AbortController | null>(null),
    sourceRef = useRef<HTMLDialogElement>(null);
  const cancelTour = useCallback(
    (restore = false) => {
      const previous = currentTour.current;
      if (!previous) return;
      currentTour.current = null;
      setTour(null);
      selectionController.current?.abort();
      ++selectionId.current;
      setSelectionLoading(false);
      if (
        restore &&
        currentMeta.current &&
        sameSource(previous.identity, sourceIdentity(currentMeta.current, mode))
      ) {
        const original = previous.original;
        setSelection(original.selection);
        setSelectedPlace(original.place);
        setRecordPoint(original.record);
        setSelectionError(original.error);
        setLayer(original.layer);
        setPanel(original.panel);
        setHighlightedTargets(original.targets);
        setFocus(undefined);
        if (original.camera)
          setRestoreView({
            ...original.camera,
            key: `tour-restore-${previous.id}`,
          });
      }
    },
    [mode],
  );
  cancelTourRef.current = cancelTour;
  const navigate = useCallback((next: Page) => {
    cancelTourRef.current(false);
    setPage(next);
    history.replaceState(
      null,
      "",
      next === "explore" ? "#explore" : `#${next}`,
    );
  }, []);
  useEffect(() => {
    const changed = () => {
      cancelTourRef.current(false);
      setPage(initialPage());
    };
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  const select = useCallback(
    async (
      lat: number,
      lon: number,
      cellId?: string,
      place = "",
      pan = true,
      openInspector = true,
      pointKind?: SearchKind,
      interaction?: { tourOwner?: number; focusMode?: "analyst-local" },
    ): Promise<Explanation | null> => {
      if (interaction?.tourOwner === undefined) cancelTourRef.current(false);
      else if (
        !currentMeta.current ||
        !ownsTour(
          currentTour.current,
          interaction.tourOwner,
          sourceIdentity(currentMeta.current, mode),
        )
      )
        return null;
      setRestoreView(null);
      const requestedCameraIntent = cameraIntent.current;
      selectionController.current?.abort();
      const controller = new AbortController();
      selectionController.current = controller;
      const requestId = ++selectionId.current;
      setSelection(null);
      setSelectionError("");
      setSelectionLoading(true);
      setSelectedPlace(place);
      setRecordPoint(
        pointKind === "deposit"
          ? { latitude: lat, longitude: lon, name: place, cellId }
          : null,
      );
      setHighlightedTargets([]);
      if (openInspector) setPanel("inspect");
      try {
        const activeGrid = currentGrid.current,
          activeMeta = currentMeta.current;
        if (!activeGrid || !activeMeta)
          throw new Error(
            "The current data is still loading. Try this location again shortly.",
          );
        const supported = modelledCellAt(activeGrid, activeMeta, lat, lon);
        if (!supported) {
          setSelectionError(
            (place ? place + ": " : "") +
              "Outside model support. There is no modelled cell or score at this location.",
          );
          if (
            pan &&
            requestedCameraIntent === cameraIntent.current &&
            Math.abs(lat) < 85.0511
          )
            setFocus({
              latitude: lat,
              longitude: lon,
              zoom: 8,
              key: requestId,
            });
          return null;
        }
        if (cellId && cellId !== supported.id)
          throw new Error(
            "This record and its containing grid cell disagree. No score has been displayed.",
          );
        const [cell, explanation] = await Promise.all([
          adapter.lookup(lat, lon, controller.signal),
          adapter.explain(lat, lon, controller.signal),
        ]);
        if (requestId !== selectionId.current || controller.signal.aborted)
          return null;
        if (
          !currentMeta.current ||
          !sameSource(
            sourceIdentity(activeMeta, mode),
            sourceIdentity(currentMeta.current, mode),
          )
        )
          return null;
        if (
          interaction?.tourOwner !== undefined &&
          !ownsTour(
            currentTour.current,
            interaction.tourOwner,
            sourceIdentity(activeMeta, mode),
          )
        )
          return null;
        if (
          cell.cell_id !== supported.id ||
          cell.model_version !== activeMeta.selected_model.version ||
          cell.cell_id !== explanation.cell_id ||
          (cellId && cell.cell_id !== cellId) ||
          cell.model_version !== explanation.model_version ||
          Math.abs(cell.score - explanation.score) > 1e-9
        )
          throw new Error(
            "The selected polygon and containing-cell response disagree. No stale result has been displayed.",
          );
        setSelection(explanation);
        if (pan && requestedCameraIntent === cameraIntent.current)
          setFocus({
            longitude:
              pointKind === "deposit" || pointKind === "place"
                ? lon
                : explanation.longitude,
            latitude:
              pointKind === "deposit" || pointKind === "place"
                ? lat
                : explanation.latitude,
            zoom: interaction?.focusMode ? undefined : 8,
            mode: interaction?.focusMode,
            key: requestId,
          });
        return explanation;
      } catch (error) {
        if (requestId !== selectionId.current || isCancelled(error))
          return null;
        setSelection(null);
        setSelectionError(errText(error));
        return null;
      } finally {
        if (requestId === selectionId.current) setSelectionLoading(false);
      }
    },
    [adapter, mode],
  );
  useEffect(() => {
    const controller = new AbortController();
    cancelTourRef.current(false);
    setLoading(true);
    setLoadError("");
    setMapReady(false);
    setRightGrid(null);
    setLowestResult(null);
    setPinnedIds([]);
    setCandidateReviewOpen(false);
    setGuidePlaying(false);
    setGuideSession(null);
    (async () => {
      try {
        const metadata = await adapter.getMeta(controller.signal);
        if (controller.signal.aborted) return;
        setMeta(metadata);
        const [nextGrid, nextDeposits, positives, nextTargets] =
          await Promise.all([
            adapter.getGrid("score", controller.signal),
            adapter.getDeposits(controller.signal),
            adapter.getPositiveCells(controller.signal),
            adapter.getTargets(undefined, controller.signal),
          ]);
        if (controller.signal.aborted) return;
        currentGrid.current = nextGrid;
        currentMeta.current = metadata;
        setGrid(nextGrid);
        setDeposits(nextDeposits);
        setPositiveCells(positives);
        setTargets(nextTargets);
        if (!metadata.counts) {
          const ids = new Set(nextGrid.cells.map((cell) => cell.id));
          const covered = nextDeposits.features.filter((feature) =>
            ids.has(String(feature.properties.cell_id)),
          ).length;
          setMeta({
            ...metadata,
            counts: {
              cells: nextGrid.cells.length,
              zero_score_cells: nextGrid.values.filter((value) => value === 0)
                .length,
              nonzero_score_cells: nextGrid.values.filter(
                (value) => value !== null && value > 0,
              ).length,
              known_iocg_records: nextDeposits.features.length,
              covered_iocg_records: covered,
              positive_cells: positives.features.length,
              saved_targets:
                metadata.capabilities.targetMode === "saved"
                  ? nextTargets.length
                  : 0,
            },
          });
        }
        setLayer("score");
        setLoadedLayer("score");
        setLoading(false);
        const query = new URLSearchParams(location.search);
        const linkedId = query.get("cell");
        const linkedCell = linkedId
          ? nextGrid.cells.find((cell) => cell.id === linkedId)
          : undefined;
        if (linkedCell)
          void select(
            linkedCell.latitude,
            linkedCell.longitude,
            linkedCell.id,
            "",
            true,
          );
        else if (query.has("lat") || query.has("lon")) {
          try {
            const point = parseCoordinates(
              query.get("lat") ?? "",
              query.get("lon") ?? "",
            );
            void select(
              point.latitude,
              point.longitude,
              undefined,
              "Linked coordinates",
            );
          } catch (error) {
            setSelectionError(errText(error));
          }
        } else if (linkedId)
          setSelectionError(
            "This linked cell is not in the current served grid.",
          );
      } catch (error) {
        if (isCancelled(error)) return;
        setLoadError(errText(error));
        setLoading(false);
      }
    })();
    return () => {
      controller.abort();
      selectionController.current?.abort();
      targetsController.current?.abort();
    };
  }, [adapter, reload, select]);
  useEffect(() => {
    if (loading) return;
    const controller = new AbortController();
    setLayerLoading(true);
    setLayerError("");
    adapter
      .getGrid(layer, controller.signal)
      .then((nextGrid) => {
        if (controller.signal.aborted) return;
        setGrid(nextGrid);
        setLoadedLayer(layer);
        setLayerLoading(false);
      })
      .catch((error) => {
        if (!controller.signal.aborted && !isCancelled(error)) {
          setLayerError(errText(error));
          setLayerLoading(false);
        }
      });
    return () => controller.abort();
  }, [adapter, layer, loading, analysisRetry]);
  // Only load the second map while Compare is open. Adapter caches reuse the
  // validated geometry; no new model run or per-cell requests are necessary.
  useEffect(() => {
    if (workspace !== "compare" || loading || !grid) return;
    const controller = new AbortController();
    setCompareError("");
    setCompareRenderError("");
    void adapter.getGrid(rightLayer, controller.signal).then(next => {
      if (controller.signal.aborted) return;
      requireAlignedGrid(grid, next);
      setRightGrid(next);
    }).catch(error => {
      if (!controller.signal.aborted && !isCancelled(error)) setCompareError(errText(error));
    });
    return () => controller.abort();
  }, [adapter, workspace, rightLayer, loading, grid, analysisRetry]);
  // The four grids are already exposed by both adapters. Read serially to
  // avoid simultaneous geometry construction on a small laptop.
  useEffect(() => {
    if (!lowestActive || workspace !== "explore" || loading || !grid) return;
    const controller = new AbortController();
    setLowestError("");
    void (async () => {
      const components = {} as Record<Component, GridDataset>;
      for (const component of COMPONENTS) {
        components[component] = await adapter.getGrid(component, controller.signal);
        if (controller.signal.aborted) return;
      }
      const result = deriveLowestGrid(grid, components);
      if (!controller.signal.aborted) setLowestResult(result);
    })().catch(error => {
      if (!controller.signal.aborted && !isCancelled(error)) setLowestError(errText(error));
    });
    return () => controller.abort();
  }, [adapter, lowestActive, workspace, loading, grid, analysisRetry]);
  useEffect(() => {
    const controller = new AbortController();
    fetchJson<PointCollection>(
      import.meta.env.BASE_URL + "basemap/towns.geojson",
      controller.signal,
    )
      .then((next) => {
        setTowns(next);
        setTownsUnavailable(false);
      })
      .catch((error) => {
        if (!isCancelled(error)) setTownsUnavailable(true);
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    saveDisplayPreferences(preferences);
  }, [preferences]);
  useEffect(() => {
    if (searchOpen || sourceOpen || settingsOpen || page !== "explore") setOptionsOpen(false);
  }, [searchOpen, sourceOpen, settingsOpen, page]);
  const searchData = useMemo(() => {
    if (!grid || !meta) return { index: null, error: "" };
    try {
      return {
        index: buildLocalSearchIndex(
          grid,
          meta,
          mode,
          deposits,
          targets,
          towns,
        ),
        error: "",
      };
    } catch (error) {
      return { index: null, error: errText(error) };
    }
  }, [grid, meta, mode, deposits, targets, towns]);
  const openSearch = useCallback(() => {
    cancelTourRef.current(false);
    setDetailResetKey((value) => value + 1);
    setOptionsOpen(false);
    setSearchOpen(true);
  }, []);
  function chooseLocation(result: SearchResult) {
    if (
      result.modelVersion !== meta?.selected_model.version ||
      result.sourceMode !== mode
    ) {
      setSelection(null);
      setSelectionError(
        "The data source changed. Search again in the current version.",
      );
      return;
    }
    setSearchOpen(false);
    navigate("explore");
    void select(
      result.latitude,
      result.longitude,
      result.supported ? result.cellId : undefined,
      result.label,
      true,
      true,
      result.kind,
    );
  }
  useEffect(() => {
    const dialog = sourceRef.current;
    if (sourceOpen && !dialog?.open) dialog?.showModal();
    else if (!sourceOpen && dialog?.open) dialog.close();
  }, [sourceOpen]);
  const bookmark = useCallback(
    (name: string, lat: number, lon: number) => {
      setSearchOpen(false);
      navigate("explore");
      void select(lat, lon, undefined, name, true, true, "review");
    },
    [navigate, select],
  );
  async function refreshTargets(
    n: number,
    distance: number,
    spacing: number,
    bbox?: Bounds,
  ) {
    targetsController.current?.abort();
    const controller = new AbortController();
    targetsController.current = controller;
    setTargetLoading(true);
    setTargetError("");
    setPinnedIds([]);
    setCandidateReviewOpen(false);
    setTargets([]);
    try {
      const next = await adapter.getTargets(
        { n, min_km_from_known: distance, spacing_km: spacing, bbox },
        controller.signal,
      );
      if (!controller.signal.aborted) setTargets(next);
    } catch (error) {
      if (!isCancelled(error)) setTargetError(errText(error));
    } finally {
      if (!controller.signal.aborted) setTargetLoading(false);
    }
  }
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => { setGuideReducedMotion(media.matches); if (media.matches) setGuidePlaying(false); };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!guideSession) return;
    if (!selection || !meta || selection.cell_id !== guideSession.cellId || !sameSource(guideSession.identity, sourceIdentity(meta, mode))) {
      setGuideSession(null);
      setGuidePlaying(false);
      if (guideReturn.current) {
        setLayer(guideReturn.current.layer);
        setRange(guideReturn.current.range);
      }
    }
  }, [guideSession, selection, meta, mode]);
  useEffect(() => {
    if (workspace !== "explain" || page !== "explore" || settingsOpen || searchOpen || sourceOpen || layerError || mapError || guideReducedMotion) setGuidePlaying(false);
  }, [workspace, page, settingsOpen, searchOpen, sourceOpen, layerError, mapError, guideReducedMotion]);
  useEffect(() => {
    if (!guidePlaying || !guideSession || workspace !== "explain" || page !== "explore" || settingsOpen || searchOpen || sourceOpen || layerError || mapError || guideReducedMotion || layerLoading || layer !== loadedLayer || guideLayer(guideSession.step) !== loadedLayer || !mapReady) return;
    const next = nextGuideStep(guideSession.step);
    if (next === null) { setGuidePlaying(false); return; }
    const timer = window.setTimeout(() => { setGuideSession(previous => previous && previous.cellId === guideSession.cellId && previous.step === guideSession.step ? {...previous,step:next} : previous); setLayer(guideLayer(next)); }, GUIDE_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [guidePlaying, guideSession, workspace, page, settingsOpen, searchOpen, sourceOpen, layerError, mapError, guideReducedMotion, layerLoading, layer, loadedLayer, mapReady]);
  const onSelect = useCallback(
    (lat: number, lon: number, id?: string) => {
      void select(lat, lon, id, "", false);
    },
    [select],
  );
  const onMapReady = useCallback(() => {
    setMapReady(true);
    setMapError("");
    setReadyMs(Math.round(performance.now() - bootStart.current));
  }, []);
  const onMapError = useCallback((message: string) => setMapError(message), []);
  const clearHighlights = useCallback(() => {
    cancelTourRef.current(false);
    setHighlightedTargets([]);
  }, []);
  function activatePanel(next: Panel) {
    cancelTour(false);
    setDetailResetKey((value) => value + 1);
    setPanel(next);
  }
  function explainSelectedCell() {
    if (
      !selection ||
      !meta ||
      selection.model_version !== meta.selected_model.version ||
      selectionLoading
    )
      return;
    cancelTour(false);
    setDetailResetKey((value) => value + 1);
    setCellRequest({
      requestId: `selected-${++cellRequestId.current}`,
      cellId: selection.cell_id,
      latitude: selection.latitude,
      longitude: selection.longitude,
      identity: sourceIdentity(meta, mode),
    });
    setPanel("analyst");
  }
  const onViewStateChange = useCallback((next: MapCamera) => {
    camera.current = next;
  }, []);
  const onUserMapInteraction = useCallback(() => {
    ++cameraIntent.current;
    setGuidePlaying(false);
    cancelTourRef.current(false);
  }, []);
  function closeTour(restore: boolean) {
    cancelTour(restore);
    requestAnimationFrame(() =>
      tourTrigger.current?.focus({ preventScroll: true }),
    );
  }
  function launchTour() {
    if (!meta || !grid || loading || layerLoading || selectionLoading) return;
    const session: ActiveTour = {
      id: ++tourCounter.current,
      identity: sourceIdentity(meta, mode),
      step: 1,
      cellId: null,
      original: {
        selection,
        place: selectedPlace,
        record: recordPoint,
        error: selectionError,
        layer,
        panel,
        camera: camera.current
          ? {
              center: [...camera.current.center],
              resolution: camera.current.resolution,
            }
          : null,
        targets: [...highlightedTargets],
      },
    };
    currentTour.current = session;
    setTour(session);
    setSearchOpen(false);
    setOptionsOpen(false);
    setDetailResetKey((value) => value + 1);
  }
  function nextTourStep() {
    const session = currentTour.current;
    if (
      !session ||
      !meta ||
      !grid ||
      !ownsTour(session, session.id, sourceIdentity(meta, mode))
    )
      return;
    if (session.step === 1) {
      const cell = chooseTourCell(grid, meta, selection);
      const next: ActiveTour = {
        ...session,
        step: 2,
        cellId: cell?.id ?? null,
      };
      currentTour.current = next;
      setTour(next);
      if (!cell) {
        setSelectionError(
          "No modelled cell is available for this walkthrough.",
        );
        return;
      }
      setPanel("inspect");
      if (
        selection?.cell_id === cell.id &&
        selection.model_version === meta.selected_model.version
      )
        return;
      void select(
        cell.latitude,
        cell.longitude,
        cell.id,
        "Walkthrough cell",
        false,
        true,
        undefined,
        { tourOwner: session.id },
      );
    } else if (
      session.step === 2 &&
      selection?.cell_id === session.cellId &&
      !selectionLoading
    ) {
      const next: ActiveTour = { ...session, step: 3 };
      currentTour.current = next;
      setTour(next);
    }
  }
  function backTourStep() {
    const session = currentTour.current;
    if (!session || session.step === 1) return;
    const next: ActiveTour = { ...session, step: session.step === 3 ? 2 : 1 };
    currentTour.current = next;
    setTour(next);
  }
  useEffect(() => {
    if (
      currentTour.current &&
      (!meta ||
        !sameSource(currentTour.current.identity, sourceIdentity(meta, mode)))
    )
      cancelTour(false);
  }, [meta, mode, cancelTour]);
  const tourData =
    tour && selection?.cell_id === tour.cellId ? selection : null;
  const legendTourValue =
    tour?.step === 3 && tourData ? tourValue(tourData, loadedLayer) : null;
  function switchPanel(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = PANELS.indexOf(panel);
    const next =
      event.key === "Home"
        ? PANELS[0]
        : event.key === "End"
          ? PANELS[2]
          : PANELS[(index + (event.key === "ArrowRight" ? 1 : 2)) % 3];
    activatePanel(next);
    document.getElementById(`${next}-tab`)?.focus();
  }
  const layerItem = LAYER_ITEMS.find((item) => item.id === loadedLayer)!;
  const comparing = workspace === "compare";
  const categorical = !comparing && lowestActive;
  const currentLowest = !lowestError && lowestResult?.base.geometry === grid?.geometry ? lowestResult : null;
  const renderRight = rightGrid && rightGrid.geometry === grid?.geometry ? rightGrid : null;
  const currentRight = !compareError && renderRight?.layer === rightLayer ? renderRight : null;
  const visibleCount = useMemo(() => grid?.values.reduce<number>((count, value) => count + Number(visibleInRange(value, loadedLayer, range)), 0), [grid, loadedLayer, range]);
  const explaining = workspace === "explain";
  function leaveGuide(keep: boolean, destination?: Exclude<Workspace,"explain">) {
    const previous = guideReturn.current;
    guideReturn.current = null;
    setGuideSession(null);
    setGuidePlaying(false);
    const next = destination ?? previous?.workspace ?? "explore";
    setWorkspace(next);
    setPanel(previous?.panel ?? "inspect");
    if (previous) {
      if (!keep) setLayer(previous.layer);
      setRange(previous.range);
      setLowestActive(!keep && next === "explore" && previous.categorical);
      if (next === "compare" && (keep ? layer : previous.layer) === rightLayer) setRightLayer((keep ? layer : previous.layer) === "deposition" ? "source" : "deposition");
    }
  }
  function activateWorkspace(next: Workspace) {
    if (next === "explain" && workspace === "explain") { navigate("explore"); return; }
    // Capture the actual prior map before entering the guided workflow. The guide
    // changes only display layers, never coordinates or the scientific selection.
    navigate("explore");
    setOptionsOpen(false);
    if (workspace === "explain") { leaveGuide(false, next as Exclude<Workspace,"explain">); return; }
    if (next === "explain") {
      guideReturn.current = { workspace, panel, layer, categorical: lowestActive, range };
      setGuideSession(null);
      setGuidePlaying(false);
      setLowestActive(false);
      setRange(FULL_RANGE);
      setPanel("inspect");
    }
    setWorkspace(next);
    if (next === "compare") {
      setLowestActive(false);
      if (layer === rightLayer) setRightLayer(layer === "deposition" ? "source" : "deposition");
    }
  }
  function startGuide() {
    if (!selection || !meta || selectionLoading || selection.model_version !== "phase-b3-v1" || meta.selected_model.version !== selection.model_version) return;
    setGuideSession({ cellId: selection.cell_id, identity: sourceIdentity(meta, mode), step: 0 });
    setGuidePlaying(false);
    // A previous guide may have been invalidated and restored the exit filter.
    // Every guide run starts from an unfiltered map; the captured exit state stays intact.
    setLowestActive(false);
    setRange(FULL_RANGE);
    setLayer(guideLayer(0));
  }
  function changeGuideStep(step: number) {
    if (!guideSession || layerLoading) return;
    setGuidePlaying(false);
    setGuideSession({...guideSession,step});
    setLayer(guideLayer(step));
  }
  function togglePin(id: string) {
    if (!targets.some(row => row.cell_id === id && row.model_version === meta?.selected_model.version)) return;
    setPinnedIds(previous => toggleCandidatePin(previous,id));
  }
  function locateComparedCandidate(target: Target) {
    setCandidateReviewOpen(false);
    void select(target.latitude,target.longitude,target.cell_id,`Candidate ${String(target.rank).padStart(2,"0")}`,true,true);
  }
  function pickLayer(next: Layer | "lowest") {
    cancelTour(false);
    if (next === "lowest") setLowestActive(true);
    else { setLowestActive(false); setLayer(next); }
  }
  return (
    <div
      className="app-shell"
      data-ui-build="product-v6-p34"
      data-map-ready-ms={readyMs ?? undefined}
    >
      <a
        className="skip-link"
        href={
          page === "explore"
            ? "#main"
            : page === "model"
              ? "#model-main"
              : "#guide-main"
        }
      >
        Skip to content
      </a>
      <header className="app-header">
        <button
          className="brand"
          onClick={() => activateWorkspace("explore")}
          aria-label="GeoMine Explorer home"
        >
          <BrandMark />
          <span>
            GeoMine<span className="brand-light">Explorer</span>
          </span>
        </button>
        <div className="header-study">
          Tennant Creek–Mount Isa<span>IOCG exploration</span>
        </div>
        <nav className="main-nav" aria-label="Main navigation">
          <button
            aria-current={page === "explore" && workspace === "explore" ? "page" : undefined}
            onClick={() => activateWorkspace("explore")}
          >
            <Icon name="map" size={16} />
            Explore
          </button>
          <button aria-current={page === "explore" && comparing ? "page" : undefined} onClick={() => activateWorkspace("compare")} disabled={loading || !!loadError}>
            <Icon name="grid" size={16}/> Compare
          </button>
          <button aria-current={page === "explore" && explaining ? "page" : undefined} onClick={() => activateWorkspace("explain")} disabled={loading || !!loadError}>
            <Icon name="book" size={16}/> Explain
          </button>
        </nav>
        <div className="header-utilities">
          <button type="button" className="header-utility" title="Settings · AI providers, model and data" aria-label="Open settings" onClick={() => openSettings("analyst")}><Icon name="settings" size={19}/><span>Settings</span></button>
          <button type="button" className="header-utility" title="Info · help, project repository and limitations" aria-label="Project information" onClick={() => openSettings("about")}><Icon name="info" size={19}/><span>Info</span></button>
        </div>
      </header>
      {loadError ? (
        <main id="main" className="load-failure">
          <Icon name="warning" size={32} />
          <h1>
            {mode === "api"
              ? "Local API is unavailable"
              : "The snapshot could not be loaded"}
          </h1>
          <p role="alert">{loadError}</p>
          <p>
            {mode === "api"
              ? "Check that GeoMine is running and its data preparation finished, then retry the connection."
              : "This saved view requires a complete exported snapshot. Follow the setup guide to prepare it, then reload."}
          </p>
          <button
            className="button primary"
            onClick={() => setReload((value) => value + 1)}
          >
            Retry connection
          </button>
        </main>
      ) : (
        <>
          <main
            id="main"
            tabIndex={-1}
            className="explore-page"
            hidden={page !== "explore"}
          >
            <section
              className={`explorer-frame${panel === "analyst" && !explaining ? " analyst-active" : ""}${explaining ? " is-explaining" : ""}`}
              aria-label="Geological exploration workspace"
            >
              <div className="map-column">
                <div className="layer-toolbar">
                  {explaining ? <div className="linked-map-title"><Icon name="book" size={17}/><strong>{guideSession ? `Step ${guideSession.step+1} · ${layerLabel(guideLayer(guideSession.step))}` : "Guided explanation"}</strong></div> : comparing ? <div className="linked-map-title"><Icon name="grid" size={17}/><strong>Linked maps</strong><span>Same location and scale</span></div> :
                    <LayerPicker label="Map layer" value={categorical ? "lowest" : layer} allowLowest onChange={pickLayer} disabled={loading}/>}
                  <div className="map-toolbar-actions">
                    <button
                      className="toolbar-search"
                      onClick={openSearch}
                      title="Find a location"
                      aria-label="Find a location"
                    >
                      <Icon name="search" size={17} />
                      <span>Find a location</span>
                    </button>
                    <MapOptions
                      range={range}
                      onRange={setRange}
                      categorical={categorical}
                      rangeLocked={explaining}
                      open={optionsOpen}
                      onOpenChange={(open) => {
                        if (open) {
                          cancelTour(false);
                          setDetailResetKey((value) => value + 1);
                        }
                        setOptionsOpen(open);
                      }}
                      palette={preferences.palette}
                      background={preferences.background}
                      onPalette={(palette) =>
                        setPreferences((value) => ({ ...value, palette }))
                      }
                      onBackground={(background) =>
                        setPreferences((value) => ({ ...value, background }))
                      }
                      showDeposits={showDeposits}
                      showPositives={showPositives}
                      depositCount={deposits.features.length}
                      positiveCount={positiveCells.features.length}
                      onDeposits={setShowDeposits}
                      onPositives={setShowPositives}
                      onInformation={() => setSourceOpen(true)}
                    />
                  </div>
                </div>
                <div className={`map-stage analysis-map-stage${comparing ? " is-comparing" : ""}`} aria-label={comparing ? "Linked comparison maps" : "Interactive map"}>
                  <div className="analysis-map-pane">
                    {comparing && <div className="compare-pane-header"><span className="pane-tag">A</span><LayerPicker label="Left layer" value={layer} onChange={pickLayer} disabled={loading}/></div>}
                    <div className="analysis-map-canvas">
                  {grid && (
                    <MapView
                      grid={grid}
                      layer={loadedLayer}
                      mapLabel={comparing ? "Left comparison map" : "Interactive geological prospectivity map"}
                      onViewAvailable={setPrimaryView}
                      range={categorical ? FULL_RANGE : range}
                      lowestCategories={categorical ? currentLowest?.categories ?? EMPTY_CATEGORIES : undefined}
                      deposits={deposits}
                      positiveCells={positiveCells}
                      selectedId={selection?.cell_id}
                      focus={focus}
                      restoreView={restoreView}
                      onViewStateChange={onViewStateChange}
                      onUserInteraction={onUserMapInteraction}
                      highlightTargets={highlightedTargets}
                      targetFitRequest={targetFitRequest}
                      showDeposits={showDeposits}
                      showPositiveCells={showPositives}
                      onSelect={onSelect}
                      onDepositSelect={(point) => {
                        void select(
                          point.latitude,
                          point.longitude,
                          point.cellId,
                          point.name,
                          false,
                          true,
                          "deposit",
                        );
                      }}
                      palette={preferences.palette}
                      background={preferences.background}
                      onBoundsChange={setBounds}
                      onReady={onMapReady}
                      onError={onMapError}
                    />
                  )}
                  {(loading || (!mapReady && !mapError && grid)) && (
                    <div className="map-loading">
                      <span className="spinner" />
                      <strong>
                        {loading
                          ? "Loading the geological grid"
                          : "Drawing the regional map"}
                      </strong>
                      <span>All modelled cells · stored E2 results</span>
                    </div>
                  )}
                  {layerLoading && !categorical && (
                    <div className="layer-loading" role="status">
                      <span className="spinner" />
                      Loading{" "}
                      {LAYER_ITEMS.find((item) => item.id === layer)?.label}…
                    </div>
                  )}
                  {layerError && !categorical && (
                    <div className="map-message" role="alert">
                      Layer unavailable: {layerError}
                    </div>
                  )}
                  {categorical && !currentLowest && <div className="analysis-layer-status" role={lowestError ? "alert" : "status"}>
                    {lowestError ? <><strong>Lowest component unavailable</strong><p>{lowestError}</p><button className="button secondary" onClick={() => setAnalysisRetry(value => value + 1)}>Retry layer</button></> : <><span className="spinner"/><strong>Reading four component grids…</strong></>}
                  </div>}
                  {!categorical && !loading && !comparing && <RangeSummary range={range} onReset={() => setRange(FULL_RANGE)}/>}
                    </div>
                    {comparing && <ScalarLegend layer={loadedLayer} palette={preferences.palette} grid={grid} range={range} selection={selection}/>}
                  </div>
                  {comparing && <div className="analysis-map-pane compare-right">
                    <div className="compare-pane-header"><span className="pane-tag">B</span><LayerPicker label="Right layer" value={rightLayer} onChange={next => { if (next !== "lowest") setRightLayer(next); }} disabled={loading}/></div>
                    <div className="analysis-map-canvas">
                      {renderRight && primaryView && <MapView key={`right-${analysisRetry}`} grid={renderRight} layer={renderRight.layer} sharedView={primaryView} mapLabel="Right comparison map" range={range} deposits={deposits} positiveCells={positiveCells} selectedId={selection?.cell_id} highlightTargets={highlightedTargets} showDeposits={showDeposits} showPositiveCells={showPositives} onSelect={onSelect} onDepositSelect={point => { void select(point.latitude, point.longitude, point.cellId, point.name, false, true, "deposit"); }} onUserInteraction={onUserMapInteraction} palette={preferences.palette} background={preferences.background} onError={setCompareRenderError}/>}
                      {(!currentRight || !primaryView) && <div className="analysis-layer-status" role={compareError ? "alert" : "status"}>{compareError ? <><strong>Comparison layer unavailable</strong><p>{compareError}</p><button className="button secondary" onClick={() => setAnalysisRetry(value => value + 1)}>Retry layer</button></> : <><span className="spinner"/><strong>Reading {layerLabel(rightLayer)}…</strong></>}</div>}
                      {currentRight && compareRenderError && <div className="analysis-layer-status" role="alert"><strong>Comparison map unavailable</strong><p>{compareRenderError}</p><button className="button secondary" onClick={() => setAnalysisRetry(value => value + 1)}>Retry map</button></div>}
                    </div>
                    <ScalarLegend layer={rightLayer} palette={preferences.palette} grid={currentRight} range={range} selection={currentRight ? selection : null}/>
                  </div>}
                  {comparing && <div className="compare-footer"><span>Pan or zoom either map. Select a cell to inspect the same location on both.{loadedLayer === rightLayer ? " Both maps show the same layer; choose another to compare." : loadedLayer === "score" || rightLayer === "score" ? " E2 and components have different units." : " Both component scales are 0–1."}</span><RangeSummary range={range} onReset={() => setRange(FULL_RANGE)}/></div>}
                </div>
                {!loading && categorical && currentLowest && <div className="map-legend-wrap lowest-legend-wrap"><LowestLegend result={currentLowest} selection={selection}/></div>}
                {!loading && !comparing && !categorical && (
                  <div className="map-legend-wrap">
                    <div
                      className={`map-legend${tour ? " is-touring" : ""}`}
                      data-palette={preferences.palette}
                    >
                      <div className="legend-title">
                        <strong>{layerItem.label}</strong>
                        <span>
                          {loadedLayer === "score"
                            ? "E2 · 0–100"
                            : "Component · 0–1"}
                        </span>
                      </div>
                      <div
                        className="legend-ramp"
                        style={{
                          backgroundImage: scaleGradient(preferences.palette),
                          opacity: SCALE_OPACITY,
                        }}
                      >
                        {legendTourValue?.position !== null &&
                          legendTourValue?.position !== undefined && (
                            <span
                              className="legend-value-marker"
                              style={{
                                left: `${legendTourValue.position * 100}%`,
                              }}
                            />
                          )}
                      </div>
                      {legendTourValue && (
                        <p className="legend-tour-value">
                          {tourData?.cell_id}:{" "}
                          {legendTourValue.state === "missing"
                            ? "Missing"
                            : `${formatEvidenceValue(legendTourValue.value, loadedLayer === "score" ? 1 : 3)} · ${legendTourValue.state === "zero" ? "Zero response" : layerItem.label}`}
                        </p>
                      )}
                      <div className="legend-ticks">
                        <span>&gt;0</span>
                        <span>{loadedLayer === "score" ? "25" : "0.25"}</span>
                        <span>{loadedLayer === "score" ? "50" : "0.5"}</span>
                        <span>{loadedLayer === "score" ? "75" : "0.75"}</span>
                        <span>{loadedLayer === "score" ? "100" : "1"}</span>
                      </div>
                      <div className="legend-states">
                        <span>
                          <i
                            className="swatch zero"
                            style={{
                              background: ZERO_COLOR,
                              opacity: SCALE_OPACITY,
                            }}
                          />
                          Zero response
                        </span>
                        <span>
                          <i
                            className="swatch missing"
                            style={{
                              background: MISSING_COLOR,
                              opacity: SCALE_OPACITY,
                            }}
                          />
                          Missing
                        </span>
                      </div>
                      {isRangeActive(range) && <p className="legend-tour-value">{visibleCount?.toLocaleString()} of {grid?.cells.length.toLocaleString()} cells shown · whole grid</p>}
                      {!explaining && <button
                        className="legend-tour-trigger"
                        ref={tourTrigger}
                        type="button"
                        onClick={launchTour}
                        disabled={layerLoading || selectionLoading || !!tour || isRangeActive(range)}
                        aria-expanded={!!tour}
                      >
                        How to read this scale <Icon name="chevron" size={12} />
                      </button>}
                    </div>
                  </div>
                )}
                {tour && (
                  <ScaleTour
                    step={tour.step}
                    layer={loadedLayer}
                    data={tourData}
                    loading={selectionLoading}
                    error={selectionError}
                    onNext={nextTourStep}
                    onBack={backTourStep}
                    onClose={() => closeTour(true)}
                    onKeep={() => closeTour(false)}
                  />
                )}
              </div>
              <aside className="inspector" aria-label="Contextual information">
                {explaining && <MineralGuide data={selection} meta={meta} loading={selectionLoading || loading} error={selectionError} step={guideSession?.step ?? null} loadedLayer={loadedLayer} mapBusy={layerLoading || (!layerError && layer !== loadedLayer) || (!mapReady && !mapError)} mapError={layerError || mapError} playing={guidePlaying} reducedMotion={guideReducedMotion} onStart={startGuide} onStep={changeGuideStep} onPlay={() => setGuidePlaying(value => !value)} onLocate={openSearch} onRetry={() => setAnalysisRetry(value => value + 1)} onClose={() => leaveGuide(false)} onKeep={() => leaveGuide(true, "explore")}/>}
                <div
                  className="panel-tabs"
                  hidden={explaining}
                  role="tablist"
                  aria-label="Context panel"
                  onKeyDown={switchPanel}
                >
                  {PANELS.map((next) => (
                    <button
                      key={next}
                      id={`${next}-tab`}
                      role="tab"
                      aria-controls={`${next}-panel`}
                      aria-selected={panel === next}
                      tabIndex={panel === next ? 0 : -1}
                      onClick={() => activatePanel(next)}
                    >
                      <Icon
                        name={
                          next === "inspect"
                            ? "crosshair"
                            : next === "targets"
                              ? "target"
                              : "chat"
                        }
                        size={17}
                      />
                      {next === "inspect"
                        ? "Inspect"
                        : next === "targets"
                          ? "Candidates"
                          : "Analyst"}

                    </button>
                  ))}
                </div>
                <div
                  className="panel-content"
                  id="inspect-panel"
                  role="tabpanel"
                  aria-labelledby="inspect-tab"
                  hidden={explaining || panel !== "inspect"}
                >
                  {recordPoint && (
                    <section
                      className="record-context"
                      aria-label="Selected deposit record"
                    >
                      <p>
                        <strong>Known IOCG record</strong> ·{" "}
                        {Math.abs(recordPoint.latitude).toFixed(5)}°
                        {recordPoint.latitude < 0 ? "S" : "N"},{" "}
                        {Math.abs(recordPoint.longitude).toFixed(5)}°
                        {recordPoint.longitude < 0 ? "W" : "E"}
                      </p>
                      <p>
                        {selection
                          ? "Evidence below describes its containing 5 km cell."
                          : "The original record location is preserved."}
                      </p>
                    </section>
                  )}
                  <CellDetails
                    data={selection}
                    meta={meta}
                    loading={selectionLoading || loading}
                    error={selectionError}
                    place={selectedPlace}
                    onLocate={openSearch}
                    onAsk={explainSelectedCell}
                    onCandidates={() => activatePanel("targets")}
                    activeLayer={categorical ? "score" : loadedLayer}
                    mapContextLabel={categorical ? "Lowest component" : comparing ? `${layerLabel(loadedLayer)} / ${layerLabel(rightLayer)} (linked)` : undefined}
                    dataMode={mode}
                    onDetailOpen={() => cancelTour(false)}
                    detailResetKey={detailResetKey}
                  />
                </div>
                <div
                  className="panel-content"
                  id="targets-panel"
                  role="tabpanel"
                  aria-labelledby="targets-tab"
                  hidden={explaining || panel !== "targets"}
                >
                  <TargetsPanel
                    meta={meta}
                    targets={targets}
                    loading={targetLoading || loading}
                    error={targetError}
                    bounds={bounds}
                    selectedId={selection?.cell_id}
                    onSelect={(target) => {
                      void select(
                        target.latitude,
                        target.longitude,
                        target.cell_id,
                        "Candidate " + String(target.rank).padStart(2, "0"),
                        true,
                        false,
                      );
                    }}
                    onInspect={() => activatePanel("inspect")}
                    onFit={(next) => {
                      cancelTour(false);
                      setHighlightedTargets(next);
                      setTargetFitRequest((value) => value + 1);
                    }}
                    onRefresh={refreshTargets}
                    pinnedRows={pinnedRows}
                    onTogglePin={togglePin}
                    onClearPins={() => setPinnedIds([])}
                    onReviewPins={() => { if (pinnedRows.length >= 2) setCandidateReviewOpen(true); }}
                  />
                </div>
                <div
                  className="panel-content analyst-container"
                  id="analyst-panel"
                  role="tabpanel"
                  aria-labelledby="analyst-tab"
                  hidden={explaining || panel !== "analyst"}
                >
                  {meta && (
                    <AnalystPanel
                      session={analystSession}
                      liveStatus={analystStatus}
                      onOpenSettings={() => openSettings("analyst")}
                      adapter={adapter}
                      meta={meta}
                      selection={selection}
                      targets={targets}
                      cellRequest={cellRequest}
                      onSelectCell={(lat, lon, label, cellId) => {
                        navigate("explore");
                        void select(
                          lat,
                          lon,
                          cellId,
                          label ?? "Analyst example",
                          true,
                          false,
                          undefined,
                          { focusMode: "analyst-local" },
                        );
                      }}
                      onShowTargets={(next) => {
                        navigate("explore");
                        setHighlightedTargets(next);
                        setTargetFitRequest((value) => value + 1);
                      }}
                      onClearHighlights={clearHighlights}
                      onOpenModel={() => navigate("model")}
                      active={!explaining && panel === "analyst" && page === "explore"}
                    />
                  )}
                </div>
              </aside>
            </section>
          </main>
          <div className="content-view" hidden={page !== "model"}>
            {meta && (
              <ModelPage
                meta={meta}
                onExplore={() => navigate("explore")}
                onOpenSource={() => setSourceOpen(true)}
                selectedExplanation={selection}
                selectedLocation={selectedPlace}
              />
            )}
          </div>
          <div className="content-view" hidden={page !== "guide"}>
            <GuidePage
              onLocate={() => {
                navigate("explore");
                openSearch();
              }}
              onInspect={() => {
                navigate("explore");
                setPanel("inspect");
              }}
              onBookmark={bookmark}
              onTargets={() => {
                navigate("explore");
                setPanel("targets");
              }}
            />
          </div>
        </>
      )}
      <CandidateComparison open={candidateReviewOpen} rows={pinnedRows} meta={meta} adapter={adapter} onClose={() => setCandidateReviewOpen(false)} onLocate={locateComparedCandidate} onShowMap={rows => { setCandidateReviewOpen(false); cancelTour(false); setHighlightedTargets(rows); setTargetFitRequest(value => value + 1); }}/>
      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        index={searchData.index}
        loading={loading}
        error={searchData.error}
        townsUnavailable={townsUnavailable}
        onChoose={chooseLocation}
        onCoordinates={(latitude, longitude) => {
          setSearchOpen(false);
          navigate("explore");
          void select(latitude, longitude, undefined, "Coordinate search");
        }}
      />
      <ProductSettings open={settingsOpen} section={settingsSection} onSection={setSettingsSection} onClose={() => setSettingsOpen(false)} mode={mode} status={analystStatus} refreshing={statusRefreshing} onRefresh={refreshAnalyst} session={analystSession} onSession={(session) => { providerTouched.current = true; setAnalystSession(session); }} onModel={() => { setSettingsOpen(false); navigate("model"); }} onGuide={() => { setSettingsOpen(false); navigate("guide"); }} onSource={() => { setSettingsOpen(false); setSourceOpen(true); }} />
      <dialog
        ref={sourceRef}
        className="source-dialog"
        aria-labelledby="source-title"
        onCancel={() => setSourceOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setSourceOpen(false);
        }}
      >
        <div className="dialog-heading">
          <div>
            <span className="section-kicker">Data source</span>
            <h2 id="source-title">
              {mode === "snapshot"
                ? "Verified local snapshot"
                : "Local API connection"}
            </h2>
          </div>
          <button
            className="icon-button"
            aria-label="Close data details"
            onClick={() => setSourceOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>
        <dl className="source-definitions">
          <div>
            <dt>Interface</dt>
            <dd>GeoMine Explorer · Product refinement</dd>
          </div>
          <div>
            <dt>Selected model</dt>
            <dd>{meta?.selected_model.name ?? "Unavailable"}</dd>
          </div>
          <div>
            <dt>Model version</dt>
            <dd>
              <code>{meta?.selected_model.version ?? "Unavailable"}</code>
            </dd>
          </div>
          <div>
            <dt>Grid</dt>
            <dd>
              {meta?.cell_count.toLocaleString() ?? "—"} cells ·{" "}
              {(meta?.grid_resolution_m ?? 5000) / 1000} km ·{" "}
              {meta?.grid_crs ?? "EPSG:3577"}
            </dd>
          </div>
          <div>
            <dt>Source revision</dt>
            <dd>
              <code>
                {meta?.source_revision?.slice(0, 12) ?? "Local service"}
              </code>
            </dd>
          </div>
          {meta?.generated_at && (
            <div>
              <dt>Snapshot generated</dt>
              <dd>
                {new Date(meta.generated_at).toLocaleString("en-GB", {
                  timeZone: "UTC",
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                UTC
              </dd>
            </div>
          )}
        </dl>
        <p className="small muted">
          {mode === "snapshot"
            ? "The snapshot timestamp records an export, not a live update. The map displays stored scores."
            : "API errors remain visible. The application does not silently change data mode."}
        </p>
        <button
          className="button secondary full"
          onClick={() => {
            setSourceOpen(false);
            navigate("model");
          }}
        >
          Open model and data evidence
          <Icon name="data" size={17} />
        </button>
      </dialog>
    </div>
  );
}
