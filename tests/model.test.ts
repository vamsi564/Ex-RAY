import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {SnapshotValidationError, normalizeSnapshot, snapshotFingerprint, type CanonicalSnapshot} from '../src/exray/model';
import {canonicalSnapshotFixture} from '../src/exray/fixtures/canonicalSnapshot';

const clone = (): CanonicalSnapshot => structuredClone(canonicalSnapshotFixture);

test('valid fictional graph normalizes', () => {
  const n = normalizeSnapshot(canonicalSnapshotFixture);
  assert.deepEqual(n.entities.map((e) => e.id), ['intake-service', 'ledger-store', 'validation-runtime']);
  assert.deepEqual(n.relationships.map((r) => r.id), ['intake-calls-validation', 'validation-writes-ledger']);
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
  s.entities[0].attributes = {replicas: 2, tier: 'edge'};
  assert.equal(snapshotFingerprint(s), snapshotFingerprint(canonicalSnapshotFixture));
});

test('array order is preserved and significant, including sources', () => {
  const s = clone();
  s.entities[1].attributes = {retries: 3, stages: ['check', 'parse']};
  assert.notEqual(snapshotFingerprint(s), snapshotFingerprint(canonicalSnapshotFixture));
  const a = clone();
  a.entities[0].sources = [
    {sourceId: 'x', nativeId: '1'},
    {sourceId: 'x', nativeId: '2'},
  ];
  const b = clone();
  b.entities[0].sources = [...a.entities[0].sources].reverse();
  assert.equal(normalizeSnapshot(b).entities.find((e) => e.id === 'intake-service')!.sources[0].nativeId, '2');
  assert.notEqual(snapshotFingerprint(a), snapshotFingerprint(b));
});

test('changed facts change the fingerprint', () => {
  const base = snapshotFingerprint(canonicalSnapshotFixture);
  const e = clone();
  e.entities[0].name = 'Intake Service v2';
  assert.notEqual(snapshotFingerprint(e), base);
  const r = clone();
  r.relationships[0].kind = 'notifies';
  assert.notEqual(snapshotFingerprint(r), base);
});

test('whitespace-only required strings are rejected, not trimmed', () => {
  const id = clone();
  id.entities[0].id = '   ';
  assert.throws(() => normalizeSnapshot(id), (err) => err instanceof SnapshotValidationError && /entities\[0\]\.id/.test(err.message));
  const kind = clone();
  kind.entities[0].kind = '\t\n ';
  assert.throws(() => normalizeSnapshot(kind), /entities\[0\]\.kind/);
  const sourceId = clone();
  sourceId.metadata.sourceId = '  ';
  assert.throws(() => normalizeSnapshot(sourceId), /metadata\.sourceId/);
  const relKind = clone();
  relKind.relationships[0].kind = ' ';
  assert.throws(() => normalizeSnapshot(relKind), /relationships\[0\]\.kind/);
});

test('valid values with surrounding whitespace are preserved unmodified', () => {
  const s = clone();
  s.entities[0].name = ' Intake Service ';
  assert.equal(normalizeSnapshot(s).entities.find((e) => e.id === 'intake-service')!.name, ' Intake Service ');
});

test('duplicate entity ids fail', () => {
  const s = clone();
  s.entities.push({...s.entities[0]});
  assert.throws(() => normalizeSnapshot(s), (err) => err instanceof SnapshotValidationError && /duplicate entity id/.test(err.message));
});

test('duplicate relationship ids fail', () => {
  const s = clone();
  s.relationships.push({...s.relationships[0]});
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
  assert.throws(() => normalizeSnapshot(s), /dangling to "missing"/);
});

test('self-relationships are allowed', () => {
  const s = clone();
  s.relationships.push({id: 'self', kind: 'refers-to', from: 'ledger-store', to: 'ledger-store', sources: [{sourceId: 's'}]});
  assert.doesNotThrow(() => normalizeSnapshot(s));
});

test('empty ids and missing sources are rejected', () => {
  const a = clone();
  a.entities[0].id = '';
  assert.throws(() => normalizeSnapshot(a), SnapshotValidationError);
  const b = clone();
  b.entities[0].sources = [];
  assert.throws(() => normalizeSnapshot(b), /at least one source/);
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

test('canonical model implementation has no platform randomness', () => {
  const dir = path.join(process.env.EXRAY_ROOT ?? process.cwd(), 'src/exray/model');
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts'));
  assert.ok(files.length >= 3);
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), 'utf8');
    for (const p of [/Math\.random/, /Date\.now/, /new Date\(/, /useRandom/, /crypto\.getRandomValues/]) {
      assert.ok(!p.test(text), `${f} matches ${p}`);
    }
  }
});
