import type {EvidenceBundle} from '../contracts';

/**
 * PROTOTYPE FICTION. Three components on one path and a single configuration
 * change. The values are invented and claim nothing about security, speed,
 * quality or outcomes.
 */
export const editorialEvidence: EvidenceBundle = {
  metadata: {
    bundleId: 'bundle-editorial-validation-001',
    customerId: 'editorial-fictional',
    snapshotId: 'snap-editorial-001',
    capturedAt: '2026-10-03T00:00:00Z',
    evidenceClass: 'fiction',
    baselineLabel: 'Before',
    targetLabel: 'After',
  },
  entities: [
    {id: 'intake-service', name: 'Intake Service', kind: 'service', description: 'Accepts incoming orders'},
    {id: 'validation-runtime', name: 'Validation Runtime', kind: 'runtime', description: 'Checks each order'},
    {id: 'ledger-store', name: 'Ledger Store', kind: 'datastore', description: 'Records accepted orders'},
  ],
  relationships: [
    {id: 'intake-calls-validation', from: 'intake-service', to: 'validation-runtime', kind: 'calls'},
    {id: 'validation-writes-ledger', from: 'validation-runtime', to: 'ledger-store', kind: 'writes'},
  ],
  changes: [
    {
      id: 'change-validation-mode',
      target: 'validation-runtime',
      state: 'modified',
      summary: 'validationMode changed from basic to schema',
      attribute: 'validationMode',
      before: 'basic',
      after: 'schema',
      source: {reference: 'prototype fixture', evidenceClass: 'fiction'},
    },
  ],
};
