import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {executeAdapter, fictionalAdapter, fictionalNativeInputFixture, type SnapshotContext} from '../src/exray/adapters';
import {diffSnapshots} from '../src/exray/diff';
import {DIVERGENCE_SCHEMA, divergeSnapshots} from '../src/exray/divergence';
import {SNAPSHOT_SCHEMA, SnapshotValidationError, snapshotFingerprint, type CanonicalSnapshot} from '../src/exray/model';
import {stableStringify} from '../src/exray/utils';

/** Fictional data only. */
const base = (): CanonicalSnapshot => ({
  metadata: {schema: SNAPSHOT_SCHEMA, snapshotId: 'snap-ref', scopeId: 'scope-x', sourceId: 'src-x', capturedAt: '2026-01-01T00:00:00Z'},
  entities: [
    {id: 'e1', kind: 'service', name: 'Alpha', description: 'first', attributes: {tier: 'edge'}, sources: [{sourceId: 'src-x', nativeId: 'e1'}]},
    {id: 'e2', kind: 'runtime', name: 'Beta', sources: [{sourceId: 'src-x', nativeId: 'e2'}]},
    {id: 'e3', kind: 'datastore', name: 'Gamma', sources: [{sourceId: 'src-x', nativeId: 'e3'}]},
  ],
  relationships: [
    {id: 'r1', kind: 'calls', from: 'e1', to: 'e2', attributes: {w: 1}, sources: [{sourceId: 'src-x', nativeId: 'r1'}]},
    {id: 'r2', kind: 'writes', from: 'e2', to: 'e3', sources: [{sourceId: 'src-x', nativeId: 'r2'}]},
  ],
});
const observedFrom = (mutate: (s: CanonicalSnapshot) => void): CanonicalSnapshot => {
  const s = base();
  s.metadata.snapshotId = 'snap-obs';
  mutate(s);
  return s;
};
const ent = (s: CanonicalSnapshot, id: string) => s.entities.find((e) => e.id === id)!;
const rel = (s: CanonicalSnapshot, id: string) => s.relationships.find((r) => r.id === id)!;
const isEmpty = (c: {observedOnly: unknown[]; absentFromObserved: unknown[]; modified: unknown[]}) =>
  c.observedOnly.length === 0 && c.absentFromObserved.length === 0 && c.modified.length === 0;

test('identical reference/observed produce an empty divergence with refs and schema', () => {
  const d = divergeSnapshots(base(), base());
  assert.equal(d.schema, DIVERGENCE_SCHEMA);
  assert.equal(d.schema, 'exray-canonical-divergence@1');
  assert.ok(isEmpty(d.entities) && isEmpty(d.relationships));
  assert.equal(d.reference.snapshotId, 'snap-ref');
  assert.equal(d.reference.fingerprint, snapshotFingerprint(base()));
  assert.deepEqual(d.observed, d.reference);
});

test('mapping is exactly diffSnapshots added/removed/modified for entities and relationships', () => {
  const observed = observedFrom((s) => {
    s.entities.push({id: 'e4', kind: 'service', name: 'Delta', sources: [{sourceId: 'src-x', nativeId: 'n4'}]});
    s.entities = s.entities.filter((e) => e.id !== 'e3');
    s.relationships = s.relationships.filter((r) => r.id !== 'r2');
    s.relationships.push({id: 'r3', kind: 'calls', from: 'e4', to: 'e1', sources: [{sourceId: 'src-x'}]});
    ent(s, 'e1').name = 'Alpha2';
    ent(s, 'e1').attributes = {tier: 'core'};
    rel(s, 'r1').kind = 'reads';
  });
  const diff = diffSnapshots(base(), observed);
  const d = divergeSnapshots(base(), observed);

  assert.deepEqual(d.reference, diff.before);
  assert.deepEqual(d.observed, diff.after);
  for (const key of ['entities', 'relationships'] as const) {
    assert.deepEqual(d[key].observedOnly, diff[key].added);
    assert.deepEqual(d[key].absentFromObserved, diff[key].removed);
    assert.deepEqual(d[key].modified, diff[key].modified);
  }

  assert.deepEqual(d.entities.observedOnly.map((e) => e.id), ['e4']);
  assert.deepEqual(d.entities.absentFromObserved.map((e) => e.id), ['e3']);
  assert.deepEqual(d.entities.modified.map((m) => [m.id, m.changedFields]), [['e1', ['name', 'attributes']]]);
  assert.equal(d.entities.modified[0].before.name, 'Alpha');
  assert.equal(d.entities.modified[0].after.name, 'Alpha2');
  assert.deepEqual(d.entities.modified[0].before.sources, [{sourceId: 'src-x', nativeId: 'e1'}]);
  assert.deepEqual(d.entities.observedOnly[0].sources, [{sourceId: 'src-x', nativeId: 'n4'}]);
  assert.deepEqual(d.relationships.observedOnly.map((r) => r.id), ['r3']);
  assert.deepEqual(d.relationships.absentFromObserved.map((r) => r.id), ['r2']);
  assert.deepEqual(d.relationships.modified.map((m) => [m.id, m.changedFields]), [['r1', ['kind']]]);
});

