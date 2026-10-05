/**
 * Canonical enterprise graph snapshot contract (vendor-neutral).
 *
 * A snapshot is a point-in-time graph of entities and relationships captured
 * by some source adapter (future work). Nothing here knows about any specific
 * platform: `kind` values are open canonical slugs, and adapter-native types
 * and ids live in `SourceRef` as plain data.
 */

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | {[key: string]: JsonValue};
export type JsonObject = {[key: string]: JsonValue};

/** Bumping this is a deliberate, visible break of snapshot identity. */
export const SNAPSHOT_SCHEMA = 'exray-canonical-snapshot@1';

/** Traces a canonical fact back to its source. All values are data. */
export interface SourceRef {
  /** Source system / adapter identifier. */
  sourceId: string;
  /** Native object or type label, as the source calls it. */
  nativeType?: string;
  /** Native object id or reference. */
  nativeId?: string;
}

export interface SnapshotMetadata {
  schema: typeof SNAPSHOT_SCHEMA;
  snapshotId: string;
  scopeId: string;
  /** Source-adapter / source-system identifier. */
  sourceSystem: string;
  /** Supplied by the caller; never generated internally. */
  capturedAt: string;
}

export interface Entity {
  id: string;
  /** Canonical, vendor-neutral kind slug (e.g. "service"). */
  kind: string;
  name: string;
  description?: string;
  attributes: JsonObject;
  /** One or more provenance anchors; treated as an unordered set. */
  sources: SourceRef[];
}

export interface Relationship {
  id: string;
  kind: string;
  from: string;
  to: string;
  attributes?: JsonObject;
  sources: SourceRef[];
}

export interface CanonicalSnapshot {
  metadata: SnapshotMetadata;
  entities: Entity[];
  relationships: Relationship[];
}
