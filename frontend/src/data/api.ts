import type {
  CellRecord,
  DataAdapter,
  Explanation,
  GridCell,
  GridDataset,
  Layer,
  Metadata,
  PointCollection,
  Target,
  TargetParams,
} from "./types";
import { DataError, fetchJson, validateCoordinates } from "./http";
import { gridId, makeGeometry, toLonLat } from "./projection";
interface GridResponse {
  layer: string;
  crs: string;
  grid_origin_m: [number, number];
  grid_resolution_m: number;
  cells: [number, number, number | null][];
  count: number;
  model_version: string;
}
export class ApiAdapter implements DataAdapter {
  readonly mode = "api" as const;
  private readonly base: string;
  private metadata?: Metadata;
  private metadataRequest?: Promise<Metadata>;
  private baseGrid?: Omit<GridDataset, "layer" | "values">;
  private layers = new Map<Layer, GridDataset>();
  constructor(base = "/api") {
    this.base = base.replace(/\/$/, "");
  }
  async getMeta(signal?: AbortSignal): Promise<Metadata> {
    if (this.metadata) return this.metadata;
    if (!this.metadataRequest)
      this.metadataRequest = Promise.all([
        fetchJson<{
          status: string;
          dataset_status: string;
          cells: number;
          selected_model_version: string;
          bundle_sha256?: string | null;
        }>(`${this.base}/health`, signal),
        fetchJson<Metadata>(`${this.base}/meta`, signal),
      ])
        .then(([health, metadata]) => {
          if (
            health.status !== "ok" ||
            health.dataset_status !== "validated" ||
            health.selected_model_version !==
              metadata.selected_model?.version ||
            health.cells !== metadata.cell_count ||
            !metadata.selected_model.version ||
            (health.bundle_sha256 ?? null) !== (metadata.build?.bundle_sha256 ?? null)
          )
            throw new DataError(
              "The API health and metadata responses do not identify the same validated dataset.",
              "malformed",
            );
          this.metadata = {
            ...metadata,
            capabilities: {
              targetMode: "dynamic",
              hasDepositSubtypes: false,
              hasGaGrid: false,
              hasMeasuredThinCoverage: metadata.coverage_status === "measured",
            },
          };
          return this.metadata;
        })
        .finally(() => {
          this.metadataRequest = undefined;
        });
    return this.metadataRequest;
  }
  async getGrid(layer: Layer, signal?: AbortSignal): Promise<GridDataset> {
    const cached = this.layers.get(layer);
    if (cached) return cached;
    // Use the complete compact grid route. /layers/{layer} is a limited point collection.
    const [raw, metadata] = await Promise.all([
      fetchJson<GridResponse>(`${this.base}/layers/${layer}/grid`, signal),
      this.getMeta(signal),
    ]);
    if (
      raw.layer !== layer ||
      raw.crs !== "EPSG:3577" ||
      raw.model_version !== metadata.selected_model.version ||
      raw.grid_resolution_m !== 5000 ||
      raw.grid_origin_m?.[0] !== 0 ||
      raw.grid_origin_m?.[1] !== 0 ||
      raw.count !== raw.cells?.length ||
      raw.count !== metadata.cell_count
    )
      throw new DataError(
        "The API returned an unsupported or inconsistent grid.",
        "malformed",
      );
    const ids = new Set<string>();
    const values = raw.cells.map(([row, col, value]) => {
      const id = gridId(row, col);
      if (
        !Number.isInteger(row) ||
        !Number.isInteger(col) ||
        ids.has(id) ||
        (value !== null &&
          (!Number.isFinite(value) ||
            value < 0 ||
            value > (layer === "score" ? 100 : 1)))
      )
        throw new DataError(
          "The API grid contains duplicate identifiers or invalid scalar values.",
          "malformed",
        );
      ids.add(id);
      return value;
    });
    if (!this.baseGrid) {
      const cells: GridCell[] = raw.cells.map(([row, col]) => {
        const [longitude, latitude] = toLonLat(
          raw.grid_origin_m[0] + (col + 0.5) * raw.grid_resolution_m,
          raw.grid_origin_m[1] + (row + 0.5) * raw.grid_resolution_m,
        );
        return { id: gridId(row, col), row, col, longitude, latitude };
      });
      const { geometry, bounds } = makeGeometry(
        cells,
        raw.grid_resolution_m,
        raw.grid_origin_m,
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
    } else if (
      raw.count !== this.baseGrid.cells.length ||
      raw.cells.some(
        ([row, col], index) =>
          gridId(row, col) !== this.baseGrid!.cells[index].id,
      )
    ) {
      throw new DataError(
        "The requested layer does not align with the loaded grid. Reload to use one consistent dataset.",
        "malformed",
      );
    }
    const dataset: GridDataset = { ...this.baseGrid, layer, values };
    this.layers.set(layer, dataset);
    return dataset;
  }
  getDeposits(signal?: AbortSignal): Promise<PointCollection> {
    return fetchJson(`${this.base}/layers/known-deposits`, signal);
  }
  getPositiveCells(signal?: AbortSignal): Promise<PointCollection> {
    return fetchJson(`${this.base}/layers/known-positive-cells`, signal);
  }
  lookup(lat: number, lon: number, signal?: AbortSignal): Promise<CellRecord> {
    validateCoordinates(lat, lon);
    return fetchJson(
      `${this.base}/cell?${new URLSearchParams({ lat: String(lat), lon: String(lon) })}`,
      signal,
    );
  }
  explain(
    lat: number,
    lon: number,
    signal?: AbortSignal,
  ): Promise<Explanation> {
    validateCoordinates(lat, lon);
    return fetchJson(
      `${this.base}/explain?${new URLSearchParams({ lat: String(lat), lon: String(lon) })}`,
      signal,
    );
  }
  getTargets(
    params: TargetParams = {},
    signal?: AbortSignal,
  ): Promise<Target[]> {
    const n = params.n ?? 20,
      distance = params.min_km_from_known ?? 10,
      spacing = params.spacing_km ?? 20;
    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n > 500 ||
      !Number.isFinite(distance) ||
      distance < 0 ||
      !Number.isFinite(spacing) ||
      spacing <= 0
    )
      throw new DataError(
        "Request 1–500 targets, a non-negative exclusion distance and spacing greater than zero.",
        "invalid",
        422,
      );
    const query = new URLSearchParams({
      n: String(n),
      min_km_from_known: String(distance),
      spacing_km: String(spacing),
    });
    if (params.bbox) {
      const [w, s, e, n] = params.bbox;
      if (
        !params.bbox.every(Number.isFinite) ||
        !(w >= -180 && e <= 180 && w < e && s >= -90 && n <= 90 && s < n)
      )
        throw new DataError(
          "The target extent must be west,south,east,north within WGS84 bounds.",
          "invalid",
          422,
        );
      query.set("bbox", params.bbox.join(","));
    }
    return fetchJson(`${this.base}/targets?${query}`, signal);
  }
}
