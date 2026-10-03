import type {EvidenceBundle} from '../contracts';

/**
 * PROTOTYPE FICTION. A tiny invented architecture used only to prove the
 * compiler pipeline. Nothing here describes a real product or customer.
 */
export const sampleEvidence: EvidenceBundle = {
  metadata: {
    bundleId: 'bundle-acme-order-path-001',
    customerId: 'acme-fictional',
    snapshotId: 'snap-2026-10-03',
    capturedAt: '2026-10-03T00:00:00Z',
    evidenceClass: 'fiction',
    baselineLabel: 'Release 1.4',
    targetLabel: 'Release 1.5',
  },
  entities: [
    {id: 'api-gateway', name: 'API Gateway', kind: 'gateway', description: 'Accepts order requests'},
    {id: 'order-runtime', name: 'Order Runtime', kind: 'runtime', description: 'Validates and processes orders'},
    {id: 'orders-db', name: 'Orders Database', kind: 'datastore', description: 'Stores order records'},
  ],
  relationships: [
    {id: 'gateway-calls-runtime', from: 'api-gateway', to: 'order-runtime', kind: 'calls'},
    {id: 'runtime-writes-db', from: 'order-runtime', to: 'orders-db', kind: 'writes'},
  ],
  changes: [
    {
      id: 'change-runtime-retry',
      target: 'order-runtime',
      state: 'modified',
      summary: 'Retry policy raised from 3 to 5 attempts',
      before: '3 attempts',
      after: '5 attempts',
      source: {reference: 'prototype fixture', evidenceClass: 'fiction'},
    },
  ],
};
