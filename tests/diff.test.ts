import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {executeAdapter, fictionalAdapter, fictionalNativeInputFixture, type SnapshotContext} from '../src/exray/adapters';
import {DIFF_SCHEMA, diffSnapshots} from '../src/exray/diff';
import {SNAPSHOT_SCHEMA, SnapshotValidationError, snapshotFingerprint, type CanonicalSnapshot} from '../src/exray/model';
import {stableStringify} from '../src/exray/utils';

/** Fictional data only. */
const base = (): CanonicalSnapshot => ({
  metadata: {schema: SNAPSHOT_SCHEMA, snapshotId: 'snap-a', scopeId: 'scope-x', sourceId: 'src-x', capturedAt: '2026-01-01T00:00:00Z'},
  entities: [
    {id: 'e1', kind: 'service', name: 'Alpha', description: 'first', attributes: {tier: 'edge', n: 1}, sources: [{sourceId: 'src-x', nativeId: 'e1'}]},
    {id: 'e2', kind: 'runtime', name: 'Beta', sources: [{sourceId: 'src-x', nativeId: 'e2'}]},
    {id: 'e3', kind: 'datastore', name: 'Gamma', sources: [{sourceId: 'src-x', nativeId: 'e3'}]},
  ],
  relationships: [
    {id: 'r1', kind: 'calls', from: 'e1', to: 'e2', attributes: {w: 1}, sources: [{sourceId: 'src-x', nativeId: 'r1'}]},
    {id: 'r2', kind: 'writes', from: 'e2', to: 'e3', sources: [{sourceId: 'src-x', nativeId: 'r2'}]},
  ],
});
const next = (mutate: (s: CanonicalSnapshot) => void): CanonicalSnapshot => {
  const s = base();
  s.metadata.snapshotId = 'snap-b';
  mutate(s);
  return s;
};
const ent = (s: CanonicalSnapshot, id: string) => s.entities.find((e) => e.id === id)!;
const rel = (s: CanonicalSnapshot, id: string) => s.relationships.find((r) => r.id === id)!;
const empty = (c: {added: unknown[]; removed: unknown[]; modified: unknown[]}) =>
  c.added.length === 0 && c.removed.length === 0 && c.modified.length === 0;

test('identical snapshots produce an empty diff with refs and schema', () => {
  const d = diffSnapshots(base(), base());
  assert.equal(d.schema, DIFF_SCHEMA);
  assert.ok(empty(d.entities) && empty(d.relationships));
  assert.equal(d.before.snapshotId, 'snap-a');
  assert.equal(d.before.fingerprint, snapshotFingerprint(base()));
  assert.equal(d.after.fingerprint, d.before.fingerprint);
});

test('input array and key order do not change the diff', () => {
  const after = next((s) => {
    ent(s, 'e1').name = 'Alpha2';
    s.entities.push({id: 'e0', kind: 'service', name: 'Zero', sources: [{sourceId: 'src-x'}]});
    s.relationships = s.relationships.filter((r) => r.id !== 'r2');
  });
  const shuffledAfter = structuredClone(after);
  shuffledAfter.entities.reverse();
  shuffledAfter.relationships.reverse();
  const shuffledBefore = base();
  shuffledBefore.entities.reverse();
  shuffledBefore.relationships.reverse();
  ent(shuffledBefore, 'e1').attributes = {n: 1, tier: 'edge'};
  assert.equal(JSON.stringify(diffSnapshots(base(), after)), JSON.stringify(diffSnapshots(shuffledBefore, shuffledAfter)));
});

test('entity added and removed carry full facts with sources', () => {
  const added = diffSnapshots(base(), next((s) => s.entities.push({id: 'e4', kind: 'service', name: 'Delta', sources: [{sourceId: 'src-x', nativeId: 'n4'}]})));
  assert.deepEqual(added.entities.added.map((e) => e.id), ['e4']);
  assert.deepEqual(added.entities.added[0].sources, [{sourceId: 'src-x', nativeId: 'n4'}]);
  assert.ok(added.entities.removed.length === 0 && added.entities.modified.length === 0);

  const removed = diffSnapshots(base(), next((s) => {
    s.entities = s.entities.filter((e) => e.id !== 'e3');
    s.relationships = s.relationships.filter((r) => r.id !== 'r2');
  }));
  assert.deepEqual(removed.entities.removed.map((e) => e.id), ['e3']);
  assert.deepEqual(removed.relationships.removed.map((r) => r.id), ['r2']);
  assert.equal(removed.entities.removed[0].name, 'Gamma');
});

