import type {EntitySemanticField, FactModification, RelationshipSemanticField} from '../diff';
import type {SnapshotEntity, SnapshotRelationship} from '../model';

/** Bumping this is a visible break in every divergence result. */
export const DIVERGENCE_SCHEMA = 'exray-canonical-divergence@1';

/** Identifies one side of the comparison. Fingerprint is `snapshotFingerprint`. */
export interface DivergenceSnapshotRef {
  snapshotId: string;
  fingerprint: string;
}

export interface FactDivergence<TFact, TField extends string> {
  /** Facts present only in the observed snapshot (diff `added`), ordered by id. */
  observedOnly: TFact[];
  /** Reference facts absent from the observed snapshot (diff `removed`), ordered by id. */
  absentFromObserved: TFact[];
  /** Exact diff modification payloads (diff `modified`), ordered by id. */
  modified: FactModification<TFact, TField>[];
}

export interface CanonicalDivergence {
  schema: typeof DIVERGENCE_SCHEMA;
  reference: DivergenceSnapshotRef;
  observed: DivergenceSnapshotRef;
  entities: FactDivergence<SnapshotEntity, EntitySemanticField>;
  relationships: FactDivergence<SnapshotRelationship, RelationshipSemanticField>;
}
