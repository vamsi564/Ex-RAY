import {normalizeSnapshot, snapshotFingerprint, type CanonicalSnapshot} from '../model';
import {stableStringify} from '../utils';
import {
  DIFF_SCHEMA,
  ENTITY_SEMANTIC_FIELDS,
  RELATIONSHIP_SEMANTIC_FIELDS,
  type CanonicalDiff,
  type FactChanges,
} from './types';

/** Structural equality of optional JSON-compatible values (key order ignored). */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === undefined || b === undefined) return a === b;
  return stableStringify(a) === stableStringify(b);
}

function compareIds(a: {id: string}, b: {id: string}): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function diffFacts<TFact extends {id: string}, TField extends keyof TFact & string>(
  before: readonly TFact[],
  after: readonly TFact[],
  fields: readonly TField[],
): FactChanges<TFact, TField> {
  const beforeById = new Map(before.map((f) => [f.id, f]));
  const afterById = new Map(after.map((f) => [f.id, f]));
  const changes: FactChanges<TFact, TField> = {added: [], removed: [], modified: []};

  for (const b of before) {
    const a = afterById.get(b.id);
    if (a === undefined) {
      changes.removed.push(b);
      continue;
    }
    const changedFields = fields.filter((field) => !sameValue(b[field], a[field]));
    if (changedFields.length > 0) changes.modified.push({id: b.id, changedFields, before: b, after: a});
  }
  for (const a of after) {
    if (!beforeById.has(a.id)) changes.added.push(a);
  }

  changes.added.sort(compareIds);
  changes.removed.sort(compareIds);
  changes.modified.sort(compareIds);
  return changes;
}

/**
 * Deterministic, vendor-neutral diff of two canonical snapshots.
 *
 * Both inputs go through the canonical validation/normalization boundary
 * (`SnapshotValidationError` on invalid input); inputs are never mutated.
 * Facts match by canonical `id` only: no rename detection or fuzzy matching.
 * Entities are modified on `kind | name | description | attributes`;
 * relationships on `kind | from | to | attributes`. Source refs are preserved on
 * returned facts but never classify a modification on their own, and snapshot
 * metadata differences create no graph changes (provenance-only and metadata
 * deltas are future work). Callers own id compatibility between snapshots.
 */
export function diffSnapshots(before: CanonicalSnapshot, after: CanonicalSnapshot): CanonicalDiff {
  const b = normalizeSnapshot(before);
  const a = normalizeSnapshot(after);
  return {
    schema: DIFF_SCHEMA,
    before: {snapshotId: b.metadata.snapshotId, fingerprint: snapshotFingerprint(b)},
    after: {snapshotId: a.metadata.snapshotId, fingerprint: snapshotFingerprint(a)},
    entities: diffFacts(b.entities, a.entities, ENTITY_SEMANTIC_FIELDS),
    relationships: diffFacts(b.relationships, a.relationships, RELATIONSHIP_SEMANTIC_FIELDS),
  };
}