test('entity kind/name/description/attributes modifications with stable changedFields order', () => {
  const cases: [string, (s: CanonicalSnapshot) => void, string[]][] = [
    ['kind', (s) => (ent(s, 'e1').kind = 'gateway'), ['kind']],
    ['name', (s) => (ent(s, 'e1').name = 'Alpha2'), ['name']],
    ['description', (s) => (ent(s, 'e1').description = 'changed'), ['description']],
    ['attributes', (s) => (ent(s, 'e1').attributes = {tier: 'core', n: 1}), ['attributes']],
    ['description added', (s) => (ent(s, 'e2').description = 'new'), ['description']],
    ['description removed', (s) => delete ent(s, 'e1').description, ['description']],
    ['attributes removed', (s) => delete ent(s, 'e1').attributes, ['attributes']],
    ['all', (s) => Object.assign(ent(s, 'e1'), {attributes: {z: 1}, description: 'd', name: 'N', kind: 'k'}), ['kind', 'name', 'description', 'attributes']],
  ];
  for (const [label, mutate, fields] of cases) {
    const d = diffSnapshots(base(), next(mutate));
    assert.equal(d.entities.modified.length, 1, label);
    assert.deepEqual(d.entities.modified[0].changedFields, fields, label);
    assert.ok(d.entities.added.length === 0 && d.entities.removed.length === 0 && empty(d.relationships), label);
  }
  const m = diffSnapshots(base(), next((s) => (ent(s, 'e1').name = 'Alpha2'))).entities.modified[0];
  assert.equal(m.id, 'e1');
  assert.equal(m.before.name, 'Alpha');
  assert.equal(m.after.name, 'Alpha2');
  assert.deepEqual(m.before.sources, m.after.sources);
});

test('nested attribute changes and attribute key order', () => {
  const a = base();
  ent(a, 'e1').attributes = {nested: {x: [1, 2], y: 'q'}};
  const same = base();
  ent(same, 'e1').attributes = {nested: {y: 'q', x: [1, 2]}};
  assert.ok(empty(diffSnapshots(a, same).entities));
  const arr = base();
  ent(arr, 'e1').attributes = {nested: {x: [2, 1], y: 'q'}};
  assert.deepEqual(diffSnapshots(a, arr).entities.modified[0].changedFields, ['attributes']);
});

test('relationship added and removed', () => {
  const added = diffSnapshots(base(), next((s) => s.relationships.push({id: 'r3', kind: 'calls', from: 'e3', to: 'e1', sources: [{sourceId: 'src-x'}]})));
  assert.deepEqual(added.relationships.added.map((r) => r.id), ['r3']);
  const removed = diffSnapshots(base(), next((s) => (s.relationships = s.relationships.filter((r) => r.id !== 'r1'))));
  assert.deepEqual(removed.relationships.removed.map((r) => r.id), ['r1']);
  assert.ok(empty(removed.entities));
});

test('relationship kind/from/to/attributes modifications', () => {
  const cases: [string, (s: CanonicalSnapshot) => void, string[]][] = [
    ['kind', (s) => (rel(s, 'r1').kind = 'reads'), ['kind']],
    ['from', (s) => (rel(s, 'r1').from = 'e3'), ['from']],
    ['to', (s) => (rel(s, 'r1').to = 'e3'), ['to']],
    ['attributes', (s) => (rel(s, 'r1').attributes = {w: 2}), ['attributes']],
    ['attributes added', (s) => (rel(s, 'r2').attributes = {w: 2}), ['attributes']],
    ['all', (s) => Object.assign(rel(s, 'r1'), {kind: 'k', from: 'e2', to: 'e1', attributes: {}}), ['kind', 'from', 'to', 'attributes']],
  ];
  for (const [label, mutate, fields] of cases) {
    const d = diffSnapshots(base(), next(mutate));
    assert.equal(d.relationships.modified.length, 1, label);
    assert.deepEqual(d.relationships.modified[0].changedFields, fields, label);
    assert.ok(empty(d.entities), label);
  }
});

