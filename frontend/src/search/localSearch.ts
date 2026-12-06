import { metadataSourceRevision } from "../interactions/dataIdentity";
import { coordinateId, EPSG3577_PROJ4 } from "../data/projection";
import type {
  DataMode,
  GridCell,
  GridDataset,
  Metadata,
  PointCollection,
  Target,
} from "../data/types";

export type SearchKind = "review" | "place" | "deposit" | "candidate" | "cell";
export interface SearchResult {
  id: string;
  label: string;
  kind: SearchKind;
  latitude: number;
  longitude: number;
  cellId?: string;
  supported: boolean;
  detail: string;
  sourceMode: DataMode;
  modelVersion: string;
}
export interface LocalSearchIndex {
  named: SearchResult[];
  cells: ReadonlyMap<string, GridCell>;
  sourceMode: DataMode;
  modelVersion: string;
  sourceRevision?: string;
  generatedAt?: string;
  gridDefinition: {
    resolution: number;
    origin: [number, number];
    proj4: string;
  };
}
export const REVIEW_POINTS = [
  { label: "Tennant Creek review point", latitude: -19.65, longitude: 134.19 },
  { label: "Cloncurry review point", latitude: -20.7, longitude: 140.5 },
] as const;

export function parseCoordinates(
  latitude: string,
  longitude: string,
): { latitude: number; longitude: number } {
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
  const strings = [latitude, longitude].map((value) =>
    value.trim().replace(/^−/, "-"),
  );
  if (strings.some((value) => !decimal.test(value))) {
    throw new Error(
      "Enter decimal degrees: latitude first (for example −20.70), then longitude (140.50).",
    );
  }
  const [lat, lon] = strings.map(Number);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    throw new Error(
      "Latitude must be from −90 to 90; longitude from −180 to 180. Coordinates are never swapped or clamped.",
    );
  }
  return { latitude: lat, longitude: lon };
}

export function modelledCellAt(
  grid: GridDataset,
  meta: Metadata,
  latitude: number,
  longitude: number,
  cells: ReadonlyMap<string, GridCell> = new Map(
    grid.cells.map((cell) => [cell.id, cell]),
  ),
): GridCell | undefined {
  if (grid.modelVersion !== meta.selected_model.version)
    throw new Error("The search index and active model versions disagree.");
  const id = coordinateId(
    latitude,
    longitude,
    grid.resolution,
    grid.origin,
    meta.grid_proj4 ?? EPSG3577_PROJ4,
  );
  return cells.get(id);
}

export function buildLocalSearchIndex(
  grid: GridDataset,
  meta: Metadata,
  mode: DataMode,
  deposits: PointCollection,
  targets: readonly Target[],
  towns: PointCollection,
): LocalSearchIndex {
  if (grid.modelVersion !== meta.selected_model.version)
    throw new Error("The search index and active model versions disagree.");
  const cells = new Map(grid.cells.map((cell) => [cell.id, cell]));
  const identity = { sourceMode: mode, modelVersion: grid.modelVersion };
  const named: SearchResult[] = [];
  function add(
    id: string,
    label: string,
    kind: SearchKind,
    latitude: number,
    longitude: number,
    detail: string,
    expectedId?: string,
  ) {
    if (!label || !Number.isFinite(latitude) || !Number.isFinite(longitude))
      return;
    let cell: GridCell | undefined;
    try {
      cell = modelledCellAt(grid, meta, latitude, longitude, cells);
    } catch {
      return;
    }
    if (cell && expectedId && cell.id !== expectedId)
      throw new Error(
        "A named search object disagrees with its containing grid cell.",
      );
    named.push({
      id,
      label,
      kind,
      latitude,
      longitude,
      detail,
      cellId: cell?.id ?? expectedId,
      supported: !!cell,
      ...identity,
    });
  }
  REVIEW_POINTS.forEach((point, index) =>
    add(
      "review-" + index,
      point.label,
      "review",
      point.latitude,
      point.longitude,
      "Exact project review coordinates",
    ),
  );
  towns.features.forEach((feature, index) => {
    const [longitude, latitude] = feature.geometry.coordinates;
    add(
      "place-" + index,
      String(feature.properties.name ?? ""),
      "place",
      latitude,
      longitude,
      "Town label point · local basemap",
    );
  });
  deposits.features.forEach((feature, index) => {
    const [longitude, latitude] = feature.geometry.coordinates;
    add(
      "deposit-" + index,
      String(feature.properties.deposit_name ?? feature.properties.name ?? ""),
      "deposit",
      latitude,
      longitude,
      "Known IOCG record · original location",
      typeof feature.properties.cell_id === "string"
        ? feature.properties.cell_id
        : undefined,
    );
  });
  targets.forEach((target) => {
    if (target.model_version !== grid.modelVersion)
      throw new Error("A candidate belongs to another model version.");
    add(
      "candidate-" + target.rank,
      "Candidate " + String(target.rank).padStart(2, "0"),
      "candidate",
      target.latitude,
      target.longitude,
      target.cell_id + " · E2 " + target.score.toFixed(1) + " / 100",
      target.cell_id,
    );
  });
  return {
    named,
    cells,
    ...identity,
    sourceRevision: metadataSourceRevision(meta),
    generatedAt: meta.generated_at ?? undefined,
    gridDefinition: {
      resolution: grid.resolution,
      origin: [...grid.origin],
      proj4: meta.grid_proj4 ?? EPSG3577_PROJ4,
    },
  };
}

