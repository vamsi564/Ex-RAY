import {SNAPSHOT_SCHEMA, normalizeSnapshot, snapshotFingerprint, type CanonicalSnapshot} from '../model';
import type {SnapshotContext, SourceAdapter} from './types';

export interface AdapterResult {
  snapshot: CanonicalSnapshot;
  snapshotFingerprint: string;
}

/**
 * Maps captured input through an adapter and owns the canonical envelope
 * (schema, snapshot id, scope id, capture time, source id), so adapters cannot
 * drift it. The assembled snapshot is validated and normalized; invalid
 * adapter output throws `SnapshotValidationError`.
 */
export function executeAdapter<TInput>(
  adapter: SourceAdapter<TInput>,
  input: Readonly<TInput>,
  context: Readonly<SnapshotContext>,
): AdapterResult {
  const draft = adapter.map(input);
  const snapshot = normalizeSnapshot({
    metadata: {
      schema: SNAPSHOT_SCHEMA,
      snapshotId: context.snapshotId,
      scopeId: context.scopeId,
      sourceId: adapter.sourceId,
      capturedAt: context.capturedAt,
    },
    entities: draft.entities,
    relationships: draft.relationships,
  });
  return {snapshot, snapshotFingerprint: snapshotFingerprint(snapshot)};
}
