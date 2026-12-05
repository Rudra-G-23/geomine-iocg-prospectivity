export type DataErrorKind =
  | "outside"
  | "invalid"
  | "offline"
  | "timeout"
  | "service"
  | "malformed"
  | "unavailable";
export class DataError extends Error {
  readonly status?: number;
  readonly kind: DataErrorKind;
  constructor(message: string, kind: DataErrorKind, status?: number) {
    super(message);
    this.name = "DataError";
    this.kind = kind;
    this.status = status;
  }
}
export async function fetchJson<T>(
  url: string,
  signal?: AbortSignal,
  timeoutMs = 20000,
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const relay = () => controller.abort(signal?.reason);
  if (signal?.aborted) relay();
  else signal?.addEventListener("abort", relay, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      let detail = "";
      try {
        const body = await response.json();
        detail = typeof body.detail === "string" ? body.detail : "";
      } catch {
        /* Keep status-specific message for non-JSON failures. */
      }
      if (response.status === 404)
        throw new DataError(
          detail ||
            "This location is outside the modelled cells, or the requested data file is unavailable.",
          "outside",
          404,
        );
      if (response.status === 422)
        throw new DataError(
          detail || "The coordinates or filter settings are invalid.",
          "invalid",
          422,
        );
      throw new DataError(
        detail || `The data service returned HTTP ${response.status}.`,
        "service",
        response.status,
      );
    }
    try {
      return (await response.json()) as T;
    } catch {
      throw new DataError(
        "The data response is not valid JSON. Check the selected data mode and local server.",
        "malformed",
      );
    }
  } catch (error) {
    if (timedOut)
      throw new DataError(
        "The data request timed out. Check the local service and try again.",
        "timeout",
      );
    if (signal?.aborted)
      throw new DOMException("Request cancelled", "AbortError");
    if (error instanceof DataError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new DataError(
      "Could not reach the local data service. Check that the server is running and that the selected mode is correct.",
      "offline",
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", relay);
  }
}
export function validateCoordinates(lat: number, lon: number): void {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  )
    throw new DataError(
      "Enter a latitude from −90 to 90 and a longitude from −180 to 180.",
      "invalid",
      422,
    );
}
export function isCancelled(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}
