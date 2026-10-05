import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {executeAdapter, fictionalAdapter, fictionalNativeInputFixture, type SnapshotContext} from '../src/exray/adapters';
import {diffSnapshots} from '../src/exray/diff';
import {divergeSnapshots} from '../src/exray/divergence';
import {SNAPSHOT_SCHEMA, normalizeSnapshot, snapshotFingerprint, SnapshotValidationError, type CanonicalSnapshot} from '../src/exray/model';
import {
  PROVENANCE_SCHEMA,
  ProvenanceLookupError,
  traceDiffFact,
  traceDivergenceFact,
  traceEntity,
  traceRelationship,
} from '../src/exray/provenance';
import {stableStringify} from '../src/exray/utils';

/** Fictional data only. */
const base = (): CanonicalSnapshot => ({
  metadata: {schema: SNAPSHOT_SCHEMA, snapshotId: 'snap-a', scopeId: 'scope-x', sourceId: 'src-x', capturedAt: '2026-01-01T00:00:00Z'},
  entities: [
    {
      id: 'e1',
      kind: 'service',
      name: 'Alpha',
      sources: [
        {sourceId: 'src-b', nativeType: 'T2', nativeId: 'n-2', metadata: {z: 1, a: {y: 2, b: 3}}},
        {sourceId: 'src-a', nativeType: 'T1', nativeId: 'n-1'},
        {sourceId: 'src-a', nativeType: 'T1', nativeId: 'n-1'},
      ],
    },
    {id: 'e2', kind: 'runtime', name: 'Beta', sources: [{sourceId: 'src-x'}]},
    {id: 'e3', kind: 'datastore', name: 'Gamma', sources: [{sourceId: 'src-x', nativeId: 'n-3'}]},
  ],
  relationships: [
    {id: 'r1', kind: 'calls', from: 'e1', to: 'e2', attributes: {w: 1}, sources: [{sourceId: 'src-p', nativeId: 'p-1'}, {sourceId: 'src-q', nativeType: 'L'}]},
    {id: 'r2', kind: 'writes', from: 'e2', to: 'e3', sources: [{sourceId: 'src-x'}]},
  ],
});
const second = (mutate: (s: CanonicalSnapshot) => void): CanonicalSnapshot => {
  const s = base();
  s.metadata.snapshotId = 'snap-b';
  mutate(s);
  return s;
};
const changed = second((s) => {
  s.entities[0].name = 'Alpha2';
  s.entities[0].sources = [{sourceId: 'src-c', nativeId: 'n-9'}];
  s.entities.push({id: 'e4', kind: 'service', name: 'Delta', sources: [{sourceId: 'src-d', nativeId: 'n-4'}, {sourceId: 'src-d2'}]});
  s.entities = s.entities.filter((e) => e.id !== 'e3');
  s.relationships = s.relationships.filter((r) => r.id !== 'r2');
  s.relationships[0].attributes = {w: 2};
  s.relationships.push({id: 'r3', kind: 'calls', from: 'e4', to: 'e1', sources: [{sourceId: 'src-r', nativeId: 'r-3'}]});
});

test('entity trace preserves all normalized source refs in carried order, incl. duplicates', () => {
  const s = base();
  const t = traceEntity(s, 'e1');
  assert.equal(t.schema, PROVENANCE_SCHEMA);
  assert.equal(t.schema, 'exray-provenance-trace@1');
  assert.deepEqual(t.fact, {id: 'e1', factKind: 'entity', kind: 'service'});
  assert.equal(t.comparison, undefined);
  assert.equal(t.evidence.length, 1);
  assert.equal(t.evidence[0].role, 'snapshot');
  assert.deepEqual(t.evidence[0].snapshot, {snapshotId: 'snap-a', fingerprint: snapshotFingerprint(s)});
  assert.deepEqual(t.evidence[0].sources, normalizeSnapshot(s).entities[0].sources);
  assert.equal(t.evidence[0].sources.length, 3);
});