test('source-ref-only changes are not semantic modifications but are preserved on facts', () => {
  const srcOnly = next((s) => {
    ent(s, 'e1').sources = [{sourceId: 'other', nativeType: 'T', nativeId: 'x', metadata: {k: 1}}, ...ent(s, 'e1').sources];
    rel(s, 'r1').sources = [{sourceId: 'other'}];
  });
  const d = diffSnapshots(base(), srcOnly);
  assert.ok(empty(d.entities) && empty(d.relationships));

  const both = next((s) => {
    ent(s, 'e1').sources = [{sourceId: 'other'}];
    ent(s, 'e1').name = 'Alpha2';
  });
  const m = diffSnapshots(base(), both).entities.modified[0];
  assert.deepEqual(m.changedFields, ['name']);
  assert.deepEqual(m.before.sources, [{sourceId: 'src-x', nativeId: 'e1'}]);
  assert.deepEqual(m.after.sources, [{sourceId: 'other'}]);
});

test('metadata-only changes create no graph changes, but refs identify snapshots', () => {
  const after = next((s) => Object.assign(s.metadata, {scopeId: 'scope-y', sourceId: 'src-y', capturedAt: '2027-01-01T00:00:00Z'}));
  const d = diffSnapshots(base(), after);
  assert.ok(empty(d.entities) && empty(d.relationships));
  assert.equal(d.after.snapshotId, 'snap-b');
  assert.equal(d.after.fingerprint, snapshotFingerprint(after));
  assert.notEqual(d.after.fingerprint, d.before.fingerprint);
});

test('a changed id is remove + add, never a rename', () => {
  const after = next((s) => {
    ent(s, 'e3').id = 'e3b';
    rel(s, 'r2').to = 'e3b';
  });
  const d = diffSnapshots(base(), after);
  assert.deepEqual(d.entities.removed.map((e) => e.id), ['e3']);
  assert.deepEqual(d.entities.added.map((e) => e.id), ['e3b']);
  assert.equal(d.entities.modified.length, 0);
  assert.deepEqual(d.relationships.modified.map((m) => [m.id, m.changedFields]), [['r2', ['to']]]);
});

test('invalid snapshots fail through the canonical validation boundary', () => {
  const dup = base();
  dup.entities.push({...dup.entities[0]});
  assert.throws(() => diffSnapshots(dup, base()), SnapshotValidationError);
  assert.throws(() => diffSnapshots(base(), dup), SnapshotValidationError);
  const dangling = base();
  dangling.relationships[0].to = 'missing';
  assert.throws(() => diffSnapshots(base(), dangling), SnapshotValidationError);
  const wrongSchema = base();
  wrongSchema.metadata.schema = 'nope';
  assert.throws(() => diffSnapshots(wrongSchema, base()), SnapshotValidationError);
  const noSources = base();
  noSources.entities[0].sources = [];
  assert.throws(() => diffSnapshots(base(), noSources), SnapshotValidationError);
});

test('inputs are not mutated (deep-frozen inputs work)', () => {
  const freeze = <T>(v: T): T => {
    if (v && typeof v === 'object') {
      Object.values(v).forEach(freeze);
      Object.freeze(v);
    }
    return v;
  };
  const a = freeze(base());
  const b = freeze(next((s) => {
    ent(s, 'e1').name = 'X';
    s.entities.reverse();
  }));
  const beforeA = JSON.stringify(a);
  const beforeB = JSON.stringify(b);
  const d = diffSnapshots(a, b);
  assert.equal(JSON.stringify(a), beforeA);
  assert.equal(JSON.stringify(b), beforeB);
  assert.equal(d.entities.modified.length, 1);
  // returned facts are copies, not aliases of caller data
  assert.notEqual(d.entities.modified[0].after, ent(b, 'e1'));
});

