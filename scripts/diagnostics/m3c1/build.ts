// M3-C1 technical evidence: two snapshots from the real adapter executor
// (fictional data) compared by the generic diff engine. Bundled by generate.mjs.
import {executeAdapter, fictionalAdapter, fictionalNativeInputFixture, type SnapshotContext} from '../../../src/exray/adapters';
import {diffSnapshots} from '../../../src/exray/diff';
import {stableStringify} from '../../../src/exray/utils';

const ctx = (snapshotId: string): SnapshotContext => ({
  snapshotId,
  scopeId: 'scope-m3c1-fiction',
  capturedAt: '2026-10-05T00:00:00Z',
});

export function buildExample() {
  const before = executeAdapter(fictionalAdapter, structuredClone(fictionalNativeInputFixture), ctx('m3c1-before'));

  const input2 = structuredClone(fictionalNativeInputFixture);
  input2.records[0].label = 'Intake Gateway'; // modified: name
  input2.records[0].props = {tier_cd: 'edge', replica_n: 3}; // modified: attributes
  input2.records.push({oid: 'N-400', otype: 'DST', label: 'Audit Store'}); // added entity
  input2.links = input2.links.filter((l) => l.lid !== 'L-1'); // removed relationship
  input2.links.push({lid: 'L-3', from_oid: 'N-200', to_oid: 'N-400', ltype: 'PUT'}); // added relationship
  const after = executeAdapter(fictionalAdapter, input2, ctx('m3c1-after'));

  const diff = diffSnapshots(before.snapshot, after.snapshot);
  return {
    beforeFingerprint: before.snapshotFingerprint,
    afterFingerprint: after.snapshotFingerprint,
    json: stableStringify(diff, 2) + '\n',
  };
}
