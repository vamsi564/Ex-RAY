import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {
  FICTIONAL_SOURCE_ID,
  executeAdapter,
  fictionalAdapter,
  fictionalNativeInputFixture,
  type FictionalNativeInput,
  type SnapshotContext,
  type SourceAdapter,
} from '../src/exray/adapters';
import {SNAPSHOT_SCHEMA, SnapshotValidationError} from '../src/exray/model';

const context: SnapshotContext = {snapshotId: 'snap-m3b', scopeId: 'scope-m3b', capturedAt: '2026-10-05T00:00:00Z'};
const input = (): FictionalNativeInput => structuredClone(fictionalNativeInputFixture);
const run = (i: FictionalNativeInput = input()) => executeAdapter(fictionalAdapter, i, context);

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

test('fictional input maps to expected canonical entities and relationships', () => {
  const {snapshot} = run();
  assert.deepEqual(
    snapshot.entities.map((e) => [e.id, e.kind, e.name]),
    [
      ['N-100', 'service', 'Intake Service'],
      ['N-200', 'runtime', 'Validation Runtime'],
      ['N-300', 'datastore', 'Ledger Store'],
    ],
  );
  assert.deepEqual(snapshot.entities[0].attributes, {replicas: 2, tier: 'edge'});
  assert.deepEqual(
    snapshot.relationships.map((r) => [r.id, r.kind, r.from, r.to]),
    [
      ['L-1', 'calls', 'N-100', 'N-200'],
      ['L-2', 'writes', 'N-200', 'N-300'],
    ],
  );
});

test('executor owns schema, snapshot, scope, capturedAt and sourceId', () => {
  const {snapshot} = run();
  assert.deepEqual(snapshot.metadata, {
    schema: SNAPSHOT_SCHEMA,
    snapshotId: 'snap-m3b',
    scopeId: 'scope-m3b',
    sourceId: FICTIONAL_SOURCE_ID,
    capturedAt: '2026-10-05T00:00:00Z',
  });
  // An adapter cannot override the envelope by smuggling metadata into its draft.
  const sneaky: SourceAdapter<null> = {
    sourceId: 'sneaky',
    map: () => ({entities: [], relationships: [], metadata: {schema: 'x', snapshotId: 'evil'}} as never),
  };
  const m = executeAdapter(sneaky, null, context).snapshot.metadata;
  assert.equal(m.snapshotId, 'snap-m3b');
  assert.equal(m.schema, SNAPSHOT_SCHEMA);
  assert.equal(m.sourceId, 'sneaky');
});

test('identical input and context are deterministic', () => {
  const a = run();
  const b = run();
  assert.equal(JSON.stringify(a.snapshot), JSON.stringify(b.snapshot));
  assert.equal(a.snapshotFingerprint, b.snapshotFingerprint);
});

test('raw top-level record and link ordering does not change snapshot or fingerprint', () => {
  const shuffled = input();
  shuffled.records.reverse();
  shuffled.links.reverse();
  const a = run();
  const b = run(shuffled);
  assert.equal(JSON.stringify(b.snapshot), JSON.stringify(a.snapshot));
  assert.equal(b.snapshotFingerprint, a.snapshotFingerprint);
});

test('ordered arrays inside attributes stay ordered and significant', () => {
  const swapped = input();
  swapped.records[1].props = {stage_list: ['check', 'parse']};
  const a = run();
  const b = run(swapped);
  assert.deepEqual(a.snapshot.entities[1].attributes, {stages: ['parse', 'check']});
  assert.deepEqual(b.snapshot.entities[1].attributes, {stages: ['check', 'parse']});
  assert.notEqual(a.snapshotFingerprint, b.snapshotFingerprint);
});

test('a real source fact change changes the fingerprint', () => {
  const changed = input();
  changed.records[0].props = {tier_cd: 'edge', replica_n: 3};
  assert.notEqual(run(changed).snapshotFingerprint, run().snapshotFingerprint);
  const relinked = input();
  relinked.links[0].ltype = 'PUT';
  assert.notEqual(run(relinked).snapshotFingerprint, run().snapshotFingerprint);
});

test('native type and id are carried as SourceRef provenance', () => {
  const {snapshot} = run();
  assert.deepEqual(snapshot.entities[0].sources, [{sourceId: FICTIONAL_SOURCE_ID, nativeType: 'SVC', nativeId: 'N-100'}]);
  assert.deepEqual(snapshot.relationships[1].sources, [{sourceId: FICTIONAL_SOURCE_ID, nativeType: 'PUT', nativeId: 'L-2'}]);
});

test('native vocabulary does not leak into canonical kinds', () => {
  const {snapshot} = run();
  const native = new Set(['SVC', 'RTM', 'DST', 'INV', 'PUT']);
  for (const x of [...snapshot.entities, ...snapshot.relationships]) {
    assert.ok(!native.has(x.kind), `kind "${x.kind}" is native`);
  }
  assert.deepEqual([...new Set(snapshot.entities.map((e) => e.kind))].sort(), ['datastore', 'runtime', 'service']);
  assert.deepEqual([...new Set(snapshot.relationships.map((r) => r.kind))].sort(), ['calls', 'writes']);
});

test('unmapped native codes are rejected, not guessed', () => {
  const bad = input();
  bad.records[0].otype = 'ZZZ';
  assert.throws(() => run(bad), /unmapped fictional native object code "ZZZ"/);
});

test('input and context are not mutated', () => {
  const frozenInput = deepFreeze(input());
  const frozenContext = deepFreeze({...context});
  const before = JSON.stringify([frozenInput, frozenContext]);
  const result = executeAdapter(fictionalAdapter, frozenInput, frozenContext);
  assert.equal(JSON.stringify([frozenInput, frozenContext]), before);
  // Result does not alias source arrays.
  const stages = result.snapshot.entities[1].attributes?.stages as string[];
  assert.notEqual(stages, frozenInput.records[1].props?.stage_list);
});

test('invalid adapter output is rejected by canonical normalization', () => {
  const dangling = input();
  dangling.links[0].to_oid = 'N-999';
  assert.throws(() => run(dangling), SnapshotValidationError);
  const blank = input();
  blank.records[0].label = '   ';
  assert.throws(() => run(blank), SnapshotValidationError);
  const blankSource: SourceAdapter<null> = {sourceId: ' ', map: () => ({entities: [], relationships: []})};
  assert.throws(() => executeAdapter(blankSource, null, context), SnapshotValidationError);
  assert.throws(() => executeAdapter(fictionalAdapter, input(), {...context, capturedAt: ' '}), SnapshotValidationError);
});

test('adapter layer has no randomness, clock, I/O or vendor terms', () => {
  const dir = path.join(process.env.EXRAY_ROOT ?? process.cwd(), 'src', 'exray', 'adapters');
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts'));
  assert.ok(files.length >= 4);
  const banned = [
    /Math\.random/, /Date\.now/, /new Date\b/, /\bDate\(/, /crypto\./, /useRandom/, /performance\.now/,
    /\bfetch\(/, /node:(fs|http|https|net|child_process)/, /process\.env/, /@motion-canvas/,
    /servicenow/i, /\bglide\b/i, /\bsys_[a-z]/i,
  ];
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), 'utf8');
    for (const re of banned) assert.ok(!re.test(text), `${f} matches ${re}`);
  }
});
