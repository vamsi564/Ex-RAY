import type {SnapshotEntity, SnapshotRelationship} from '../model';

/** Caller-supplied snapshot context. Nothing here is generated internally. */
export interface SnapshotContext {
  snapshotId: string;
  scopeId: string;
  /** Supplied by the caller; the adapter layer never reads a clock. */
  capturedAt: string;
}

/** What an adapter produces: the graph only, never the snapshot envelope. */
export interface CanonicalGraphDraft {
  entities: SnapshotEntity[];
  relationships: SnapshotRelationship[];
}

/**
 * A pure mapping from already-captured source input to a canonical graph
 * draft. Capture / I/O is out of scope here: `map` must not perform I/O, read
 * clocks or randomness, or mutate its input. It must not trim or correct
 * values; canonical normalization rejects invalid output.
 */
export interface SourceAdapter<TInput> {
  /** Stable, non-blank source identifier. */
  readonly sourceId: string;
  map(input: Readonly<TInput>): CanonicalGraphDraft;
}
