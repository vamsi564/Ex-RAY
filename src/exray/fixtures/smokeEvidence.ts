import type {EvidenceBundle} from '../contracts';

/**
 * PROTOTYPE FICTION. The smallest architecture that exercises every element
 * type: two components, one relationship, one modification. Used by the
 * render verification harness; nothing here describes a real system.
 */
export const smokeEvidence: EvidenceBundle = {
  metadata: {
    bundleId: 'bundle-smoke-ledger-001',
    customerId: 'harness-fictional',
    snapshotId: 'snap-smoke-001',
    capturedAt: '2026-10-03T00:00:00Z',
    evidenceClass: 'fiction',
    baselineLabel: 'Before',
    targetLabel: 'After',
  },
  entities: [
    {id: 'intake-service', name: 'Intake Service', kind: 'service', description: 'Receives ledger entries'},
    {id: 'ledger-store', name: 'Ledger Store', kind: 'datastore', description: 'Keeps the entries'},
  ],
  relationships: [{id: 'intake-writes-ledger', from: 'intake-service', to: 'ledger-store', kind: 'writes'}],
  changes: [
    {
      id: 'change-ledger-index',
      target: 'ledger-store',
      state: 'modified',
      summary: 'Index rebuilt nightly instead of weekly',
      before: 'weekly',
      after: 'nightly',
      source: {reference: 'prototype fixture', evidenceClass: 'fiction'},
    },
  ],
};
