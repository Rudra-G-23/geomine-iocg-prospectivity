import type { DataMode, Metadata } from "../data/types";

/** Identity of the scientific source, independently of the UI build. */
export interface SourceIdentity {
  dataMode: DataMode;
  modelVersion: string;
  sourceRevision?: string;
  snapshotGeneratedAt?: string;
}
/** Metadata from older exports may explicitly contain null for an unknown Git revision. */
export function metadataSourceRevision(meta?: Metadata | null): string | undefined {
  return meta?.source_revision ?? meta?.build?.bundle_sha256 ?? undefined;
}
export function sourceIdentity(
  meta: Metadata,
  dataMode: DataMode,
): SourceIdentity {
  return {
    dataMode,
    modelVersion: meta.selected_model.version,
    sourceRevision: metadataSourceRevision(meta),
    snapshotGeneratedAt: meta.generated_at ?? undefined,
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
