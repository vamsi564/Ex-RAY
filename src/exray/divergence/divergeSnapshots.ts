import {diffSnapshots, type FactChanges} from '../diff';
import type {CanonicalSnapshot} from '../model';
import {DIVERGENCE_SCHEMA, type CanonicalDivergence, type FactDivergence} from './types';

function toDivergence<TFact, TField extends string>(
  changes: FactChanges<TFact, TField>,
): FactDivergence<TFact, TField> {
  return {
    observedOnly: changes.added,
    absentFromObserved: changes.removed,
    modified: changes.modified,
  };
}

/**
 * Deterministic, vendor-neutral divergence of an observed snapshot from a
 * reference snapshot. Derived mechanically from `diffSnapshots(reference, observed)`:
 * `added` -> `observedOnly`, `removed` -> `absentFromObserved`, `modified` -> `modified`.
 * No matching logic of its own: facts match by canonical id only, source-only and
 * metadata-only differences create no divergence, and validation errors surface
 * from the canonical boundary. Inputs are never mutated.
 */
export function divergeSnapshots(reference: CanonicalSnapshot, observed: CanonicalSnapshot): CanonicalDivergence {
  const diff = diffSnapshots(reference, observed);
  return {
    schema: DIVERGENCE_SCHEMA,
    reference: diff.before,
    observed: diff.after,
    entities: toDivergence(diff.entities),
    relationships: toDivergence(diff.relationships),
  };
}
