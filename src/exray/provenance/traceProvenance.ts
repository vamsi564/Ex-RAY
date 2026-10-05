import type {CanonicalDiff} from '../diff';
import type {CanonicalDivergence} from '../divergence';
import {
  normalizeSnapshot,
  snapshotFingerprint,
  type CanonicalSnapshot,
  type SnapshotEntity,
  type SnapshotRelationship,
  type SourceRef,
} from '../model';
import {
  PROVENANCE_SCHEMA,
  type ProvenanceComparison,
  type ProvenanceEvidence,
  type ProvenanceFactKind,
  type ProvenanceSnapshotRef,
  type ProvenanceTrace,
} from './types';

/** Thrown for an invalid fact id / fact kind or a fact absent from the supplied data. */
export class ProvenanceLookupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProvenanceLookupError';
  }
}

type Fact = SnapshotEntity | SnapshotRelationship;

function requireFactId(id: unknown): string {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new ProvenanceLookupError('fact id must be a non-empty, non-blank string');
  }
  return id;
}

function requireFactKind(kind: unknown): ProvenanceFactKind {
  if (kind !== 'entity' && kind !== 'relationship') {
    throw new ProvenanceLookupError(`fact kind must be "entity" or "relationship", got ${String(kind)}`);
  }
  return kind;
}

/** Deep copy so a trace never aliases (or lets callers mutate) the input. */
function copySources(sources: readonly SourceRef[]): SourceRef[] {
  return structuredClone(sources) as SourceRef[];
}

function evidence(role: ProvenanceEvidence['role'], snapshot: ProvenanceSnapshotRef, fact: Fact): ProvenanceEvidence {
  return {role, snapshot: {snapshotId: snapshot.snapshotId, fingerprint: snapshot.fingerprint}, sources: copySources(fact.sources)};
}

function findFact<T extends {id: string}>(facts: readonly T[], id: string): T | undefined {
  return facts.find((f) => f.id === id);
}

function traceSnapshotFact(snapshot: CanonicalSnapshot, factKind: ProvenanceFactKind, id: string): ProvenanceTrace {
  const factId = requireFactId(id);
  const normalized = normalizeSnapshot(snapshot);
  const fact: Fact | undefined = findFact<Fact>(factKind === 'entity' ? normalized.entities : normalized.relationships, factId);
  if (fact === undefined) {
    throw new ProvenanceLookupError(`${factKind} "${factId}" not found in snapshot "${normalized.metadata.snapshotId}"`);
  }
  const ref = {snapshotId: normalized.metadata.snapshotId, fingerprint: snapshotFingerprint(normalized)};
  return {
    schema: PROVENANCE_SCHEMA,
    fact: {id: fact.id, factKind, kind: fact.kind},
    evidence: [evidence('snapshot', ref, fact)],
  };
}

/** Trace of a canonical entity in a snapshot: its normalized source refs, unchanged. */
export function traceEntity(snapshot: CanonicalSnapshot, entityId: string): ProvenanceTrace {
  return traceSnapshotFact(snapshot, 'entity', entityId);
}

/** Trace of a canonical relationship in a snapshot: its normalized source refs, unchanged. */
export function traceRelationship(snapshot: CanonicalSnapshot, relationshipId: string): ProvenanceTrace {
  return traceSnapshotFact(snapshot, 'relationship', relationshipId);
}

interface ComparisonView {
  source: ProvenanceComparison['source'];
  /** Before / reference side. */
  first: {role: 'before' | 'reference'; ref: ProvenanceSnapshotRef};
  /** After / observed side. */
  second: {role: 'after' | 'observed'; ref: ProvenanceSnapshotRef};
  onlySecond: readonly Fact[];
  stateOnlySecond: ProvenanceComparison['state'];
  onlyFirst: readonly Fact[];
  stateOnlyFirst: ProvenanceComparison['state'];
  modified: readonly {id: string; changedFields: readonly string[]; before: Fact; after: Fact}[];
}

function traceComparisonFact(v: ComparisonView, factKind: ProvenanceFactKind, id: string): ProvenanceTrace {
  const added = findFact(v.onlySecond, id);
  if (added !== undefined) {
    return {
      schema: PROVENANCE_SCHEMA,
      fact: {id: added.id, factKind, kind: added.kind},
      comparison: {source: v.source, state: v.stateOnlySecond},
      evidence: [evidence(v.second.role, v.second.ref, added)],
    };
  }
  const removed = findFact(v.onlyFirst, id);
  if (removed !== undefined) {
    return {
      schema: PROVENANCE_SCHEMA,
      fact: {id: removed.id, factKind, kind: removed.kind},
      comparison: {source: v.source, state: v.stateOnlyFirst},
      evidence: [evidence(v.first.role, v.first.ref, removed)],
    };
  }
  const m = findFact(v.modified, id);
  if (m !== undefined) {
    return {
      schema: PROVENANCE_SCHEMA,
      fact: {id: m.id, factKind, kind: m.after.kind},
      comparison: {source: v.source, state: 'modified', changedFields: [...m.changedFields]},
      evidence: [evidence(v.first.role, v.first.ref, m.before), evidence(v.second.role, v.second.ref, m.after)],
    };
  }
  throw new ProvenanceLookupError(
    `${factKind} "${id}" not found in ${v.source} result (unchanged facts carry no comparison context)`,
  );
}

/** Trace of a fact appearing as added / removed / modified in a `CanonicalDiff`. */
export function traceDiffFact(diff: CanonicalDiff, factKind: ProvenanceFactKind, factId: string): ProvenanceTrace {
  const kind = requireFactKind(factKind);
  const id = requireFactId(factId);
  const c = kind === 'entity' ? diff.entities : diff.relationships;
  return traceComparisonFact(
    {
      source: 'diff',
      first: {role: 'before', ref: diff.before},
      second: {role: 'after', ref: diff.after},
      onlySecond: c.added,
      stateOnlySecond: 'added',
      onlyFirst: c.removed,
      stateOnlyFirst: 'removed',
      modified: c.modified,
    },
    kind,
    id,
  );
}

/** Trace of a fact appearing as observedOnly / absentFromObserved / modified in a `CanonicalDivergence`. */
export function traceDivergenceFact(divergence: CanonicalDivergence, factKind: ProvenanceFactKind, factId: string): ProvenanceTrace {
  const kind = requireFactKind(factKind);
  const id = requireFactId(factId);
  const c = kind === 'entity' ? divergence.entities : divergence.relationships;
  return traceComparisonFact(
    {
      source: 'divergence',
      first: {role: 'reference', ref: divergence.reference},
      second: {role: 'observed', ref: divergence.observed},
      onlySecond: c.observedOnly,
      stateOnlySecond: 'observedOnly',
      onlyFirst: c.absentFromObserved,
      stateOnlyFirst: 'absentFromObserved',
      modified: c.modified,
    },
    kind,
    id,
  );
}