test('relationship trace preserves all normalized source refs', () => {
  const t = traceRelationship(base(), 'r1');
  assert.deepEqual(t.fact, {id: 'r1', factKind: 'relationship', kind: 'calls'});
  assert.deepEqual(t.evidence[0].sources, [{sourceId: 'src-p', nativeId: 'p-1'}, {sourceId: 'src-q', nativeType: 'L'}]);
});

test('source-ref ordering is deterministic: carried order, normalized key order, input order irrelevant for facts', () => {
  const t = traceEntity(base(), 'e1');
  assert.deepEqual(t.evidence[0].sources.map((x) => x.sourceId), ['src-b', 'src-a', 'src-a']);
  assert.deepEqual(Object.keys(t.evidence[0].sources[0].metadata!), ['a', 'z']);
  const shuffled = base();
  shuffled.entities.reverse();
  shuffled.relationships.reverse();
  assert.equal(stableStringify(traceEntity(shuffled, 'e1')).replace(/"fingerprint":"[^"]*"/, ''), stableStringify(traceEntity(base(), 'e1')).replace(/"fingerprint":"[^"]*"/, ''));
});

test('modified trace exposes before/after refs and the unchanged changedFields', () => {
  const diff = diffSnapshots(base(), changed);
  const t = traceDiffFact(diff, 'entity', 'e1');
  const mod = diff.entities.modified[0];
  assert.deepEqual(t.comparison, {source: 'diff', state: 'modified', changedFields: ['name']});
  assert.deepEqual(t.comparison!.changedFields, mod.changedFields);
  assert.deepEqual(t.evidence.map((e) => e.role), ['before', 'after']);
  assert.deepEqual(t.evidence[0].sources, mod.before.sources);
  assert.deepEqual(t.evidence[1].sources, [{sourceId: 'src-c', nativeId: 'n-9'}]);
  assert.deepEqual(t.evidence[0].snapshot, diff.before);
  assert.deepEqual(t.evidence[1].snapshot, diff.after);

  const rt = traceDiffFact(diff, 'relationship', 'r1');
  assert.deepEqual(rt.comparison, {source: 'diff', state: 'modified', changedFields: ['attributes']});

  const dv = traceDivergenceFact(divergeSnapshots(base(), changed), 'entity', 'e1');
  assert.deepEqual(dv.comparison, {source: 'divergence', state: 'modified', changedFields: ['name']});
  assert.deepEqual(dv.evidence.map((e) => e.role), ['reference', 'observed']);
});

test('added / observed-only maps to after / observed evidence only', () => {
  const diff = diffSnapshots(base(), changed);
  const t = traceDiffFact(diff, 'entity', 'e4');
  assert.deepEqual(t.comparison, {source: 'diff', state: 'added'});
  assert.deepEqual(t.evidence.map((e) => e.role), ['after']);
  assert.deepEqual(t.evidence[0].snapshot, diff.after);

  const dv = divergeSnapshots(base(), changed);
  const d = traceDivergenceFact(dv, 'relationship', 'r3');
  assert.deepEqual(d.comparison, {source: 'divergence', state: 'observedOnly'});
  assert.deepEqual(d.evidence.map((e) => e.role), ['observed']);
  assert.deepEqual(d.evidence[0].snapshot, dv.observed);
  assert.deepEqual(d.evidence[0].sources, [{sourceId: 'src-r', nativeId: 'r-3'}]);
});

test('removed / absent maps to before / reference evidence only', () => {
  const diff = diffSnapshots(base(), changed);
  const t = traceDiffFact(diff, 'entity', 'e3');
  assert.deepEqual(t.comparison, {source: 'diff', state: 'removed'});
  assert.deepEqual(t.evidence.map((e) => e.role), ['before']);
  assert.deepEqual(t.evidence[0].snapshot, diff.before);

  const dv = divergeSnapshots(base(), changed);
  const d = traceDivergenceFact(dv, 'relationship', 'r2');
  assert.deepEqual(d.comparison, {source: 'divergence', state: 'absentFromObserved'});
  assert.deepEqual(d.evidence.map((e) => e.role), ['reference']);
  assert.deepEqual(d.evidence[0].snapshot, dv.reference);
});

