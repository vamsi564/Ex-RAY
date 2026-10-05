import type {SnapshotEntity, SnapshotRelationship} from '../model';

/** Bumping this is a visible break in every diff result. */
export const DIFF_SCHEMA = 'exray-canonical-diff@1';

/** Identifies one side of the comparison. Fingerprint is `snapshotFingerprint`. */
export interface DiffSnapshotRef {
  snapshotId: string;
  fingerprint: string;
}

/**
 * Semantic fields, in the stable order used for `changedFields`.
 * `sources` is deliberately absent: provenance-only change classification is
 * FUTURE work (M3-C1 does not present it as a structural modification).
 */
export const ENTITY_SEMANTIC_FIELDS = ['kind', 'name', 'description', 'attributes'] as const;
export const RELATIONSHIP_SEMANTIC_FIELDS = ['kind', 'from', 'to', 'attributes'] as const;

export type EntitySemanticField = (typeof ENTITY_SEMANTIC_FIELDS)[number];
export type RelationshipSemanticField = (typeof RELATIONSHIP_SEMANTIC_FIELDS)[number];

/** A matched fact (same canonical id) whose semantic fields changed. */
export interface FactModification<TFact, TField extends string> {
  id: string;
  /** Subset of the semantic fields, in the documented order above. */
  changedFields: TField[];
  /** Full normalized facts, including source refs. */
  before: TFact;
  after: TFact;
}

export interface FactChanges<TFact, TField extends string> {
  /** Full normalized facts (with source refs), ordered by id. */
  added: TFact[];
  removed: TFact[];
  modified: FactModification<TFact, TField>[];
}

export interface CanonicalDiff {
  schema: typeof DIFF_SCHEMA;
  before: DiffSnapshotRef;
  after: DiffSnapshotRef;
  entities: FactChanges<SnapshotEntity, EntitySemanticField>;
  relationships: FactChanges<SnapshotRelationship, RelationshipSemanticField>;
}
