// M3-C3 technical evidence: two snapshots from the real adapter executor
// (fictional data) compared by the generic divergence contract. Bundled by generate.mjs.
import {executeAdapter, fictionalAdapter, fictionalNativeInputFixture, type SnapshotContext} from '../../../src/exray/adapters';
import {divergeSnapshots} from '../../../src/exray/divergence';
import {stableStringify} from '../../../src/exray/utils';

const ctx = (snapshotId: string): SnapshotContext => ({
  snapshotId,
  scopeId: 'scope-m3c3-fiction',
  capturedAt: '2026-10-05T00:00:00Z',
});

export function buildExample() {
  const reference = executeAdapter(fictionalAdapter, structuredClone(fictionalNativeInputFixture), ctx('m3c3-reference'));

  const input2 = structuredClone(fictionalNativeInputFixture);
  input2.records[0].label = 'Intake Gateway'; // modified: name
  input2.records[0].props = {tier_cd: 'edge', replica_n: 3}; // modified: attributes
  input2.records.push({oid: 'N-400', otype: 'DST', label: 'Audit Store'}); // observed-only entity
  input2.links = input2.links.filter((l) => l.lid !== 'L-1'); // relationship absent from observed
  input2.links.push({lid: 'L-3', from_oid: 'N-200', to_oid: 'N-400', ltype: 'PUT'}); // observed-only relationship
  const observed = executeAdapter(fictionalAdapter, input2, ctx('m3c3-observed'));

  const divergence = divergeSnapshots(reference.snapshot, observed.snapshot);
  return {
    referenceFingerprint: reference.snapshotFingerprint,
    observedFingerprint: observed.snapshotFingerprint,
    json: stableStringify(divergence, 2) + '\n',
  };
}
