// M3-D2 diagnostic view model. Derived only from two real CanonicalSnapshot
// values, the real divergeSnapshots result and real provenance traces
// (traceDivergenceFact). A subject's state comes solely from membership in
// divergence.{entities,relationships}.{observedOnly,absentFromObserved,modified};
// its evidence comes solely from the trace. The trace is cross-checked against the
// divergence payload, and any disagreement throws. Nothing here infers rename,
// cause, impact, risk, severity, confidence or ownership. Not an EvidenceBundle.
import type {CanonicalDivergence} from '../../../src/exray/divergence';
import {normalizeSnapshot, snapshotFingerprint, type CanonicalSnapshot, type SourceRef} from '../../../src/exray/model';
import {PROVENANCE_SCHEMA, traceDivergenceFact, type ProvenanceFactKind, type ProvenanceTrace} from '../../../src/exray/provenance';
import {stableStringify} from '../../../src/exray/utils';

export type DivergenceState = 'observedOnly' | 'absentFromObserved' | 'modified';
export type Side = 'reference' | 'observed';

export interface SnapshotIdentity {
  snapshotId: string;
  fingerprint: string;
}

/** A source ref exactly as carried; optional parts stay absent. */
export interface AnchorView {
  sourceId: string;
  nativeType?: string;
  nativeId?: string;
  /** stableStringify of SourceRef.metadata when carried. */
  metadata?: string;
}

export interface ChangedValueView {
  field: string;
  reference: string;
  observed: string;
}

export interface SideView {
  side: Side;
  snapshot: SnapshotIdentity;
  /** False when the fact is not present on this side (no evidence exists). */
  present: boolean;
  /** Trace evidence on this side, in carried order; empty iff !present. */
  anchors: AnchorView[];
  /** Present only for modified facts, one per changed field, in changedFields order. */
  values: ChangedValueView[];
}

export interface ContextNode {
  id: string;
  name: string;
}
export interface ContextEdge {
  id: string;
  kind: string;
  from: string;
  to: string;
}

export interface InspectionView {
  factKind: ProvenanceFactKind;
  factId: string;
  /** Canonical kind carried by the trace. */
  kind: string;
  /** Entity name, or "from → to" for a relationship (from the fact itself). */
  label: string;
  state: DivergenceState;
  changedFields: string[];
  /** Always [reference, observed]. */
  sides: [SideView, SideView];
  context: {nodes: ContextNode[]; edges: ContextEdge[]};
}

export interface InspectionViewModel {
  divergenceSchema: string;
  provenanceSchema: string;
  reference: SnapshotIdentity;
  observed: SnapshotIdentity;
  views: InspectionView[];
}

export interface Subject {
  factKind: ProvenanceFactKind;
  factId: string;
}

const MISSING = '—';
const byId = (a: {id: string}, b: {id: string}): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const show = (v: unknown): string => (v === undefined ? MISSING : typeof v === 'string' ? v : stableStringify(v));

function anchorOf(s: SourceRef): AnchorView {
  const a: AnchorView = {sourceId: s.sourceId};
  if (s.nativeType !== undefined) a.nativeType = s.nativeType;
  if (s.nativeId !== undefined) a.nativeId = s.nativeId;
  if (s.metadata !== undefined) a.metadata = stableStringify(s.metadata);
  return a;
}

interface Located {
  state: DivergenceState;
  label: string;
  /** Present only for modifications: per-field before/after read from the payload. */
  values: ChangedValueView[];
  changedFields: string[];
}

/** State from divergence collection membership only. */
function locate(divergence: CanonicalDivergence, factKind: ProvenanceFactKind, id: string): Located {
  const labelOf = (f: {name?: string; from?: string; to?: string}): string => f.name ?? `${f.from} → ${f.to}`;
  const c = factKind === 'entity' ? divergence.entities : divergence.relationships;
  const only = (c.observedOnly as Array<{id: string}>).find((f) => f.id === id);
  if (only) return {state: 'observedOnly', label: labelOf(only as never), values: [], changedFields: []};
  const absent = (c.absentFromObserved as Array<{id: string}>).find((f) => f.id === id);
  if (absent) return {state: 'absentFromObserved', label: labelOf(absent as never), values: [], changedFields: []};
  const m = (c.modified as Array<{id: string; changedFields: readonly string[]; before: object; after: object}>).find((x) => x.id === id);
  if (m) {
    const get = (o: object, f: string): unknown => (o as Record<string, unknown>)[f];
    return {
      state: 'modified',
      label: labelOf(m.after as never),
      changedFields: [...m.changedFields],
      values: m.changedFields.map((field) => ({field, reference: show(get(m.before, field)), observed: show(get(m.after, field))})),
    };
  }
  throw new Error(`${factKind} "${id}" is not in the divergence result`);
}