test('role direction matters: swapping reference and observed swaps the categories', () => {
  const observed = observedFrom((s) => s.entities.push({id: 'e4', kind: 'service', name: 'D', sources: [{sourceId: 's'}]}));
  const fwd = divergeSnapshots(base(), observed);
  const rev = divergeSnapshots(observed, base());
  assert.deepEqual(fwd.entities.observedOnly, rev.entities.absentFromObserved);
  assert.equal(fwd.entities.absentFromObserved.length, 0);
});

test('input row and key order do not change the result', () => {
  const observed = observedFrom((s) => {
    ent(s, 'e1').name = 'Alpha2';
    s.entities.push({id: 'e0', kind: 'service', name: 'Zero', sources: [{sourceId: 'src-x'}]});
    s.relationships = s.relationships.filter((r) => r.id !== 'r2');
  });
  const shuffledObserved = structuredClone(observed);
  shuffledObserved.entities.reverse();
  shuffledObserved.relationships.reverse();
  const shuffledReference = base();
  shuffledReference.entities.reverse();
  shuffledReference.relationships.reverse();
  ent(shuffledReference, 'e1').attributes = {tier: 'edge'};
  assert.equal(stableStringify(divergeSnapshots(base(), observed)), stableStringify(divergeSnapshots(shuffledReference, shuffledObserved)));
  assert.equal(JSON.stringify(divergeSnapshots(base(), observed)), JSON.stringify(divergeSnapshots(shuffledReference, shuffledObserved)));
});

test('source/provenance-only changes create no divergence', () => {
  const observed = observedFrom((s) => {
    ent(s, 'e1').sources = [{sourceId: 'other', nativeType: 'T', nativeId: 'x', metadata: {k: 1}}, ...ent(s, 'e1').sources];
    rel(s, 'r1').sources = [{sourceId: 'other'}];
  });
  const d = divergeSnapshots(base(), observed);
  assert.ok(isEmpty(d.entities) && isEmpty(d.relationships));
});

test('metadata-only changes create no graph divergence but refs identify snapshots', () => {
  const observed = observedFrom((s) => Object.assign(s.metadata, {scopeId: 'scope-y', sourceId: 'src-y', capturedAt: '2027-01-01T00:00:00Z'}));
  const d = divergeSnapshots(base(), observed);
  assert.ok(isEmpty(d.entities) && isEmpty(d.relationships));
  assert.equal(d.observed.snapshotId, 'snap-obs');
  assert.equal(d.observed.fingerprint, snapshotFingerprint(observed));
  assert.notEqual(d.observed.fingerprint, d.reference.fingerprint);
});

test('a changed canonical id is absent + observed-only, never a rename', () => {
  const observed = observedFrom((s) => {
    ent(s, 'e3').id = 'e3b';
    rel(s, 'r2').to = 'e3b';
  });
  const d = divergeSnapshots(base(), observed);
  assert.deepEqual(d.entities.absentFromObserved.map((e) => e.id), ['e3']);
  assert.deepEqual(d.entities.observedOnly.map((e) => e.id), ['e3b']);
  assert.equal(d.entities.modified.length, 0);
  assert.deepEqual(d.relationships.modified.map((m) => [m.id, m.changedFields]), [['r2', ['to']]]);
});

