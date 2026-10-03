/**
 * EvidenceBundle: business facts only.
 *
 * What exists, how it is related, what changed between two snapshots, and
 * where that knowledge came from. Nothing in this file knows about stories,
 * scenes, cameras, colours or Motion Canvas.
 */

/** Generic architecture vocabulary. Not product-specific. */
export type EntityKind =
  | 'gateway'
  | 'service'
  | 'runtime'
  | 'datastore'
  | 'queue'
  | 'external'
  | 'unknown';

export interface EvidenceEntity {
  id: string;
  name: string;
  kind: EntityKind;
  /** One line a reader would recognise the component by. */
  description?: string;
  tags?: string[];
}

export type RelationshipKind = 'calls' | 'reads' | 'writes' | 'depends-on' | 'contains';

export interface EvidenceRelationship {
  id: string;
  /** Entity id on the owning / calling side. */
  from: string;
  /** Entity id on the receiving side. */
  to: string;
  kind: RelationshipKind;
  label?: string;
}

/** UNCHANGED is the absence of a change record. */
export type ChangeState = 'added' | 'modified' | 'removed';

/**
 * Evidence classes from the project's evidence model:
 *   fact      - supported by documentation, approved material or repository evidence
 *   fiction   - invented only to prove a visual grammar (must be marked ILLUSTRATIVE)
 *   inference - a reasonable interpretation that is not directly supported
 */
export type EvidenceClass = 'fact' | 'fiction' | 'inference';

export interface EvidenceSource {
  /** Where the claim comes from: a document, ticket, table, or "prototype fixture". */
  reference: string;
  evidenceClass: EvidenceClass;
}

export interface EvidenceChange {
  id: string;
  /** Id of the entity or relationship that changed. */
  target: string;
  state: ChangeState;
  /** One sentence, in business terms. */
  summary: string;
  /** The configuration attribute or property that changed, e.g. "validationMode". */
  attribute?: string;
  before?: string;
  after?: string;
  source?: EvidenceSource;
}

export interface EvidenceMetadata {
  bundleId: string;
  customerId: string;
  /** Identifies the comparison this bundle describes (e.g. a snapshot or release pair). */
  snapshotId: string;
  /** ISO-8601 timestamp of when the evidence was captured. */
  capturedAt: string;
  /** The dominant evidence class of the whole bundle. */
  evidenceClass: EvidenceClass;
  baselineLabel?: string;
  targetLabel?: string;
}

export interface EvidenceBundle {
  metadata: EvidenceMetadata;
  entities: EvidenceEntity[];
  relationships: EvidenceRelationship[];
  changes: EvidenceChange[];
}
