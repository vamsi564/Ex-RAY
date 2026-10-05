import type {CanonicalSnapshot} from '../model';

/**
 * PROTOTYPE FICTION (ILLUSTRATIVE). A tiny canonical snapshot for tests. Every
 * name, id and native label is invented and describes no real system or
 * platform behaviour.
 */
export const canonicalSnapshotFixture: CanonicalSnapshot = {
  metadata: {
    schema: 'exray-canonical-snapshot@1',
    snapshotId: 'snap-canonical-001',
    scopeId: 'scope-fictional-ledger',
    sourceSystem: 'fictional-source',
    capturedAt: '2026-10-05T00:00:00Z',
  },
  entities: [
    {
      id: 'intake-service',
      kind: 'service',
      name: 'Intake Service',
      description: 'Receives ledger entries',
      attributes: {tier: 'edge', replicas: 2, tags: ['public', 'stateless']},
      sources: [{sourceId: 'fictional-source', nativeType: 'widget', nativeId: 'w-100'}],
    },
    {
      id: 'validation-runtime',
      kind: 'runtime',
      name: 'Validation Runtime',
      attributes: {language: 'fictional-lang'},
      sources: [{sourceId: 'fictional-source', nativeType: 'gadget', nativeId: 'g-200'}],
    },
    {
      id: 'ledger-store',
      kind: 'datastore',
      name: 'Ledger Store',
      attributes: {retentionDays: 90},
      sources: [{sourceId: 'fictional-source', nativeType: 'vault', nativeId: 'v-300'}],
    },
  ],
  relationships: [
    {
      id: 'intake-calls-validation',
      kind: 'calls',
      from: 'intake-service',
      to: 'validation-runtime',
      sources: [{sourceId: 'fictional-source', nativeId: 'l-1'}],
    },
    {
      id: 'validation-writes-ledger',
      kind: 'writes',
      from: 'validation-runtime',
      to: 'ledger-store',
      attributes: {mode: 'append'},
      sources: [{sourceId: 'fictional-source', nativeId: 'l-2'}],
    },
  ],
};
