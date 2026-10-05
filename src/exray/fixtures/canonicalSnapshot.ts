import {SNAPSHOT_SCHEMA, type CanonicalSnapshot} from '../model';

/**
 * PROTOTYPE FICTION (ILLUSTRATIVE). A tiny invented canonical snapshot. Nothing
 * here describes a real product, customer or source system.
 */
export const canonicalSnapshotFixture: CanonicalSnapshot = {
  metadata: {
    schema: SNAPSHOT_SCHEMA,
    snapshotId: 'snap-fictional-001',
    scopeId: 'scope-fictional-intake',
    sourceId: 'fictional-source',
    capturedAt: '2026-10-05T00:00:00Z',
  },
  entities: [
    {
      id: 'intake-service',
      kind: 'service',
      name: 'Intake Service',
      description: 'Accepts incoming requests',
      attributes: {tier: 'edge', replicas: 2},
      sources: [{sourceId: 'fictional-source', nativeType: 'fictional-type-a', nativeId: 'a-001'}],
    },
    {
      id: 'validation-runtime',
      kind: 'runtime',
      name: 'Validation Runtime',
      attributes: {retries: 3, stages: ['parse', 'check']},
      sources: [{sourceId: 'fictional-source', nativeType: 'fictional-type-b', nativeId: 'b-001'}],
    },
    {
      id: 'ledger-store',
      kind: 'datastore',
      name: 'Ledger Store',
      sources: [{sourceId: 'fictional-source', nativeType: 'fictional-type-c', nativeId: 'c-001'}],
    },
  ],
  relationships: [
    {
      id: 'intake-calls-validation',
      kind: 'calls',
      from: 'intake-service',
      to: 'validation-runtime',
      sources: [{sourceId: 'fictional-source', nativeId: 'r-001'}],
    },
    {
      id: 'validation-writes-ledger',
      kind: 'writes',
      from: 'validation-runtime',
      to: 'ledger-store',
      attributes: {mode: 'append'},
      sources: [{sourceId: 'fictional-source', nativeId: 'r-002'}],
    },
  ],
};
