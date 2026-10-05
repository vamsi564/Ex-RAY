/**
 * Canonical enterprise graph snapshot contract (vendor-neutral).
 *
 * A snapshot is a point-in-time graph of entities and relationships that a
 * future source adapter will produce and a future diff engine will consume.
 * Canonical `kind` values are open, stable slugs; adapter-native types and ids
 * live only in `SourceRef` as data.
 */

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | {[key: string]: JsonValue};
export type JsonObject = {[key: string]: JsonValue};

/** Bumping this is a visible break in every snapshot fingerprint. */
export const SNAPSHOT_SCHEMA = 'exray-canonical-snapshot@1';

/** Traces a canonical fact back to its source. Native type/id are plain data. */
export interface SourceRef {
  /** Source system / adapter identifier. */
  sourceId: string;
  /** Adapter-native object type label (data, not behaviour). */
  nativeType?: string;
  /** Adapter-native object id or reference. */
  nativeId?: string;
  /** Optional extra JSON-compatible source metadata. */
  metadata?: JsonObject;
}

export interface SnapshotEntity {
  id: string;
  kind: string;
  name: string;
  description?: string;
  attributes?: JsonObject;
  /** One or more provenance anchors. Array order is preserved. */
  sources: SourceRef[];
}

export interface SnapshotRelationship {
  id: string;
  kind: string;
  from: string;
  to: string;
  attributes?: JsonObject;
  /** One or more provenance anchors. Array order is preserved. */
  sources: SourceRef[];
}

export interface SnapshotMetadata {
  schema: string;
  snapshotId: string;
  scopeId: string;
  /** Source-adapter / source-system identifier. */
  sourceId: string;
  /** Supplied by the caller; never generated internally. */
  capturedAt: string;
}

export interface CanonicalSnapshot {
  metadata: SnapshotMetadata;
  entities: SnapshotEntity[];
  relationships: SnapshotRelationship[];
}
