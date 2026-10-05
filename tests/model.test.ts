import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {canonicalSnapshotFixture} from '../src/exray/fixtures/canonicalSnapshot';
import {SnapshotValidationError, normalizeSnapshot, snapshotFingerprint, type CanonicalSnapshot} from '../src/exray/model';

const clone = (): CanonicalSnapshot => structuredClone(canonicalSnapshotFixture);

test('valid fictional graph normalizes', () => {
  const n = normalizeSnapshot(canonicalSnapshotFixture);
  assert.deepEqual(n.entities.map(e => e.id), ['intake-service', 'ledger-store', 'validation-runtime']);
  assert.equal(n.relationships.length, 2);
});

test('top-level input order does not affect result or fingerprint', () => {
  const s = clone();
  s.entities.reverse();
  s.relationships.reverse();
  assert.deepEqual(normalizeSnapshot(s), normalizeSnapshot(canonicalSnapshotFixture));
  assert.equal(snapshotFingerprint(s), snapshotFingerprint(canonicalSnapshotFixture));
});

test('object-key insertion order does not affect fingerprint', () => {
  const s = clone();
  s.entities[0].attributes = {tags: ['public', 'stateless'], replicas: 2, tier: 'edge'};
  assert.equal(snapshotFingerprint(s), snapshotFingerprint(canonicalSnapshotFixture));
});

test('source reference order does not affect fingerprint; attribute array order does', () => {
  const a = clone();
  a.entities[0].sources = [{sourceId: 'b'}, {sourceId: 'a'}];
  const b = clone();
  b.entities[0].sources = [{sourceId: 'a'}, {sourceId: 'b'}];
  assert.equal(snapshotFingerprint(a), snapshotFingerprint(b));
  const c = clone();
  c.entities[0].attributes = {tier: 'edge', replicas: 2, tags: ['stateless', 'public']};
  assert.notEqual(snapshotFingerprint(c), snapshotFingerprint(canonicalSnapshotFixture));
});

test('changed facts change the fingerprint', () => {
  const base = snapshotFingerprint(canonicalSnapshotFixture);
  const e = clone();
  e.entities[2].attributes = {retentionDays: 30};
  assert.notEqual(snapshotFingerprint(e), base);
  const r = clone();
  r.relationships[1].kind = 'reads';
  assert.notEqual(snapshotFingerprint(r), base);
});

test('duplicate entity ids fail', () => {
  const s = clone();
  s.entities.push(structuredClone(s.entities[0]));
  assert.throws(() => normalizeSnapshot(s), /duplicate entity id "intake-service"/);
});

test('duplicate relationship ids fail', () => {
  const s = clone();
  s.relationships.push(structuredClone(s.relationships[0]));
  assert.throws(() => normalizeSnapshot(s), /duplicate relationship id/);
});

test('dangling from fails', () => {
  const s = clone();
  s.relationships[0].from = 'missing';
  assert.throws(() => normalizeSnapshot(s), /dangling from "missing"/);
});

test('dangling to fails', () => {
  const s = clone();
  s.relationships[0].to = 'missing';
  assert.throws(
    () => normalizeSnapshot(s),
    (e: unknown) => e instanceof SnapshotValidationError && /dangling to "missing"/.test(e.message),
  );
});

test('self-relationships are allowed; empty ids and missing sources are rejected', () => {
  const s = clone();
  s.relationships.push({id: 'self', kind: 'calls', from: 'ledger-store', to: 'ledger-store', sources: [{sourceId: 'x'}]});
  assert.doesNotThrow(() => normalizeSnapshot(s));
  const empty = clone();
  empty.entities[0].id = '';
  assert.throws(() => normalizeSnapshot(empty), SnapshotValidationError);
  const nosrc = clone();
  nosrc.entities[0].sources = [];
  assert.throws(() => normalizeSnapshot(nosrc), /at least one source/);
});

test('input is not mutated', () => {
  const s = clone();
  s.entities.reverse();
  s.entities[0].attributes = {z: 1, a: {y: 2, b: 3}};
  const before = JSON.stringify(s);
  normalizeSnapshot(s);
  snapshotFingerprint(s);
  assert.equal(JSON.stringify(s), before);
});

test('canonical model implementation contains no platform randomness', () => {
  const dir = path.join(process.env.EXRAY_ROOT ?? process.cwd(), 'src', 'exray', 'model');
  const files = readdirSync(dir).filter(f => f.endsWith('.ts'));
  assert.ok(files.length >= 3);
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), 'utf8');
    for (const p of [/Math\.random/, /Date\.now/, /new Date\(/, /useRandom/, /crypto\.getRandomValues/]) {
      assert.ok(!p.test(text), `${f} must not match ${p}`);
    }
  }
});
