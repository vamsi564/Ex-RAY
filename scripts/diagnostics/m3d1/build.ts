// M3-D1 technical evidence: two snapshots from the real adapter executor
// (fictional data) -> divergence/diff -> provenance traces. Bundled by generate.mjs.
import {executeAdapter, fictionalAdapter, fictionalNativeInputFixture, type SnapshotContext} from '../../../src/exray/adapters';
import {diffSnapshots} from '../../../src/exray/diff';
import {divergeSnapshots} from '../../../src/exray/divergence';
import {traceDiffFact, traceDivergenceFact, traceEntity, traceRelationship} from '../../../src/exray/provenance';
import {stableStringify} from '../../../src/exray/utils';

const ctx = (snapshotId: string): SnapshotContext => ({
  snapshotId,
  scopeId: 'scope-m3d1-fiction',
  capturedAt: '2026-10-05T00:00:00Z',
});

export function buildExample() {
  const reference = executeAdapter(fictionalAdapter, structuredClone(fictionalNativeInputFixture), ctx('m3d1-reference'));

  const input2 = structuredClone(fictionalNativeInputFixture);
  input2.records[0].label = 'Intake Gateway'; // modified: name
  input2.records[0].props = {tier_cd: 'edge', replica_n: 3}; // modified: attributes
  input2.records.push({oid: 'N-400', otype: 'DST', label: 'Audit Store'}); // observed-only entity
  input2.links = input2.links.filter((l) => l.lid !== 'L-1'); // relationship absent from observed
  input2.links.push({lid: 'L-3', from_oid: 'N-200', to_oid: 'N-400', ltype: 'PUT'}); // observed-only relationship
  const observed = executeAdapter(fictionalAdapter, input2, ctx('m3d1-observed'));

  const divergence = divergeSnapshots(reference.snapshot, observed.snapshot);
  const diff = diffSnapshots(reference.snapshot, observed.snapshot);
  const example = {
    snapshotEntity: traceEntity(reference.snapshot, 'N-200'),
    snapshotRelationship: traceRelationship(reference.snapshot, 'L-2'),
    divergenceModifiedEntity: traceDivergenceFact(divergence, 'entity', 'N-100'),
    divergenceObservedOnlyEntity: traceDivergenceFact(divergence, 'entity', 'N-400'),
    divergenceAbsentRelationship: traceDivergenceFact(divergence, 'relationship', 'L-1'),
    diffAddedRelationship: traceDiffFact(diff, 'relationship', 'L-3'),
  };
  return {
    referenceFingerprint: reference.snapshotFingerprint,
    observedFingerprint: observed.snapshotFingerprint,
    json: stableStringify(example, 2) + '\n',
  };
}
