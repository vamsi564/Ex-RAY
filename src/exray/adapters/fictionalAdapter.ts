import type {JsonObject, SnapshotEntity, SnapshotRelationship} from '../model';
import type {SourceAdapter} from './types';

/**
 * PROTOTYPE FICTION (ILLUSTRATIVE). An invented native source shape with its
 * own codes, ids and property names, deliberately unlike the canonical model.
 * It describes no real product or platform.
 */
export interface FictionalNativeRecord {
  oid: string;
  /** Native object code: 'SVC' | 'RTM' | 'DST'. */
  otype: string;
  label: string;
  note?: string;
  props?: {tier_cd?: string; replica_n?: number; stage_list?: string[]};
}

export interface FictionalNativeLink {
  lid: string;
  from_oid: string;
  to_oid: string;
  /** Native link code: 'INV' | 'PUT'. */
  ltype: string;
}

export interface FictionalNativeInput {
  records: FictionalNativeRecord[];
  links: FictionalNativeLink[];
}

export const FICTIONAL_SOURCE_ID = 'fictional-native-source';

const ENTITY_KINDS: Readonly<Record<string, string>> = {SVC: 'service', RTM: 'runtime', DST: 'datastore'};
const RELATIONSHIP_KINDS: Readonly<Record<string, string>> = {INV: 'calls', PUT: 'writes'};

function lookup(table: Readonly<Record<string, string>>, code: string, what: string): string {
  if (!Object.prototype.hasOwnProperty.call(table, code)) {
    throw new Error(`unmapped fictional native ${what} code "${code}"`);
  }
  return table[code];
}

function mapEntity(r: FictionalNativeRecord): SnapshotEntity {
  const attributes: JsonObject = {};
  if (r.props?.tier_cd !== undefined) attributes.tier = r.props.tier_cd;
  if (r.props?.replica_n !== undefined) attributes.replicas = r.props.replica_n;
  if (r.props?.stage_list !== undefined) attributes.stages = [...r.props.stage_list];
  const entity: SnapshotEntity = {
    id: r.oid,
    kind: lookup(ENTITY_KINDS, r.otype, 'object'),
    name: r.label,
    sources: [{sourceId: FICTIONAL_SOURCE_ID, nativeType: r.otype, nativeId: r.oid}],
  };
  if (r.note !== undefined) entity.description = r.note;
  if (Object.keys(attributes).length > 0) entity.attributes = attributes;
  return entity;
}

function mapRelationship(l: FictionalNativeLink): SnapshotRelationship {
  return {
    id: l.lid,
    kind: lookup(RELATIONSHIP_KINDS, l.ltype, 'link'),
    from: l.from_oid,
    to: l.to_oid,
    sources: [{sourceId: FICTIONAL_SOURCE_ID, nativeType: l.ltype, nativeId: l.lid}],
  };
}

/** Pure mapping; record order is not significant (normalization sorts by id). */
export const fictionalAdapter: SourceAdapter<FictionalNativeInput> = {
  sourceId: FICTIONAL_SOURCE_ID,
  map: (input) => ({
    entities: input.records.map(mapEntity),
    relationships: input.links.map(mapRelationship),
  }),
};

/** PROTOTYPE FICTION (ILLUSTRATIVE) captured input for tests and examples. */
export const fictionalNativeInputFixture: FictionalNativeInput = {
  records: [
    {oid: 'N-100', otype: 'SVC', label: 'Intake Service', note: 'Accepts incoming requests', props: {tier_cd: 'edge', replica_n: 2}},
    {oid: 'N-200', otype: 'RTM', label: 'Validation Runtime', props: {stage_list: ['parse', 'check']}},
    {oid: 'N-300', otype: 'DST', label: 'Ledger Store'},
  ],
  links: [
    {lid: 'L-1', from_oid: 'N-100', to_oid: 'N-200', ltype: 'INV'},
    {lid: 'L-2', from_oid: 'N-200', to_oid: 'N-300', ltype: 'PUT'},
  ],
};
