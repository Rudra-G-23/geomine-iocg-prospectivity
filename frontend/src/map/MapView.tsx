import { useEffect, useRef, useState } from "react";
import OlMap from "ol/Map.js";
import View from "ol/View.js";
import Feature from "ol/Feature.js";
import Geometry from "ol/geom/Geometry.js";
import Point from "ol/geom/Point.js";
import Polygon from "ol/geom/Polygon.js";
import LineStringGeometry from "ol/geom/LineString.js";
import MultiLineString from "ol/geom/MultiLineString.js";
import GeoJSON from "ol/format/GeoJSON.js";
import VectorLayer from "ol/layer/Vector.js";
import VectorSource from "ol/source/Vector.js";
import Style from "ol/style/Style.js";
import Fill from "ol/style/Fill.js";
import Stroke from "ol/style/Stroke.js";
import CircleStyle from "ol/style/Circle.js";
import Text from "ol/style/Text.js";
import Zoom from "ol/control/Zoom.js";
import ScaleLine from "ol/control/ScaleLine.js";
import Attribution from "ol/control/Attribution.js";
import { defaults as defaultInteractions } from "ol/interaction/defaults.js";
import { fromLonLat, toLonLat, transformExtent } from "ol/proj.js";
import { boundingExtent } from "ol/extent.js";
import { getUid } from "ol/util.js";
import type { FeatureCollection, LineString } from "geojson";
import "ol/ol.css";
import "./map.css";
import type {
  Bounds,
  GridDataset,
  Layer,
  PointCollection,
  Target,
} from "../data/types";
import { fetchJson } from "../data/http";
import { LOWEST_COLORS, visibleInRange } from "../analysis/mapEvidence";
import type { LowestCategory, ValueRange } from "../analysis/mapEvidence";
import {
  DEFAULT_BACKGROUND,
  DEFAULT_PALETTE,
  SCALE_OPACITY,
  scaleBucket,
  scaleColor,
  type BackgroundId,
  type PaletteId,
} from "./scales";
import {
  SCALE_LINE_MIN_WIDTH,
  analystLocalCamera,
  copyCamera,
  isMapInteractionKey,
  needsSelectionLocator,
  shortestProjectedEdge,
  validCamera,
  type MapCamera,
  type MapRestoreRequest,
} from "./viewActions";

export type { MapCamera, MapRestoreRequest } from "./viewActions";

