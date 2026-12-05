import { ApiAdapter } from "./api";
import { SnapshotAdapter } from "./snapshot";
import type { DataAdapter, DataMode } from "./types";
export function createAdapter(
  mode: DataMode = "api",
  baseUrl?: string,
): DataAdapter {
  return mode === "api"
    ? new ApiAdapter(baseUrl)
    : new SnapshotAdapter(baseUrl);
}
export { ApiAdapter, SnapshotAdapter };
export { DataError, isCancelled } from "./http";
export * from "./types";
