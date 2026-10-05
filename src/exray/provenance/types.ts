import type {SourceRef} from '../model';

/** Bumping this is a visible break in every provenance trace. */
export const PROVENANCE_SCHEMA = 'exray-provenance-trace@1';

export type ProvenanceFactKind = 'entity' | 'relationship';

/** Identifies a snapshot the evidence was read from. Fingerprint is `snapshotFingerprint`. */
export interface ProvenanceSnapshotRef {
  snapshotId: string;
  fingerprint: string;
}

/** Evidence linkage only: which side of a comparison the carried source refs belong to. */
export type ProvenanceEvidenceRole = 'snapshot' | 'before' | 'after' | 'reference' | 'observed';

/** Source refs carried verbatim by the canonical fact on one side of a comparison. */
export interface ProvenanceEvidence {
  role: ProvenanceEvidenceRole;
  /** Snapshot the carried source refs were read from. */
  snapshot: ProvenanceSnapshotRef;
  /** Exactly the normalized `sources` of the canonical fact, in carried order. */
  sources: SourceRef[];
}

/** Comparison context; absent for a plain snapshot trace. */
export interface ProvenanceComparison {
  source: 'diff' | 'divergence';
  /** Diff: added | removed | modified. Divergence: observedOnly | absentFromObserved | modified. */
  state: 'added' | 'removed' | 'modified' | 'observedOnly' | 'absentFromObserved';
  /** Exact `changedFields` of a real modification payload; absent otherwise. */
  changedFields?: string[];
}

export interface ProvenanceTrace {
  schema: typeof PROVENANCE_SCHEMA;
  fact: {
    id: string;
    factKind: ProvenanceFactKind;
    /** Canonical `kind` as carried by the fact (after/observed side for a modification). */
    kind: string;
  };
  comparison?: ProvenanceComparison;
  /** Ordered: before/reference side first, then after/observed side. */
  evidence: ProvenanceEvidence[];
}