export interface MapFocus {
  longitude: number;
  latitude: number;
  zoom?: number;
  key: number | string;
  mode?: "analyst-local";
}
export interface DepositSelection {
  latitude: number;
  longitude: number;
  name: string;
  cellId?: string;
  recordType?: string;
}
export interface MapViewProps {
  grid: GridDataset | null;
  layer: Layer;
  /** A second map shares the primary map's actual OpenLayers View. */
  sharedView?: View;
  onViewAvailable?: (view: View) => void;
  mapLabel?: string;
  range?: ValueRange;
  /** Undefined means scalar; an empty array means categorical data is pending. */
  lowestCategories?: readonly LowestCategory[];
  palette?: PaletteId;
  background?: BackgroundId;
  deposits: PointCollection | null;
  positiveCells?: PointCollection | null;
  selectedId?: string | null;
  focus?: MapFocus | null;
  highlightTargets?: Target[];
  targetFitRequest?: number;
  restoreView?: MapRestoreRequest | null;
  showDeposits: boolean;
  showPositiveCells: boolean;
  onSelect: (lat: number, lon: number, cellId?: string) => void;
  onDepositSelect?: (selection: DepositSelection) => void;
  onBoundsChange?: (bounds: Bounds) => void;
  onViewStateChange?: (state: MapCamera) => void;
  onUserInteraction?: () => void;
  onHover?: (point: { lat: number; lon: number }) => void;
  onReady?: () => void;
  onError?: (message: string) => void;
}
const CELL_OUTLINE_MIN_PX = 12;
const BACKGROUNDS = {
  light: {
    water: "#e9eef3",
    land: "#f7f8fa",
    coast: "#aab7c3",
    boundary: "#b3bec8",
    town: "#435362",
    point: "#71808c",
  },
  minimal: {
    water: "#f2f5f8",
    land: "#fbfcfd",
    coast: "#c4ced7",
    boundary: "#d2dae2",
    town: "#536372",
    point: "#8995a0",
  },
} as const;
const emptyPoints: PointCollection = {
  type: "FeatureCollection",
  features: [],
};
const geojson = new GeoJSON();
type MapVector = VectorLayer<VectorSource<Feature<Geometry>>>;
interface MapLayers {
  land: MapVector;
  gridLines: MapVector;
  coast: MapVector;
  boundaries: MapVector;
  towns: MapVector;
  cells: MapVector;
  selected: MapVector;
  deposits: MapVector;
  positives: MapVector;
  targets: MapVector;
}
function readFeatures(data: object): Feature<Geometry>[] {
  return geojson.readFeatures(data, {
    dataProjection: "EPSG:4326",
    featureProjection: "EPSG:3857",
  });
}
function graticule(): FeatureCollection<LineString> {
  const features: FeatureCollection<LineString>["features"] = [];
  for (let lon = 126; lon <= 148; lon += 2)
    features.push({
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [lon, -27],
          [lon, -7],
        ],
      },
    });
  for (let lat = -26; lat <= -8; lat += 2)
    features.push({
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [125, lat],
          [149, lat],
        ],
      },
    });
  return { type: "FeatureCollection", features };
}
export function MapView(props: MapViewProps) {
  const element = useRef<HTMLDivElement>(null);
  const mapRef = useRef<OlMap | null>(null);
  const layersRef = useRef<MapLayers | null>(null);
  const current = useRef(props);
  current.current = props;
  const geometry = useRef<GridDataset["geometry"] | null>(null);
  const fitted = useRef(false);
  const basemapLoaded = useRef(false);
  const reportedReady = useRef(false);
  const lastFocus = useRef<string | number | undefined>(undefined);
  const lastTargetFit = useRef<number | undefined>(undefined);
  const lastRestore = useRef<string | undefined>(undefined);
  const [mapInstanceId, setMapInstanceId] = useState("");
  const [moving, setMoving] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [layerRenderMs, setLayerRenderMs] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [failureDetail, setFailureDetail] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{
    name: string;
    x: number;
    y: number;
  } | null>(null);
  const [viewState, setViewState] = useState({
    center: "",
    zoom: "",
    bounds: "",
    projectedCenter: "",
    resolution: "",
    trueScale: "",
    locator: false,
    selectionPixels: "",
  });
  const [featureCount, setFeatureCount] = useState(0);

  useEffect(() => {
    if (!element.current) return;
    const abort = new AbortController();
    let removed = false;
    let map: OlMap;
    let removeInputListeners = () => {};
    // The measured preview browser disables WebGL. This is a single Canvas renderer,
    // not a second map running alongside another engine. All original polygons remain.
    try {
      if (!document.createElement("canvas").getContext("2d"))
        throw new Error("Canvas 2D is unavailable in this browser.");
      const styles = new Map<string, Style>();
      const projectedCellWidths = new WeakMap<object, number>();
      const cells = new VectorLayer({
        source: new VectorSource<Feature<Geometry>>(),
        zIndex: 10,
        opacity: SCALE_OPACITY,
        renderBuffer: 30,
        updateWhileAnimating: false,
        updateWhileInteracting: false,
        style: (feature, resolution) => {
          const index = Number(feature.getId());
          const value = current.current.grid?.values[index] ?? null;
          const palette = current.current.palette ?? DEFAULT_PALETTE;
          const categories = current.current.lowestCategories;
          const category = categories?.[index];
          if (categories ? !category : !visibleInRange(value, current.current.layer, current.current.range)) return undefined;
          const bucket = category ?? scaleBucket(value, current.current.layer);
          const shape = feature.getGeometry();
          let projectedWidth = shape
            ? projectedCellWidths.get(shape)
            : undefined;
          if (projectedWidth === undefined && shape instanceof Polygon) {
            projectedWidth = shortestProjectedEdge(shape.getCoordinates()[0]);
            projectedCellWidths.set(shape, projectedWidth);
          }
          // Resolution is map units per CSS pixel. Use the real projected edge,
          // not a fixed zoom or an assumed screen width for a 5 km grid square.
          const outlined =
            (projectedWidth ?? 0) / resolution >= CELL_OUTLINE_MIN_PX;
          const key = `${palette}:${category ? "lowest" : "scalar"}:${bucket}:${outlined}`;
          let style = styles.get(key);
          if (!style) {
            const color = category ? LOWEST_COLORS[category] : scaleColor(palette, value, current.current.layer);
            style = new Style({
              fill: new Fill({ color }),
              stroke: outlined
                ? new Stroke({ color: "rgba(38,58,80,.22)", width: 0.55 })
                : undefined,
            });
            styles.set(key, style);
          }
          return style;
        },
      });
      const selectionOutline = [
        new Style({ stroke: new Stroke({ color: "#ffffff", width: 5 }) }),
        new Style({ stroke: new Stroke({ color: "#172b3a", width: 2 }) }),
      ];
      const smallSelectionOutline = [
        new Style({ stroke: new Stroke({ color: "#ffffff", width: 3.5 }) }),
        new Style({ stroke: new Stroke({ color: "#172b3a", width: 1.4 }) }),
      ];
      const locatorGeometry = new MultiLineString([]);
      const locatorStyles = [
        new Style({
          geometry: locatorGeometry,
          stroke: new Stroke({
            color: "#ffffff",
            width: 4.5,
            lineCap: "round",
          }),
        }),
        new Style({
          geometry: locatorGeometry,
          stroke: new Stroke({
            color: "#172b3a",
            width: 1.5,
            lineCap: "round",
          }),
        }),
      ];
      const smallSelectionStyles = [...smallSelectionOutline, ...locatorStyles];
      const selected = new VectorLayer({
        source: new VectorSource<Feature<Geometry>>(),
        // A locator is a screen-space annotation. The exact shared cell polygon
        // remains unchanged, and deposit/positive/target symbols stay above it.
        zIndex: 20,
        updateWhileAnimating: true,
        updateWhileInteracting: true,
        style: (feature, resolution) => {
          const shape = feature.getGeometry();
          const edge =
            shape instanceof Polygon
              ? (projectedCellWidths.get(shape) ??
                shortestProjectedEdge(shape.getCoordinates()[0]))
              : 0;
          if (shape && edge) projectedCellWidths.set(shape, edge);
          const center = feature.get("locator_center") as
            [number, number] | undefined;
          if (!center || !needsSelectionLocator(edge, resolution))
            return selectionOutline;
          // Four open ticks locate a tiny cell without resembling a filled cell,
          // a record circle, or a numbered target. Offsets are CSS pixel lengths.
          locatorGeometry.setCoordinates([
            [
              [center[0] - 14 * resolution, center[1]],
              [center[0] - 9 * resolution, center[1]],
            ],
            [
              [center[0] + 9 * resolution, center[1]],
              [center[0] + 14 * resolution, center[1]],
            ],
            [
              [center[0], center[1] - 14 * resolution],
              [center[0], center[1] - 9 * resolution],
            ],
            [
              [center[0], center[1] + 9 * resolution],
              [center[0], center[1] + 14 * resolution],
            ],
          ]);
          return smallSelectionStyles;
        },
      });
      const targetStyles = new Map<number, Style[]>();
      const targets = new VectorLayer({
        source: new VectorSource<Feature<Geometry>>(),
        zIndex: 50,
        style: (feature) => {
          const rank = Number(feature.get("rank"));
          if (!targetStyles.has(rank)) {
            // Offset the numbered badges, not the data points. Short leaders keep
            // neighbouring saved targets readable at the one-time regional fit.
            const offset = rank % 2 === 0 ? 16 : -16;
            targetStyles.set(rank, [
              new Style({
                geometry: (target) => {
                  const coordinate = (
                    target.getGeometry() as Point
                  ).getCoordinates();
                  const resolution =
                    mapRef.current?.getView().getResolution() ?? 1;
                  return new LineStringGeometry([
                    coordinate,
                    [coordinate[0] + offset * resolution, coordinate[1]],
                  ]);
                },
                stroke: new Stroke({ color: "#2d507a", width: 1.5 }),
              }),
              new Style({
                image: new CircleStyle({
                  radius: 3,
                  fill: new Fill({ color: "#2d507a" }),
                  stroke: new Stroke({ color: "#ffffff", width: 1 }),
                }),
              }),
              new Style({
                image: new CircleStyle({
                  radius: 13,
                  displacement: [offset, 0],
                  fill: new Fill({ color: "#2d507a" }),
                  stroke: new Stroke({ color: "#ffffff", width: 2.5 }),
                }),
                text: new Text({
                  text: String(rank),
                  font: "700 13px system-ui, sans-serif",
                  fill: new Fill({ color: "#ffffff" }),
                  offsetX: offset,
                  offsetY: 0.5,
                }),
              }),
            ]);
          }
          return targetStyles.get(rank)!;
        },
      });
      const deposits = new VectorLayer({
        source: new VectorSource<Feature<Geometry>>(),
        zIndex: 40,
        style: new Style({
          image: new CircleStyle({
            radius: 5,
            fill: new Fill({ color: "#a3572c" }),
            stroke: new Stroke({ color: "#ffffff", width: 1.7 }),
          }),
        }),
      });
      const positives = new VectorLayer({
        source: new VectorSource<Feature<Geometry>>(),
        zIndex: 30,
        visible: false,
        style: new Style({
          image: new CircleStyle({
            radius: 7,
            fill: new Fill({ color: "rgba(0,0,0,0)" }),
            stroke: new Stroke({ color: "#304c69", width: 2 }),
          }),
        }),
      });
      const landSource = new VectorSource<Feature<Geometry>>({
        attributions:
          "Contains data from Geoscience Australia, licensed under CC BY 4.0. Basemap: Natural Earth, public domain.",
      });
      const coastSource = new VectorSource<Feature<Geometry>>();
      const boundariesSource = new VectorSource<Feature<Geometry>>();
      const townsSource = new VectorSource<Feature<Geometry>>();
      const townStyles = new Map<string, Style>();
      const initialBackground =
        BACKGROUNDS[current.current.background ?? DEFAULT_BACKGROUND];
      const land = new VectorLayer({
        source: landSource,
        zIndex: 0,
        style: new Style({ fill: new Fill({ color: initialBackground.land }) }),
      });
      const gridLines = new VectorLayer({
        source: new VectorSource({ features: readFeatures(graticule()) }),
        zIndex: 2,
        visible: (current.current.background ?? DEFAULT_BACKGROUND) === "light",
        style: new Style({
          stroke: new Stroke({ color: "rgba(164,179,192,.28)", width: 0.5 }),
        }),
      });
      const coast = new VectorLayer({
        source: coastSource,
        zIndex: 4,
        style: new Style({
          stroke: new Stroke({ color: initialBackground.coast, width: 0.9 }),
        }),
      });
      const boundaries = new VectorLayer({
        source: boundariesSource,
        zIndex: 6,
        style: new Style({
          stroke: new Stroke({
            color: initialBackground.boundary,
            width: 0.8,
            lineDash: [5, 4],
          }),
        }),
      });
      const towns = new VectorLayer({
        source: townsSource,
        // Labels remain above values, while record/positive symbols stay visible.
        zIndex: 25,
        declutter: true,
        style: (feature) => {
          const name = String(feature.get("name") || "");
          const background = current.current.background ?? DEFAULT_BACKGROUND;
          const preset = BACKGROUNDS[background];
          const key = `${background}:${name}`;
          let style = townStyles.get(key);
          if (!style) {
            style = new Style({
              image: new CircleStyle({
                radius: 2,
                fill: new Fill({ color: preset.point }),
                stroke: new Stroke({ color: "#ffffff", width: 1 }),
              }),
              text: new Text({
                text: name,
                font: "500 13px system-ui, sans-serif",
                textAlign: "left",
                offsetX: 7,
                fill: new Fill({ color: preset.town }),
                stroke: new Stroke({ color: "#ffffff", width: 3 }),
              }),
            });
            townStyles.set(key, style);
          }
          return style;
        },
      });
      map = new OlMap({
        target: element.current,
        layers: [
          land,
          gridLines,
          cells,
          coast,
          boundaries,
          selected,
          positives,
          deposits,
          towns,
          targets,
        ],
        view: current.current.sharedView ?? new View({
          center: fromLonLat([136.2, -18.3]),
          zoom: 5.25,
          minZoom: 3.4,
          maxZoom: 12,
          enableRotation: false,
          extent: transformExtent(
            [126, -26, 147, -8],
            "EPSG:4326",
            "EPSG:3857",
          ),
          showFullExtent: false,
        }),
        controls: [
          new Zoom({
            zoomInTipLabel: "Zoom in",
            zoomOutTipLabel: "Zoom out",
            duration: 0,
          }),
          new ScaleLine({ units: "metric", minWidth: SCALE_LINE_MIN_WIDTH }),
          new Attribution({ collapsible: false, collapsed: false }),
        ],
        interactions: defaultInteractions({
          altShiftDragRotate: false,
          pinchRotate: false,
          zoomDuration: 0,
        }),
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      });
      // OpenLayers labels its zoom buttons only with the visible +/− glyphs.
      // Give the real controls explicit accessible names for keyboard and test use.
      element.current
        .querySelector<HTMLButtonElement>(".ol-zoom-in")
        ?.setAttribute("aria-label", "Zoom in");
      element.current
        .querySelector<HTMLButtonElement>(".ol-zoom-out")
        ?.setAttribute("aria-label", "Zoom out");
      mapRef.current = map;
      current.current.onViewAvailable?.(map.getView());
      setMapInstanceId(getUid(map));
      layersRef.current = {
        land,
        gridLines,
        coast,
        boundaries,
        towns,
        cells,
        selected,
        deposits,
        positives,
        targets,
      };
      const publishView = (notify: boolean) => {
        if (removed) return;
        const view = map.getView();
        const center = view.getCenter();
        const resolution = view.getResolution();
        if (!center || resolution === undefined || !map.getSize()) return;
        const camera = copyCamera({
          center: [center[0], center[1]],
          resolution,
        });
        const box = transformExtent(
          view.calculateExtent(map.getSize()),
          view.getProjection(),
          "EPSG:4326",
        );
        const shape = selected.getSource()?.getFeatures()[0]?.getGeometry();
        const edge =
          shape instanceof Polygon
            ? (projectedCellWidths.get(shape) ??
              shortestProjectedEdge(shape.getCoordinates()[0]))
            : 0;
        const next = {
          center: toLonLat(center, view.getProjection())
            .map((value) => value.toFixed(6))
            .join(","),
          zoom: (view.getZoom() ?? 0).toFixed(4),
          bounds: box.map((value) => value.toFixed(6)).join(","),
          projectedCenter: camera.center.join(","),
          resolution: String(resolution),
          trueScale:
            element.current
              ?.querySelector(".ol-scale-line-inner")
              ?.textContent?.trim() ?? "",
          locator: needsSelectionLocator(edge, resolution),
          selectionPixels: edge ? (edge / resolution).toFixed(3) : "",
        };
        setViewState((previous) =>
          (Object.keys(next) as (keyof typeof next)[]).every(
            (key) => previous[key] === next[key],
          )
            ? previous
            : next,
        );
        if (notify) {
          current.current.onViewStateChange?.(camera);
          current.current.onBoundsChange?.(box as Bounds);
        }
      };
      // Only native input transfers view ownership to the user. Animations,
      // tutorial restoration and ResizeObserver updates do not enter this path.
      const inputTarget = element.current;
      const reportUserInput = (event: Event) => {
        if (!event.isTrusted) return;
        setTooltip(null);
        map.getView().cancelAnimations();
        current.current.onUserInteraction?.();
      };
      const reportKeyboardInput = (event: KeyboardEvent) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const activatesControl =
          event.target instanceof Element && !!event.target.closest("button");
        if (isMapInteractionKey(event.key, activatesControl))
          reportUserInput(event);
      };
      inputTarget.addEventListener("pointerdown", reportUserInput, true);
      inputTarget.addEventListener("wheel", reportUserInput, {
        capture: true,
        passive: true,
      });
      inputTarget.addEventListener("keydown", reportKeyboardInput, true);
      removeInputListeners = () => {
        inputTarget.removeEventListener("pointerdown", reportUserInput, true);
        inputTarget.removeEventListener("wheel", reportUserInput, true);
        inputTarget.removeEventListener("keydown", reportKeyboardInput, true);
      };
      setReady(true);
      const assetSources: [string, VectorSource<Feature<Geometry>>][] = [
        ["land.geojson", landSource],
        ["coastline.geojson", coastSource],
        ["boundaries.geojson", boundariesSource],
        ["towns.geojson", townsSource],
      ];
      Promise.allSettled(
        assetSources.map(async ([name, source]) => {
          const data = await fetchJson<object>(
            `./basemap/${name}`,
            abort.signal,
          );
          if (!removed) source.addFeatures(readFeatures(data));
        }),
      ).then((results) => {
        if (removed) return;
        if (results.some((result) => result.status === "rejected"))
          setWarning(
            "Some local basemap context could not be loaded. Model cells and coordinate lookup remain available.",
          );
        basemapLoaded.current = true;
        map.render();
      });
      map.on("rendercomplete", () => {
        publishView(false);
        if (
          !removed &&
          geometry.current &&
          basemapLoaded.current &&
          !reportedReady.current
        ) {
          reportedReady.current = true;
          setRendered(true);
          current.current.onReady?.();
          publishView(true);
        }
      });
      map.on("singleclick", (event) => {
        setTooltip(null);
        // A visible workbook record has priority over any coincident polygon or
        // positive-cell centroid. Identify the record at its original coordinates.
        const deposit = map.forEachFeatureAtPixel(
          event.pixel,
          (feature) => feature as Feature<Geometry>,
          { layerFilter: (layer) => layer === deposits, hitTolerance: 5 },
        );
        const record = deposit?.get("__geomine_deposit") as
          DepositSelection | undefined;
        if (record) {
          if (current.current.onDepositSelect)
            current.current.onDepositSelect({ ...record });
          else
            current.current.onSelect(
              record.latitude,
              record.longitude,
              record.cellId,
            );
          return;
        }
        const target = map.forEachFeatureAtPixel(
          event.pixel,
          (feature) => feature as Feature<Geometry>,
          {
            layerFilter: (layer) => layer === targets,
            hitTolerance: 4,
          },
        );
        if (target) {
          const record = current.current.highlightTargets?.find(
            (row) => row.cell_id === target.get("cell_id"),
          );
          if (record) {
            current.current.onSelect(
              record.latitude,
              record.longitude,
              record.cell_id,
            );
            return;
          }
        }
        const positive = map.forEachFeatureAtPixel(
          event.pixel,
          (feature) => feature as Feature<Geometry>,
          {
            layerFilter: (layer) => layer === positives,
            hitTolerance: 5,
          },
        );
        if (positive) {
          const point = positive.getGeometry();
          if (point instanceof Point) {
            const [lon, lat] = toLonLat(point.getCoordinates());
            current.current.onSelect(lat, lon);
            return;
          }
        }
        const feature = map.forEachFeatureAtPixel(
          event.pixel,
          (feature) => feature as Feature<Geometry>,
          { layerFilter: (layer) => layer === cells, hitTolerance: 0 },
        );
        if (feature && current.current.grid) {
          const cell = current.current.grid.cells[Number(feature.getId())];
          if (cell) {
            current.current.onSelect(cell.latitude, cell.longitude, cell.id);
            return;
          }
        }
        const [lon, lat] = toLonLat(event.coordinate);
        current.current.onSelect(lat, lon);
      });
      map.on("pointermove", (event) => {
        if (event.dragging || map.getView().getAnimating()) {
          setTooltip(null);
          return;
        }
        const [lon, lat] = toLonLat(event.coordinate);
        current.current.onHover?.({ lat, lon });
        const deposit = map.forEachFeatureAtPixel(
          event.pixel,
          (feature) => feature as Feature<Geometry>,
          { layerFilter: (layer) => layer === deposits, hitTolerance: 4 },
        );
        const hasCell =
          !!deposit ||
          map.hasFeatureAtPixel(event.pixel, {
            layerFilter: (layer) => layer === cells,
            hitTolerance: 0,
          });
        const target = map.getTargetElement();
        if (target) target.style.cursor = hasCell ? "pointer" : "";
        if (deposit)
          setTooltip({
            name: String(deposit.get("deposit_name") || "Known IOCG deposit"),
            x: event.pixel[0],
            y: event.pixel[1],
          });
        else setTooltip(null);
      });
      map.on("movestart", () => {
        setTooltip(null);
        setMoving(true);
      });
      map.on("pointerdrag", () => map.getView().cancelAnimations());
      map.on("moveend", () => {
        setTooltip(null);
        setMoving(false);
        publishView(true);
      });
      map.on("error", () => {
        const message =
          "A map rendering error occurred. Coordinate search and targets remain available.";
        setWarning(message);
        current.current.onError?.(message);
      });
    } catch (error) {
      removeInputListeners();
      const detail =
        error instanceof Error
          ? `${error.name}: ${error.message}`
          : String(error);
      const message =
        "The map could not start. Coordinate search, targets and cell evidence remain available.";
      console.error("GeoMine map initialization failed:", error);
      setFailure(message);
      setFailureDetail(detail);
      current.current.onError?.(message);
      return;
    }
    const resize = new ResizeObserver(() => {
      if (!removed) map.updateSize();
    });
    resize.observe(element.current);
    return () => {
      removed = true;
      abort.abort();
      resize.disconnect();
      removeInputListeners();
      map.setTarget(undefined);
      map.dispose();
      mapRef.current = null;
      layersRef.current = null;
      geometry.current = null;
      fitted.current = false;
      basemapLoaded.current = false;
      reportedReady.current = false;
    };
  }, []);

  useEffect(() => {
    // A hover label describes the current pointer hit, never persistent selection.
    setTooltip(null);
  }, [
    props.selectedId,
    props.focus?.key,
    props.targetFitRequest,
    props.restoreView?.key,
    props.showDeposits,
    props.deposits,
  ]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(preference.matches);
      if (preference.matches) mapRef.current?.getView().cancelAnimations();
    };
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const map = mapRef.current,
      layers = layersRef.current;
    if (!map || !layers || !ready || !props.grid) return;
    if (geometry.current !== props.grid.geometry) {
      const source = layers.cells.getSource()!;
      source.clear(true);
      source.addFeatures(readFeatures(props.grid.geometry));
      geometry.current = props.grid.geometry;
      setFeatureCount(source.getFeatures().length);
    }
    const scalarStart = performance.now();
    map.once("rendercomplete", () =>
      setLayerRenderMs(Math.round(performance.now() - scalarStart)),
    );
    layers.cells.changed();
    if (!fitted.current && !props.sharedView) {
      map
        .getView()
        .fit(transformExtent(props.grid.bounds, "EPSG:4326", "EPSG:3857"), {
          padding: [64, 30, 78, 30],
          duration: 0,
        });
      fitted.current = true;
    }
  }, [props.grid, props.layer, props.sharedView, ready]);

  useEffect(() => {
    const layers = layersRef.current;
    if (!layers || !ready) return;
    // Appearance never clears/rebuilds a source or changes the view.
    layers.cells.changed();
  }, [props.palette, props.range, props.lowestCategories, ready]);

  useEffect(() => {
    const layers = layersRef.current;
    if (!layers || !ready) return;
    const background = props.background ?? DEFAULT_BACKGROUND;
    const preset = BACKGROUNDS[background];
    layers.land.setStyle(new Style({ fill: new Fill({ color: preset.land }) }));
    layers.coast.setStyle(
      new Style({
        stroke: new Stroke({
          color: preset.coast,
          width: background === "minimal" ? 0.75 : 0.9,
        }),
      }),
    );
    layers.boundaries.setStyle(
      new Style({
        stroke: new Stroke({
          color: preset.boundary,
          width: background === "minimal" ? 0.65 : 0.8,
          lineDash: [5, 4],
        }),
      }),
    );
    layers.gridLines.setVisible(background === "light");
    layers.towns.changed();
  }, [props.background, ready]);

  useEffect(() => {
    const layer = layersRef.current?.deposits;
    if (!layer || !ready) return;
    const source = layer.getSource()!;
    source.clear(true);
    const data = props.deposits || emptyPoints;
    const features = readFeatures(data);
    features.forEach((feature, index) => {
      const record = data.features[index];
      const properties = record.properties;
      const selection: DepositSelection = {
        longitude: record.geometry.coordinates[0],
        latitude: record.geometry.coordinates[1],
        name: properties.deposit_name || properties.name || "Known IOCG record",
        cellId: properties.cell_id,
        recordType: properties.record_type,
      };
      feature.set("__geomine_deposit", selection, true);
    });
    source.addFeatures(features);
    layer.setVisible(props.showDeposits);
  }, [props.deposits, props.showDeposits, ready]);

  useEffect(() => {
    const layer = layersRef.current?.positives;
    if (!layer || !ready) return;
    const source = layer.getSource()!;
    source.clear(true);
    source.addFeatures(readFeatures(props.positiveCells || emptyPoints));
    layer.setVisible(props.showPositiveCells);
  }, [props.positiveCells, props.showPositiveCells, ready]);

  useEffect(() => {
    const layers = layersRef.current;
    if (!layers || !ready || !props.grid) return;
    const source = layers.selected.getSource()!;
    source.clear(true);
    if (!props.selectedId) return;
    const index = props.grid.cells.findIndex(
      (cell) => cell.id === props.selectedId,
    );
    if (index < 0 || (props.lowestCategories ? !props.lowestCategories[index] : !visibleInRange(props.grid.values[index], props.layer, props.range))) return;
    const selected = layers.cells.getSource()!.getFeatureById(index);
    if (selected instanceof Feature && selected.getGeometry()) {
      const cell = props.grid.cells[index];
      source.addFeature(
        new Feature({
          geometry: selected.getGeometry(),
          locator_center: fromLonLat([cell.longitude, cell.latitude]),
        }),
      );
    }
  }, [props.selectedId, props.grid, props.range, props.layer, props.lowestCategories, ready]);

  useEffect(() => {
    const layer = layersRef.current?.targets;
    if (!layer || !ready) return;
    const source = layer.getSource()!;
    source.clear(true);
    source.addFeatures(
      (props.highlightTargets ?? []).map(
        (target) =>
          new Feature({
            geometry: new Point(
              fromLonLat([target.longitude, target.latitude]),
            ),
            cell_id: target.cell_id,
            rank: target.rank,
          }),
      ),
    );
  }, [props.highlightTargets, ready]);

  useEffect(() => {
    const map = mapRef.current;
    const request = props.targetFitRequest;
    if (
      !map ||
      !ready ||
      !request ||
      request === lastTargetFit.current ||
      !props.highlightTargets?.length
    )
      return;
    lastTargetFit.current = request;
    const extent = boundingExtent(
      props.highlightTargets.map((target) =>
        fromLonLat([target.longitude, target.latitude]),
      ),
    );
    map.getView().cancelAnimations();
    map.getView().fit(extent, {
      padding:
        (map.getSize()?.[0] ?? 1000) < 600
          ? [72, 60, 80, 45]
          : [70, 75, 180, 80],
      maxZoom: 8.5,
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 360,
    });
  }, [props.targetFitRequest, props.highlightTargets, ready]);

  useEffect(() => {
    const map = mapRef.current,
      focus = props.focus;
    if (!map || !ready || !focus || lastFocus.current === focus.key) return;
    lastFocus.current = focus.key;
    const view = map.getView();
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? 0
      : 360;
    view.cancelAnimations();
    if (focus.mode === "analyst-local") {
      try {
        view.animate({
          ...analystLocalCamera(
            focus.longitude,
            focus.latitude,
            view.getProjection(),
          ),
          duration,
        });
      } catch (error) {
        current.current.onError?.(
          error instanceof Error
            ? error.message
            : "This location could not be shown on the map.",
        );
      }
    } else {
      view.animate({
        center: fromLonLat([focus.longitude, focus.latitude]),
        zoom: focus.zoom ?? Math.max(view.getZoom() ?? 5, 8.1),
        duration,
      });
    }
  }, [props.focus, ready]);

  useEffect(() => {
    const map = mapRef.current;
    const request = props.restoreView;
    if (!map || !ready || !request || request.key === lastRestore.current)
      return;
    lastRestore.current = request.key;
    if (!validCamera(request)) {
      current.current.onError?.(
        "The saved map view does not contain a finite centre and positive resolution.",
      );
      return;
    }
    const camera = copyCamera(request);
    const view = map.getView();
    view.cancelAnimations();
    // Apply the current panel width before restoring its captured camera. This
    // updates the viewport only; it never fits or rebuilds the map's geometry.
    map.updateSize();
    view.setResolution(camera.resolution);
    view.setCenter(camera.center);
  }, [props.restoreView, ready]);

  const resetExtent = () => {
    setTooltip(null);
    const map = mapRef.current;
    if (!map || !props.grid) return;
    current.current.onUserInteraction?.();
    map.getView().cancelAnimations();
    map
      .getView()
      .fit(transformExtent(props.grid.bounds, "EPSG:4326", "EPSG:3857"), {
        padding: [64, 30, 78, 30],
        duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 360,
      });
  };
  return (
    <div
      className="gm-map"
      style={{
        background: BACKGROUNDS[props.background ?? DEFAULT_BACKGROUND].water,
      }}
      data-palette={props.palette ?? DEFAULT_PALETTE}
      data-background={props.background ?? DEFAULT_BACKGROUND}
      data-scale-opacity={SCALE_OPACITY}
      data-cell-outline-min-px={CELL_OUTLINE_MIN_PX}
      data-selection-style="outline-only"
      data-selection-locator={viewState.locator}
      data-selection-screen-px={viewState.selectionPixels}
      data-map-instance-id={mapInstanceId}
      data-view-projected-center={viewState.projectedCenter}
      data-view-resolution={viewState.resolution}
      data-true-scale={viewState.trueScale}
      data-layer-render-ms={layerRenderMs ?? undefined}
      data-ready={rendered && !failure}
      data-cell-count={props.grid?.cells.length ?? 0}
      data-map-error={failureDetail ?? undefined}
      data-renderer="OpenLayers Canvas 2D"
      data-display-layer={props.lowestCategories ? "lowest" : props.layer}
      data-range={props.range?.join(",") ?? "0,1"}
      data-map-label={props.mapLabel ?? "Primary map"}
      data-rendered-feature-count={featureCount}
      data-view-center={viewState.center}
      data-view-zoom={viewState.zoom}
      data-view-bounds={viewState.bounds}
      data-selected-id={props.selectedId ?? undefined}
      data-highlighted-targets={
        props.highlightTargets?.map((target) => target.cell_id).join(",") ||
        undefined
      }
      data-target-fit-request={props.targetFitRequest ?? 0}
      data-moving={moving}
      data-reduced-motion={reducedMotion}
    >
      <div
        ref={element}
        className="gm-map-canvas"
        tabIndex={0}
        onPointerLeave={() => {
          setTooltip(null);
          if (element.current) element.current.style.cursor = "";
        }}
        onPointerCancel={() => setTooltip(null)}
        onBlur={() => setTooltip(null)}
        aria-label={`${props.mapLabel ?? "Interactive geological prospectivity map"}. Use location search or candidates for keyboard selection. The map is north-up.`}
      />
      {ready && !failure && (
        <>
          <button
            type="button"
            className="gm-map-reset"
            aria-label="Reset map to full study extent"
            title="Reset to study extent"
            onClick={resetExtent}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
              <rect x="8" y="8" width="8" height="8" rx="1" />
            </svg>
          </button>
          <div
            className="gm-map-north"
            role="img"
            aria-label="North-up. Map rotation is disabled."
            title="North-up"
          >
            <span aria-hidden="true">N</span>
            <svg aria-hidden="true" width="16" height="22" viewBox="0 0 16 22">
              <path
                d="M8 1 14 17 8 13 2 17Z"
                fill="currentColor"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <path d="M8 13v8" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>
        </>
      )}
      {failure && (
        <div className="gm-map-fallback" role="status">
          <svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            width="48"
            height="48"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="m5 12 12-5 14 5 12-5v29l-12 5-14-5-12 5zM17 7v29m14-24v29" />
          </svg>
          <h3>Map unavailable</h3>
          <p>{failure}</p>
          {failureDetail && (
            <details className="gm-map-diagnostic">
              <summary>Startup diagnostic</summary>
              <p>{failureDetail}</p>
            </details>
          )}
        </div>
      )}
      {!rendered && !failure && (
        <div className="gm-map-loading" role="status">
          <span className="gm-map-spinner" />
          Drawing the regional map…
        </div>
      )}
      {warning && !failure && (
        <div className="gm-map-warning" role="status">
          {warning}
          <button
            type="button"
            aria-label="Dismiss map notice"
            onClick={() => setWarning(null)}
          >
            ×
          </button>
        </div>
      )}
      {tooltip && (
        <div
          className="gm-deposit-tooltip"
          role="status"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.name}
        </div>
      )}
    </div>
  );
}