function sideViews(trace: ProvenanceTrace, divergence: CanonicalDivergence, values: ChangedValueView[]): [SideView, SideView] {
  const mk = (side: Side, snapshot: SnapshotIdentity): SideView => {
    const ev = trace.evidence.find((e) => e.role === side);
    if (ev && (ev.snapshot.snapshotId !== snapshot.snapshotId || ev.snapshot.fingerprint !== snapshot.fingerprint)) {
      throw new Error(`trace evidence snapshot for ${side} disagrees with the divergence`);
    }
    return {
      side,
      snapshot: {snapshotId: snapshot.snapshotId, fingerprint: snapshot.fingerprint},
      present: ev !== undefined,
      anchors: ev ? ev.sources.map(anchorOf) : [],
      values: ev ? values : [],
    };
  };
  return [mk('reference', divergence.reference), mk('observed', divergence.observed)];
}

export function buildInspectionViewModel(
  reference: CanonicalSnapshot,
  observed: CanonicalSnapshot,
  divergence: CanonicalDivergence,
  subjects: readonly Subject[],
): InspectionViewModel {
  const ref = normalizeSnapshot(reference);
  const obs = normalizeSnapshot(observed);
  // Identity is snapshotId AND the deterministic fingerprint of the normalized graph.
  const matches = (s: CanonicalSnapshot, r: SnapshotIdentity): boolean =>
    s.metadata.snapshotId === r.snapshotId && snapshotFingerprint(s) === r.fingerprint;
  if (!matches(ref, divergence.reference) || !matches(obs, divergence.observed)) {
    throw new Error('snapshots do not match the divergence refs (snapshotId and fingerprint)');
  }

  // Quiet context: union of both snapshots' facts, observed preferred.
  const nodes = new Map<string, ContextNode>();
  for (const e of [...ref.entities, ...obs.entities]) nodes.set(e.id, {id: e.id, name: e.name});
  const edges = new Map<string, ContextEdge>();
  for (const r of [...ref.relationships, ...obs.relationships]) edges.set(r.id, {id: r.id, kind: r.kind, from: r.from, to: r.to});
  const context = {nodes: [...nodes.values()].sort(byId), edges: [...edges.values()].sort(byId)};

  const views: InspectionView[] = subjects.map(({factKind, factId}) => {
    const located = locate(divergence, factKind, factId);
    const trace = traceDivergenceFact(divergence, factKind, factId);
    // Cross-check the trace against the divergence payload.
    if (trace.comparison?.source !== 'divergence' || trace.comparison.state !== located.state) {
      throw new Error(`trace state disagrees with divergence membership for ${factId}`);
    }
    if (stableStringify(trace.comparison.changedFields ?? []) !== stableStringify(located.changedFields)) {
      throw new Error(`trace changedFields disagree with divergence payload for ${factId}`);
    }
    const sides = sideViews(trace, divergence, located.values);
    const expected = located.state === 'modified' ? 2 : 1;
    if (trace.evidence.length !== expected) throw new Error(`unexpected evidence count for ${factId}`);
    return {
      factKind,
      factId,
      kind: trace.fact.kind,
      label: located.label,
      state: located.state,
      changedFields: located.changedFields,
      sides,
      context: {nodes: context.nodes, edges: context.edges},
    };
  });

  return {
    divergenceSchema: divergence.schema,
    provenanceSchema: PROVENANCE_SCHEMA,
    reference: {snapshotId: divergence.reference.snapshotId, fingerprint: divergence.reference.fingerprint},
    observed: {snapshotId: divergence.observed.snapshotId, fingerprint: divergence.observed.fingerprint},
    views,
  };
}
