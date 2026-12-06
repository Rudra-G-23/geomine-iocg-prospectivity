import type { DataMode, Metadata } from "../data/types";

/** Identity of the scientific source, independently of the UI build. */
export interface SourceIdentity {
  dataMode: DataMode;
  modelVersion: string;
  sourceRevision?: string;
  snapshotGeneratedAt?: string;
}
export function sourceIdentity(
  meta: Metadata,
  dataMode: DataMode,
): SourceIdentity {
  return {
    dataMode,
    modelVersion: meta.selected_model.version,
    sourceRevision: meta.source_revision,
    snapshotGeneratedAt: meta.generated_at,
  };
}
export function identityKey(identity: SourceIdentity): string {
  return JSON.stringify([
    identity.dataMode,
    identity.modelVersion,
    identity.sourceRevision ?? null,
    identity.snapshotGeneratedAt ?? null,
  ]);
}
export function sameSource(a: SourceIdentity, b: SourceIdentity): boolean {
  return identityKey(a) === identityKey(b);
}
