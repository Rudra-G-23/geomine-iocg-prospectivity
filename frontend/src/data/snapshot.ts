import type {
  CellRecord,
  DataAdapter,
  Explanation,
  GridDataset,
  Layer,
  Metadata,
  PointCollection,
  Target,
  TargetParams,
} from "./types";
import { DataError, fetchJson, validateCoordinates } from "./http";
import { coordinateId, inBounds, makeGeometry } from "./projection";

interface SnapshotGrid {
  schema_version: string;
  model_version: string;
  crs: string;
  proj4: string;
  grid_origin_m: [number, number];
  grid_resolution_m: number;
  columns: string[];
  cells: (string | number | boolean | null)[][];
  count: number;
}
export class SnapshotAdapter implements DataAdapter {
  readonly mode = "snapshot" as const;
  private readonly base: string;
  private metadata?: Metadata;
  private metadataRequest?: Promise<Metadata>;
  private raw?: SnapshotGrid;
  private gridRequest?: Promise<void>;
  private baseGrid?: Omit<GridDataset, "layer" | "values">;
  private indices = new Map<string, number>();
  private columns = new Map<string, number>();
  private layers = new Map<Layer, GridDataset>();
  private chunks = new Map<string, Record<string, Explanation>>();
  private deposits?: PointCollection;
  private targets?: Target[];
  constructor(base = "./snapshot") {
    this.base = base.replace(/\/$/, "");
  }
  async getMeta(signal?: AbortSignal): Promise<Metadata> {
    if (this.metadata) return this.metadata;
    if (!this.metadataRequest)
      this.metadataRequest = fetchJson<Metadata>(
        `${this.base}/metadata.json`,
        signal,
      )
        .then((value) => {
          if (
            value.selected_model?.version !== "phase-b3-v1" ||
            value.capabilities?.targetMode !== "saved" ||
            !Number.isInteger(value.cell_count)
          )
            throw new DataError(
              "Unsupported snapshot metadata. Regenerate the Phase 3 export from the matching inputs.",
              "malformed",
            );
          this.metadata = value;
          return value;
        })
        .finally(() => {
          this.metadataRequest = undefined;
        });
    return this.metadataRequest;
  }
  private async loadGrid(signal?: AbortSignal): Promise<void> {
    if (this.raw) return;
    if (!this.gridRequest)
      this.gridRequest = this.readGrid(signal).finally(() => {
        this.gridRequest = undefined;
      });
    await this.gridRequest;
  }
  private async readGrid(signal?: AbortSignal): Promise<void> {
    const [raw, metadata] = await Promise.all([
      fetchJson<SnapshotGrid>(`${this.base}/grid.json`, signal),
      this.getMeta(signal),
    ]);
    if (
      raw.schema_version !== "geomine-snapshot-v1" ||
      raw.model_version !== "phase-b3-v1" ||
      raw.crs !== "EPSG:3577" ||
      raw.grid_resolution_m !== 5000 ||
      raw.grid_origin_m?.[0] !== 0 ||
      raw.grid_origin_m?.[1] !== 0 ||
      raw.count !== raw.cells?.length ||
      raw.count !== metadata.cell_count
    )
      throw new DataError(
        "The snapshot grid version, origin, resolution or cell count is inconsistent.",
        "malformed",
      );
    const columns = new Map(raw.columns.map((name, index) => [name, index]));
    for (const key of [
      "cell_id",
      "grid_row",
      "grid_col",
      "longitude",
      "latitude",
      "score",
      "percentile",
      "source",
      "energy",
      "pathway",
      "deposition",
      "known_iocg",
      "chunk",
    ])
      if (!columns.has(key))
        throw new DataError(
          `The snapshot grid is missing ${key}.`,
          "malformed",
        );
    const number = (
      row: (string | number | boolean | null)[],
      name: string,
    ): number => {
      const value = row[columns.get(name)!];
      if (typeof value !== "number" || !Number.isFinite(value))
        throw new DataError(
          `Invalid snapshot grid value: ${name}.`,
          "malformed",
        );
      return value;
    };
    const cells = raw.cells.map((row) => ({
      id: String(row[columns.get("cell_id")!]),
      row: number(row, "grid_row"),
      col: number(row, "grid_col"),
      longitude: number(row, "longitude"),
      latitude: number(row, "latitude"),
    }));
    const indices = new Map(cells.map((cell, index) => [cell.id, index]));
    if (
      indices.size !== cells.length ||
      cells.some(
        (cell) =>
          cell.id !== `r${cell.row}_c${cell.col}` ||
          !Number.isInteger(cell.row) ||
          !Number.isInteger(cell.col),
      )
    )
      throw new DataError(
        "The snapshot contains duplicate or inconsistent grid identifiers.",
        "malformed",
      );
    const { geometry, bounds } = makeGeometry(
      cells,
      raw.grid_resolution_m,
      raw.grid_origin_m,
      raw.proj4,
    );
    this.baseGrid = {
      cells,
      geometry,
      bounds,
      modelVersion: raw.model_version,
      crs: raw.crs,
      origin: raw.grid_origin_m,
      resolution: raw.grid_resolution_m,
    };
    this.columns = columns;
    this.indices = indices;
    this.raw = raw;
  }
  async getGrid(layer: Layer, signal?: AbortSignal): Promise<GridDataset> {
    await this.loadGrid(signal);
    let value = this.layers.get(layer);
    if (!value) {
      const position = this.columns.get(layer);
      if (position === undefined)
        throw new DataError(`Unsupported grid layer: ${layer}.`, "invalid");
      const values = this.raw!.cells.map((row) => {
        const scalar = row[position];
        if (scalar === null) return null;
        if (
          typeof scalar !== "number" ||
          !Number.isFinite(scalar) ||
          scalar < 0 ||
          scalar > (layer === "score" ? 100 : 1)
        )
          throw new DataError(
            `The ${layer} layer contains an invalid scalar.`,
            "malformed",
          );
        return scalar;
      });
      value = { ...this.baseGrid!, layer, values };
      this.layers.set(layer, value);
    }
    return value;
  }
  async getDeposits(signal?: AbortSignal): Promise<PointCollection> {
    if (!this.deposits)
      this.deposits = await fetchJson<PointCollection>(
        `${this.base}/deposits.geojson`,
        signal,
      );
    return this.deposits;
  }
  async getPositiveCells(signal?: AbortSignal): Promise<PointCollection> {
    await this.loadGrid(signal);
    const idx = this.columns.get("known_iocg")!;
    const features = this.baseGrid!.cells.flatMap((cell, index) =>
      this.raw!.cells[index][idx]
        ? [
            {
              type: "Feature" as const,
              geometry: {
                type: "Point" as const,
                coordinates: [cell.longitude, cell.latitude],
              },
              properties: {
                cell_id: cell.id,
                record_type: "known_iocg_cell_centroid",
              },
            },
          ]
        : [],
    );
    return { type: "FeatureCollection", features, count: features.length };
  }
  private async locate(
    lat: number,
    lon: number,
    signal?: AbortSignal,
  ): Promise<number> {
    validateCoordinates(lat, lon);
    await this.loadGrid(signal);
    const raw = this.raw!;
    const id = coordinateId(
      lat,
      lon,
      raw.grid_resolution_m,
      raw.grid_origin_m,
      raw.proj4,
    );
    const index = this.indices.get(id);
    if (index === undefined)
      throw new DataError(
        "This coordinate is outside the modelled cell support. Try a named location or a saved target.",
        "outside",
        404,
      );
    return index;
  }
  async lookup(
    lat: number,
    lon: number,
    signal?: AbortSignal,
  ): Promise<CellRecord> {
    const index = await this.locate(lat, lon, signal);
    const row = this.raw!.cells[index];
    const val = (name: string) => row[this.columns.get(name)!] as number;
    const score = val("score");
    return {
      cell_id: String(row[this.columns.get("cell_id")!]),
      latitude: val("latitude"),
      longitude: val("longitude"),
      score,
      percentile: val("percentile"),
      model_version: this.raw!.model_version,
      percentile_interpretation:
        score === 0
          ? "zero-score tie; no positive ranking evidence"
          : "average rank among all study cells",
      components: {
        source: val("source"),
        energy: val("energy"),
        pathway: val("pathway"),
        deposition: val("deposition"),
      },
    };
  }
  async explain(
    lat: number,
    lon: number,
    signal?: AbortSignal,
  ): Promise<Explanation> {
    const index = await this.locate(lat, lon, signal);
    const row = this.raw!.cells[index];
    const chunk = String(row[this.columns.get("chunk")!]);
    if (!/^[a-zA-Z0-9_-]+$/.test(chunk))
      throw new DataError("Invalid snapshot explanation chunk.", "malformed");
    let entries = this.chunks.get(chunk);
    if (!entries) {
      entries = await fetchJson<Record<string, Explanation>>(
        `${this.base}/explanations/${chunk}.json`,
        signal,
      );
      // Bounded cache: keep the eight most recently opened chunks, not every visited explanation.
      if (this.chunks.size >= 8)
        this.chunks.delete(this.chunks.keys().next().value!);
      this.chunks.set(chunk, entries);
    }
    const id = String(row[this.columns.get("cell_id")!]);
    const result = entries[id];
    if (
      !result ||
      result.cell_id !== id ||
      result.model_version !== this.raw!.model_version
    )
      throw new DataError(
        "This cell explanation is missing or disagrees with the snapshot version.",
        "malformed",
      );
    return result;
  }
  async getTargets(
    params: TargetParams = {},
    signal?: AbortSignal,
  ): Promise<Target[]> {
    if (
      (params.min_km_from_known !== undefined &&
        params.min_km_from_known !== 10) ||
      (params.spacing_km !== undefined && params.spacing_km !== 20)
    )
      throw new DataError(
        "This snapshot contains saved targets at 10 km exclusion and 20 km spacing. A matching distance table and Local API are needed to change these settings.",
        "unavailable",
      );
    if (!this.targets)
      this.targets = await fetchJson<Target[]>(
        `${this.base}/targets.json`,
        signal,
      );
    if (!Array.isArray(this.targets))
      throw new DataError("The saved target list is malformed.", "malformed");
    const filtered = params.bbox
      ? this.targets.filter((target) =>
          inBounds(target.longitude, target.latitude, params.bbox!),
        )
      : this.targets;
    return params.n === undefined ? filtered : filtered.slice(0, params.n);
  }
}