const normalize = (text: string) =>
  text
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");

export function searchLocal(
  index: LocalSearchIndex,
  query: string,
  limit = 8,
): SearchResult[] {
  const maximum = Math.max(
    1,
    Math.min(12, Math.floor(Number.isNaN(limit) ? 8 : limit)),
  );
  const text = normalize(query);
  if (!text) {
    const review = index.named.filter(
      (item) => item.kind === "review" && item.supported,
    );
    const places = index.named.filter(
      (item) =>
        item.kind === "place" &&
        item.supported &&
        !["Cloncurry", "Tennant Creek"].includes(item.label),
    );
    return [...review, ...places].slice(0, Math.min(maximum, 6));
  }
  if (/^r-?\d*(?:_c-?\d*)?$/.test(text)) {
    const exact = index.cells.get(text);
    const matches = exact ? [exact] : [];
    if (!exact) {
      for (const [id, cell] of index.cells) {
        if (id.startsWith(text)) matches.push(cell);
        if (matches.length >= maximum) break;
      }
    }
    return matches.map((cell) => ({
      id: "cell-" + cell.id,
      label: cell.id,
      kind: "cell",
      latitude: cell.latitude,
      longitude: cell.longitude,
      cellId: cell.id,
      supported: true,
      detail: "Modelled 5 km cell · cell centre",
      sourceMode: index.sourceMode,
      modelVersion: index.modelVersion,
    }));
  }
  // A requested visible rank must not match incidental digits in a cell ID.
  const candidateRank = /^(?:candidates?|targets?)\s*0*(\d+)$/.exec(text);
  if (candidateRank) {
    const rank = Number(candidateRank[1]);
    return index.named
      .filter(
        (item) =>
          item.kind === "candidate" &&
          Number(item.id.slice("candidate-".length)) === rank,
      )
      .slice(0, maximum);
  }
  const tokens = text.split(" ");
  const results = index.named.filter((item) => {
    const aliases =
      item.kind === "candidate"
        ? " target " +
          Number(item.id.slice(10)) +
          " candidate " +
          Number(item.id.slice(10))
        : "";
    const searchable = normalize(
      item.label + " " + (item.cellId ?? "") + aliases,
    );
    return tokens.every((token) => searchable.includes(token));
  });
  return results
    .sort((a, b) => {
      const priority = (item: SearchResult) =>
        normalize(item.label) === text
          ? 0
          : normalize(item.label).startsWith(text)
            ? 1
            : 2;
      return (
        priority(a) - priority(b) ||
        Number(b.supported) - Number(a.supported) ||
        a.label.localeCompare(b.label)
      );
    })
    .slice(0, maximum);
}
