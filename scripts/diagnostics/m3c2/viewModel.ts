// M3-C2 diagnostic view model. Derived only from two real CanonicalSnapshot
// values and the real diffSnapshots result. A fact's change state comes solely
// from membership in diff.{entities,relationships}.{added,removed,modified};
// everything else present in a snapshot is "unchanged" context. Nothing here
// declares, renames, scores or infers a change. Not an EvidenceBundle.
import {ENTITY_SEMANTIC_FIELDS, type CanonicalDiff, type FactChanges} from '../../../src/exray/diff';
import type {CanonicalSnapshot, SourceRef} from '../../../src/exray/model';
import {stableStringify} from '../../../src/exray/utils';

export type ChangeState = 'added' | 'removed' | 'modified' | 'unchanged';

export interface AnchorView {
  sourceId: string;
  nativeType: string;
  nativeId: string;
}

export interface NodeView {
  id: string;
  kind: string;
  name: string;
  state: ChangeState;
  /** Verbatim from the diff's `changedFields` (empty unless modified). */
  changedFields: string[];
  anchors: AnchorView[];
}

export interface EdgeView {
  id: string;
  kind: string;
  from: string;
  to: string;
  state: ChangeState;
  changedFields: string[];
  anchors: AnchorView[];
}

export interface AttributeKeyView {
  key: string;
  before: string;
  after: string;
  changed: boolean;
}

export interface FieldView {
  field: string;
  /** True iff the diff lists this field in `changedFields`. */
  changed: boolean;
  before: string;
  after: string;
  /** Present for an `attributes` field that changed: per-key breakdown. */
  attributeKeys?: AttributeKeyView[];
}

export interface ModifiedDetailView {
  id: string;
  kind: string;
  name: string;
  fields: FieldView[];
  beforeAnchors: AnchorView[];
  afterAnchors: AnchorView[];
  /** Whether the preserved source refs are identical on both sides. */
  sourcesIdentical: boolean;
  /** Relationships (any state) that touch this entity. */
  incident: EdgeView[];
}

export interface Counts {
  added: number;
  removed: number;
  modified: number;
  unchanged: number;
}

export interface ChangeViewModel {
  diffSchema: string;
  before: {snapshotId: string; fingerprint: string};
  after: {snapshotId: string; fingerprint: string};
  entityCounts: Counts;
  relationshipCounts: Counts;
  nodes: NodeView[];
  edges: EdgeView[];
  /** One per entry of diff.entities.modified, in diff order. */
  details: ModifiedDetailView[];
}

const MISSING = '—';

const compareId = (a: {id: string}, b: {id: string}): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const anchorsOf = (sources: readonly SourceRef[]): AnchorView[] =>
  sources.map((s) => ({sourceId: s.sourceId, nativeType: s.nativeType ?? '', nativeId: s.nativeId ?? ''}));

function show(v: unknown): string {
  if (v === undefined) return MISSING;
  return typeof v === 'string' ? v : stableStringify(v);
}

function sameOptional(a: unknown, b: unknown): boolean {
  if (a === undefined || b === undefined) return a === b;
  return stableStringify(a) === stableStringify(b);
}

interface Classified<T> {
  fact: T;
  state: ChangeState;
  changedFields: string[];
}

/** State from diff membership only; unchanged context from the target snapshot. */
function classify<T extends {id: string}, F extends string>(
  targetFacts: readonly T[],
  changes: FactChanges<T, F>,
): Array<Classified<T>> {
  const out: Array<Classified<T>> = [];
  const seen = new Set<string>();
  for (const f of changes.added) {
    out.push({fact: f, state: 'added', changedFields: []});
    seen.add(f.id);
  }
  for (const f of changes.removed) {
    out.push({fact: f, state: 'removed', changedFields: []});
    seen.add(f.id);
  }
  for (const m of changes.modified) {
    out.push({fact: m.after, state: 'modified', changedFields: [...m.changedFields]});
    seen.add(m.id);
  }
  for (const f of targetFacts) {
    if (!seen.has(f.id)) out.push({fact: f, state: 'unchanged', changedFields: []});
  }
  return out.sort((a, b) => compareId(a.fact, b.fact));
}

function count<T>(items: ReadonlyArray<Classified<T>>): Counts {
  const c: Counts = {added: 0, removed: 0, modified: 0, unchanged: 0};
  for (const i of items) c[i.state] += 1;
  return c;
}

export function buildChangeViewModel(before: CanonicalSnapshot, after: CanonicalSnapshot, diff: CanonicalDiff): ChangeViewModel {
  const entities = classify(after.entities, diff.entities);
  const relationships = classify(after.relationships, diff.relationships);

  const nodes: NodeView[] = entities.map(({fact, state, changedFields}) => ({
    id: fact.id,
    kind: fact.kind,
    name: fact.name,
    state,
    changedFields,
    anchors: anchorsOf(fact.sources),
  }));
  const edges: EdgeView[] = relationships.map(({fact, state, changedFields}) => ({
    id: fact.id,
    kind: fact.kind,
    from: fact.from,
    to: fact.to,
    state,
    changedFields,
    anchors: anchorsOf(fact.sources),
  }));

  const details: ModifiedDetailView[] = diff.entities.modified.map((m) => {
    const fields: FieldView[] = ENTITY_SEMANTIC_FIELDS.map((field) => {
      const b = m.before[field];
      const a = m.after[field];
      const changed = m.changedFields.includes(field);
      const view: FieldView = {field, changed, before: show(b), after: show(a)};
      if (field === 'attributes' && changed) {
        const bo = (b ?? {}) as Record<string, unknown>;
        const ao = (a ?? {}) as Record<string, unknown>;
        const keys = [...new Set([...Object.keys(bo), ...Object.keys(ao)])].sort();
        view.attributeKeys = keys.map((key) => ({
          key,
          before: show(bo[key]),
          after: show(ao[key]),
          changed: !sameOptional(bo[key], ao[key]),
        }));
      }
      return view;
    });
    return {
      id: m.id,
      kind: m.after.kind,
      name: m.after.name,
      fields,
      beforeAnchors: anchorsOf(m.before.sources),
      afterAnchors: anchorsOf(m.after.sources),
      sourcesIdentical: stableStringify(m.before.sources) === stableStringify(m.after.sources),
      incident: edges.filter((e) => e.from === m.id || e.to === m.id),
    };
  });

  return {
    diffSchema: diff.schema,
    before: {snapshotId: diff.before.snapshotId, fingerprint: diff.before.fingerprint},
    after: {snapshotId: diff.after.snapshotId, fingerprint: diff.after.fingerprint},
    entityCounts: count(entities),
    relationshipCounts: count(relationships),
    nodes,
    edges,
    details,
  };
}