test('multiple source refs stay distinct and ordered on every side', () => {
  const t = traceDiffFact(diffSnapshots(base(), changed), 'entity', 'e4');
  assert.deepEqual(t.evidence[0].sources, [{sourceId: 'src-d', nativeId: 'n-4'}, {sourceId: 'src-d2'}]);
  const m = traceDiffFact(diffSnapshots(base(), changed), 'entity', 'e1');
  assert.equal(m.evidence[0].sources.length, 3);
  assert.equal(m.evidence[1].sources.length, 1);
});

test('missing optional nativeType / nativeId / metadata stay absent, not fabricated', () => {
  const t = traceEntity(base(), 'e2');
  const ref = t.evidence[0].sources[0];
  assert.deepEqual(ref, {sourceId: 'src-x'});
  assert.deepEqual(Object.keys(ref), ['sourceId']);
  assert.ok(!('nativeType' in ref) && !('nativeId' in ref) && !('metadata' in ref));
  assert.ok(!stableStringify(t).includes('undefined'));
  assert.equal(t.comparison, undefined);
  assert.ok(!('comparison' in t));
  const added = traceDiffFact(diffSnapshots(base(), changed), 'entity', 'e4');
  assert.ok(!('changedFields' in added.comparison!));
});

test('invalid fact id, fact kind or lookup fails explicitly and deterministically', () => {
  const s = base();
  const diff = diffSnapshots(s, changed);
  const dv = divergeSnapshots(s, changed);
  const messageOf = (fn: () => unknown): string => {
    try {
      fn();
    } catch (e) {
      assert.ok(e instanceof ProvenanceLookupError);
      assert.equal(e.name, 'ProvenanceLookupError');
      return e.message;
    }
    return assert.fail('expected throw');
  };
  for (const bad of ['', '   ', undefined, null, 5] as unknown as string[]) {
    messageOf(() => traceEntity(s, bad));
    messageOf(() => traceRelationship(s, bad));
    messageOf(() => traceDiffFact(diff, 'entity', bad));
    messageOf(() => traceDivergenceFact(dv, 'relationship', bad));
  }
  assert.equal(messageOf(() => traceEntity(s, 'nope')), 'entity "nope" not found in snapshot "snap-a"');
  assert.equal(messageOf(() => traceEntity(s, 'nope')), messageOf(() => traceEntity(s, 'nope')));
  assert.equal(messageOf(() => traceRelationship(s, 'e1')), 'relationship "e1" not found in snapshot "snap-a"');
  // Unchanged facts have no comparison context.
  assert.match(messageOf(() => traceDiffFact(diff, 'entity', 'e2')), /not found in diff result/);
  assert.match(messageOf(() => traceDivergenceFact(dv, 'entity', 'e2')), /not found in divergence result/);
  // Kind mismatch: an entity id is not a relationship.
  messageOf(() => traceDiffFact(diff, 'relationship', 'e4'));
  assert.match(messageOf(() => traceDiffFact(diff, 'edge' as never, 'e4')), /fact kind/);
  // Invalid snapshots fail at the canonical boundary.
  const broken = base();
  broken.entities[0].sources = [];
  assert.throws(() => traceEntity(broken, 'e1'), SnapshotValidationError);
});

test('repeated identical inputs are byte-equivalent', () => {
  const run = () =>
    stableStringify([
      traceEntity(base(), 'e1'),
      traceRelationship(base(), 'r1'),
      traceDiffFact(diffSnapshots(base(), changed), 'entity', 'e1'),
      traceDiffFact(diffSnapshots(base(), changed), 'entity', 'e4'),
      traceDivergenceFact(divergeSnapshots(base(), changed), 'relationship', 'r2'),
    ], 2);
  assert.equal(run(), run());
});