test('invalid snapshots fail through the canonical validation boundary', () => {
  const dup = base();
  dup.entities.push({...dup.entities[0]});
  assert.throws(() => divergeSnapshots(dup, base()), SnapshotValidationError);
  assert.throws(() => divergeSnapshots(base(), dup), SnapshotValidationError);
  const dangling = base();
  dangling.relationships[0].to = 'missing';
  assert.throws(() => divergeSnapshots(base(), dangling), SnapshotValidationError);
  const wrongSchema = base();
  wrongSchema.metadata.schema = 'nope';
  assert.throws(() => divergeSnapshots(wrongSchema, base()), SnapshotValidationError);
});

test('inputs are not mutated (deep-frozen inputs work) and results are copies', () => {
  const freeze = <T>(v: T): T => {
    if (v && typeof v === 'object') {
      Object.values(v).forEach(freeze);
      Object.freeze(v);
    }
    return v;
  };
  const a = freeze(base());
  const b = freeze(observedFrom((s) => {
    ent(s, 'e1').name = 'X';
    s.entities.reverse();
  }));
  const beforeA = JSON.stringify(a);
  const beforeB = JSON.stringify(b);
  const d = divergeSnapshots(a, b);
  assert.equal(JSON.stringify(a), beforeA);
  assert.equal(JSON.stringify(b), beforeB);
  assert.equal(d.entities.modified.length, 1);
  assert.notEqual(d.entities.modified[0].after, ent(b, 'e1'));
});

test('repeated identical inputs give byte-equivalent results', () => {
  const observed = observedFrom((s) => (ent(s, 'e2').name = 'Beta2'));
  assert.equal(stableStringify(divergeSnapshots(base(), observed)), stableStringify(divergeSnapshots(base(), observed)));
});

test('integration: two snapshots from the real adapter executor', () => {
  const ctx = (snapshotId: string): SnapshotContext => ({snapshotId, scopeId: 'scope-int', capturedAt: '2026-10-05T00:00:00Z'});
  const reference = executeAdapter(fictionalAdapter, structuredClone(fictionalNativeInputFixture), ctx('int-ref'));
  const input2 = structuredClone(fictionalNativeInputFixture);
  input2.records[0].label = 'Intake Gateway';
  input2.records.push({oid: 'N-400', otype: 'DST', label: 'Audit Store'});
  input2.links.push({lid: 'L-3', from_oid: 'N-200', to_oid: 'N-400', ltype: 'PUT'});
  input2.links = input2.links.filter((l) => l.lid !== 'L-1');
  input2.records.reverse();
  const observed = executeAdapter(fictionalAdapter, input2, ctx('int-obs'));
  const d = divergeSnapshots(reference.snapshot, observed.snapshot);
  assert.equal(d.reference.fingerprint, reference.snapshotFingerprint);
  assert.equal(d.observed.fingerprint, observed.snapshotFingerprint);
  assert.deepEqual(d.entities.observedOnly.map((e) => e.id), ['N-400']);
  assert.deepEqual(d.entities.modified.map((m) => [m.id, m.changedFields]), [['N-100', ['name']]]);
  assert.deepEqual(d.relationships.observedOnly.map((r) => r.id), ['L-3']);
  assert.deepEqual(d.relationships.absentFromObserved.map((r) => r.id), ['L-1']);
});

test('divergence module is neutral, deterministic and imports only diff/model/utils', () => {
  const dir = path.join(process.env.EXRAY_ROOT ?? process.cwd(), 'src/exray/divergence');
  const files = readdirSync(dir).filter((f) => statSync(path.join(dir, f)).isFile());
  assert.ok(files.length > 0);
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!/servicenow|sys_db_object|sys_dictionary|customer|\boob\b|upgrade|collision|risk|severity|impact|\bai\b|byoai|jev/i.test(text), `${f} has forbidden semantics`);
    for (const m of text.matchAll(/from '(\.\.?\/[^']*)'/g)) {
      assert.ok(['./types', './divergeSnapshots', '../diff', '../model'].includes(m[1]), `${f} imports ${m[1]}`);
    }
    assert.ok(!/Math\.random|Date\.now|new Date\(/.test(text), `${f} nondeterministic`);
  }
});