test('result ordering is by canonical id for every collection', () => {
  const after = next((s) => {
    for (const id of ['e9', 'e5', 'e7', 'e1x']) s.entities.push({id, kind: 'service', name: id, sources: [{sourceId: 's'}]});
    for (const id of ['r9', 'r5', 'r7']) s.relationships.push({id, kind: 'calls', from: 'e1', to: 'e2', sources: [{sourceId: 's'}]});
    ent(s, 'e3').name = 'G3';
    ent(s, 'e1').name = 'A1';
    ent(s, 'e2').name = 'B2';
  });
  const d = diffSnapshots(base(), after);
  assert.deepEqual(d.entities.added.map((e) => e.id), ['e1x', 'e5', 'e7', 'e9']);
  assert.deepEqual(d.relationships.added.map((r) => r.id), ['r5', 'r7', 'r9']);
  assert.deepEqual(d.entities.modified.map((m) => m.id), ['e1', 'e2', 'e3']);
  const rev = diffSnapshots(after, base());
  assert.deepEqual(rev.entities.removed.map((e) => e.id), ['e1x', 'e5', 'e7', 'e9']);
  assert.equal(rev.entities.modified[0].before.name, 'A1');
});

test('diff is symmetric in added/removed and repeatable', () => {
  const after = next((s) => s.entities.push({id: 'e4', kind: 'service', name: 'D', sources: [{sourceId: 's'}]}));
  const fwd = diffSnapshots(base(), after);
  const rev = diffSnapshots(after, base());
  assert.deepEqual(fwd.entities.added, rev.entities.removed);
  assert.equal(stableStringify(fwd), stableStringify(diffSnapshots(base(), after)));
});

test('integration: two snapshots from the real adapter executor', () => {
  const ctx = (snapshotId: string): SnapshotContext => ({snapshotId, scopeId: 'scope-int', capturedAt: '2026-10-05T00:00:00Z'});
  const v1 = executeAdapter(fictionalAdapter, structuredClone(fictionalNativeInputFixture), ctx('int-1'));
  const input2 = structuredClone(fictionalNativeInputFixture);
  input2.records[0].label = 'Intake Gateway';
  input2.records.push({oid: 'N-400', otype: 'DST', label: 'Audit Store'});
  input2.links.push({lid: 'L-3', from_oid: 'N-200', to_oid: 'N-400', ltype: 'PUT'});
  input2.links = input2.links.filter((l) => l.lid !== 'L-1');
  input2.records.reverse();
  const v2 = executeAdapter(fictionalAdapter, input2, ctx('int-2'));
  const d = diffSnapshots(v1.snapshot, v2.snapshot);
  assert.equal(d.before.fingerprint, v1.snapshotFingerprint);
  assert.equal(d.after.fingerprint, v2.snapshotFingerprint);
  assert.deepEqual(d.entities.added.map((e) => e.id), ['N-400']);
  assert.deepEqual(d.entities.modified.map((m) => [m.id, m.changedFields]), [['N-100', ['name']]]);
  assert.deepEqual(d.relationships.added.map((r) => r.id), ['L-3']);
  assert.deepEqual(d.relationships.removed.map((r) => r.id), ['L-1']);
});

test('diff module is vendor-neutral, deterministic and imports only model/utils', () => {
  const dir = path.join(process.env.EXRAY_ROOT ?? process.cwd(), 'src/exray/diff');
  const files = readdirSync(dir).filter((f) => statSync(path.join(dir, f)).isFile());
  assert.ok(files.length > 0);
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!/servicenow|sys_db_object|sys_dictionary/i.test(text), `${f} has vendor terms`);
    for (const m of text.matchAll(/from '(\.\.?\/[^']*)'/g)) {
      assert.ok(['./types', './diffSnapshots', '../model', '../utils'].includes(m[1]), `${f} imports ${m[1]}`);
    }
    assert.ok(!/Math\.random|Date\.now|new Date\(/.test(text), `${f} nondeterministic`);
  }
});