test('inputs are not mutated and traces do not alias them', () => {
  const s = base();
  const o = changed;
  const diff = diffSnapshots(s, o);
  const dv = divergeSnapshots(s, o);
  const snaps = stableStringify([s, o, diff, dv]);
  const t1 = traceEntity(s, 'e1');
  const t2 = traceDiffFact(diff, 'entity', 'e1');
  const t3 = traceDivergenceFact(dv, 'entity', 'e4');
  assert.equal(stableStringify([s, o, diff, dv]), snaps);
  // Mutating a trace must not reach the inputs.
  t1.evidence[0].sources[0].sourceId = 'tampered';
  t2.evidence[0].sources.length = 0;
  t2.comparison!.changedFields!.push('x');
  t3.evidence[0].sources[0].sourceId = 'tampered';
  assert.equal(stableStringify([s, o, diff, dv]), snaps);
});

test('provenance module is neutral, deterministic and imports only model/diff/divergence', () => {
  const dir = path.join(process.env.EXRAY_ROOT ?? process.cwd(), 'src/exray/provenance');
  const files = readdirSync(dir).filter((f) => statSync(path.join(dir, f)).isFile());
  assert.ok(files.length > 0);
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), 'utf8');
    assert.ok(
      !/servicenow|sys_db_object|sys_dictionary|customer|\boob\b|upgrade|collision|risk|severity|impact|confidence|causal|\bai\b|byoai|jev|motion-canvas|StorySpec|EvidenceBundle/i.test(text),
      `${f} has forbidden semantics`,
    );
    for (const m of text.matchAll(/from '(\.\.?\/[^']*)'/g)) {
      assert.ok(['./types', './traceProvenance', '../diff', '../divergence', '../model'].includes(m[1]), `${f} imports ${m[1]}`);
    }
    assert.ok(!/Math\.random|Date\.now|new Date\(|crypto|process\.env/.test(text), `${f} nondeterministic`);
  }
});

test('integration: fictional adapter snapshots -> diff/divergence -> provenance trace', () => {
  const ctx = (snapshotId: string): SnapshotContext => ({snapshotId, scopeId: 'scope-d1', capturedAt: '2026-10-05T00:00:00Z'});
  const ref = executeAdapter(fictionalAdapter, structuredClone(fictionalNativeInputFixture), ctx('d1-reference'));
  const input2 = structuredClone(fictionalNativeInputFixture);
  input2.records[0].label = 'Intake Gateway';
  input2.records.push({oid: 'N-400', otype: 'DST', label: 'Audit Store'});
  input2.links = input2.links.filter((l) => l.lid !== 'L-1');
  input2.links.push({lid: 'L-3', from_oid: 'N-200', to_oid: 'N-400', ltype: 'PUT'});
  const obs = executeAdapter(fictionalAdapter, input2, ctx('d1-observed'));

  const dv = divergeSnapshots(ref.snapshot, obs.snapshot);
  const mod = traceDivergenceFact(dv, 'entity', 'N-100');
  assert.deepEqual(mod.comparison, {source: 'divergence', state: 'modified', changedFields: ['name']});
  assert.deepEqual(mod.evidence[0].snapshot, {snapshotId: 'd1-reference', fingerprint: ref.snapshotFingerprint});
  assert.deepEqual(mod.evidence[1].snapshot, {snapshotId: 'd1-observed', fingerprint: obs.snapshotFingerprint});
  assert.deepEqual(mod.evidence[0].sources, ref.snapshot.entities.find((e) => e.id === 'N-100')!.sources);
  assert.deepEqual(mod.evidence[1].sources, obs.snapshot.entities.find((e) => e.id === 'N-100')!.sources);

  const only = traceDivergenceFact(dv, 'entity', 'N-400');
  assert.deepEqual(only.evidence.map((e) => e.role), ['observed']);
  assert.equal(only.evidence[0].sources[0].nativeId, 'N-400');
  const gone = traceDiffFact(diffSnapshots(ref.snapshot, obs.snapshot), 'relationship', 'L-1');
  assert.deepEqual(gone.comparison, {source: 'diff', state: 'removed'});
  assert.deepEqual(traceEntity(ref.snapshot, 'N-200').evidence[0].snapshot.fingerprint, ref.snapshotFingerprint);
});
