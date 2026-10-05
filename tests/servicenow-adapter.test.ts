import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {executeAdapter} from '../src/exray/adapters';
import {normalizeSnapshot, snapshotFingerprint} from '../src/exray/model';
import {
  ServiceNowIngestError,
  containsFieldId,
  extendsId,
  fieldEntityId,
  serviceNowSchemaAdapter,
  serviceNowSchemaContextFixture,
  serviceNowSchemaFixture,
  tableEntityId,
  type ServiceNowSchemaInput,
} from '../src/exray/adapters/servicenow';

const root = process.env.EXRAY_ROOT ?? process.cwd();
const ctx = serviceNowSchemaContextFixture;
const clone = (): ServiceNowSchemaInput => structuredClone(serviceNowSchemaFixture) as ServiceNowSchemaInput;
const mutable = (i: ServiceNowSchemaInput) => i as {tables: any[]; dictionary: any[]};
const ingest = (i: ServiceNowSchemaInput = serviceNowSchemaFixture, c = ctx) =>
  executeAdapter(serviceNowSchemaAdapter, i, c).snapshot;
const ASSET = 'f0000000000000000000000000000001';

test('fictional schema slice maps to a normalized canonical snapshot', () => {
  const snap = ingest();
  assert.deepEqual(snap, normalizeSnapshot(snap));
  assert.deepEqual(snap.metadata, {
    schema: 'exray-canonical-snapshot@1',
    snapshotId: 'snap-fictional-sn-001',
    scopeId: 'scope-fictional-sn',
    sourceId: 'servicenow',
    capturedAt: '2026-10-05T00:00:00Z',
  });
  assert.equal(snap.entities.filter((e) => e.kind === 'table').length, 2);
  assert.equal(snap.entities.filter((e) => e.kind === 'field').length, 3);
  assert.equal(snap.relationships.length, 4);
});

test('adapter exposes the stable source id and returns a graph draft only', () => {
  assert.equal(serviceNowSchemaAdapter.sourceId, 'servicenow');
  const draft = serviceNowSchemaAdapter.map(serviceNowSchemaFixture);
  assert.deepEqual(Object.keys(draft).sort(), ['entities', 'relationships']);
});

test('executor owns the envelope and fingerprint', () => {
  const r = executeAdapter(serviceNowSchemaAdapter, serviceNowSchemaFixture, ctx);
  assert.equal(r.snapshotFingerprint, snapshotFingerprint(r.snapshot));
  const c = {snapshotId: 'x-1', scopeId: 'x-scope', capturedAt: '2030-01-02T03:04:05Z'};
  assert.deepEqual(ingest(serviceNowSchemaFixture, c).metadata, {
    schema: 'exray-canonical-snapshot@1',
    sourceId: 'servicenow',
    ...c,
  });
  assert.throws(() => ingest(serviceNowSchemaFixture, {...c, snapshotId: ' '}));
});

test('row order does not affect output or fingerprint', () => {
  const s = clone();
  mutable(s).tables.reverse();
  mutable(s).dictionary.reverse();
  assert.deepEqual(ingest(s), ingest());
  assert.equal(snapshotFingerprint(ingest(s)), snapshotFingerprint(ingest()));
});

test('canonical ids are stable, semantic and independent of sys_ids', () => {
  const snap = ingest();
  const ids = snap.entities.map((e) => e.id);
  assert.deepEqual(ids, [
    'servicenow:field:u_fict_asset.u_owner_note',
    'servicenow:field:u_fict_asset.u_tag',
    'servicenow:field:u_fict_server.u_hostname',
    'servicenow:table:u_fict_asset',
    'servicenow:table:u_fict_server',
  ]);
  assert.equal(tableEntityId('u_fict_asset'), 'servicenow:table:u_fict_asset');
  assert.equal(fieldEntityId('u_fict_asset', 'u_tag'), 'servicenow:field:u_fict_asset.u_tag');
  // Different sys_ids for the same logical schema keep the same ids.
  const s = clone();
  mutable(s).dictionary[0].sys_id = 'other-sys-id';
  assert.deepEqual(ingest(s).entities.map((e) => e.id), ids);
});

test('contains-field relationships link each table to its fields', () => {
  const snap = ingest();
  const rels = snap.relationships.filter((r) => r.kind === 'contains-field');
  assert.deepEqual(
    rels.map((r) => [r.from, r.to]),
    [
      [tableEntityId('u_fict_asset'), fieldEntityId('u_fict_asset', 'u_owner_note')],
      [tableEntityId('u_fict_asset'), fieldEntityId('u_fict_asset', 'u_tag')],
      [tableEntityId('u_fict_server'), fieldEntityId('u_fict_server', 'u_hostname')],
    ],
  );
  assert.equal(rels[0].id, containsFieldId('u_fict_asset', 'u_owner_note'));
});

test('resolvable super_class creates exactly one extends relationship', () => {
  const snap = ingest();
  const ext = snap.relationships.filter((r) => r.kind === 'extends');
  assert.equal(ext.length, 1);
  assert.deepEqual(ext[0].from, tableEntityId('u_fict_server'));
  assert.deepEqual(ext[0].to, tableEntityId('u_fict_asset'));
  assert.equal(ext[0].id, extendsId('u_fict_server', 'u_fict_asset'));
  // bare-string reference form resolves identically
  const s = clone();
  mutable(s).tables[1].super_class = ASSET;
  assert.deepEqual(ingest(s), snap);
});

test('empty or missing super_class creates no extends relationship', () => {
  for (const empty of [undefined, '', {value: ''}]) {
    const s = clone();
    mutable(s).tables[1].super_class = empty;
    assert.equal(ingest(s).relationships.filter((r) => r.kind === 'extends').length, 0);
  }
});

test('unresolved owning table fails explicitly', () => {
  const s = clone();
  mutable(s).dictionary.push({sys_id: 'f1-x', name: 'u_fict_missing', element: 'u_x'});
  assert.throws(() => ingest(s), (e: Error) => e instanceof ServiceNowIngestError && /u_fict_missing/.test(e.message));
});

test('unresolved non-empty super_class fails explicitly', () => {
  for (const ref of ['no-such-sys-id', {value: 'no-such-sys-id'}]) {
    const s = clone();
    mutable(s).tables[1].super_class = ref;
    assert.throws(() => ingest(s), (e: Error) => e instanceof ServiceNowIngestError && /no-such-sys-id/.test(e.message));
  }
  const self = clone();
  mutable(self).tables[0].super_class = ASSET;
  assert.throws(() => ingest(self), ServiceNowIngestError);
});

test('duplicate native rows and canonical id collisions fail explicitly', () => {
  const dupTableSysId = clone();
  mutable(dupTableSysId).tables.push({sys_id: ASSET, name: 'u_fict_other'});
  assert.throws(() => ingest(dupTableSysId), /duplicate sys_db_object sys_id/);

  const dupTableName = clone();
  mutable(dupTableName).tables.push({sys_id: 'new-1', name: 'u_fict_asset'});
  assert.throws(() => ingest(dupTableName), /duplicate table name/);

  const dupDictSysId = clone();
  mutable(dupDictSysId).dictionary.push({...dupDictSysId.dictionary[0], element: 'u_other'});
  assert.throws(() => ingest(dupDictSysId), /duplicate sys_dictionary sys_id/);

  const dupField = clone();
  mutable(dupField).dictionary.push({sys_id: 'new-2', name: 'u_fict_asset', element: 'u_tag'});
  assert.throws(() => ingest(dupField), /canonical id collision/);

  // Distinct (table, element) pairs that flatten to the same canonical id.
  const crossed = clone();
  mutable(crossed).tables.push({sys_id: 'new-3', name: 'u_a'}, {sys_id: 'new-4', name: 'u_a.b'});
  mutable(crossed).dictionary.push(
    {sys_id: 'new-5', name: 'u_a', element: 'b.c'},
    {sys_id: 'new-6', name: 'u_a.b', element: 'c'},
  );
  assert.throws(() => ingest(crossed), /canonical id collision/);
});

test('empty element dictionary rows are skipped: no field, no relationship', () => {
  const snap = ingest();
  const emptyRowId = 'f1000000000000000000000000000004';
  const text = JSON.stringify(snap);
  assert.ok(!text.includes(emptyRowId));
  assert.ok(!snap.entities.some((e) => e.id === 'servicenow:field:u_fict_server.'));
  const blank = clone();
  mutable(blank).dictionary[3].element = '   ';
  assert.deepEqual(ingest(blank), snap);
  // The owning table must still resolve.
  const orphan = clone();
  mutable(orphan).dictionary[3].name = 'u_fict_missing';
  assert.throws(() => ingest(orphan), ServiceNowIngestError);
});

test('input objects are not mutated', () => {
  const s = clone();
  const before = JSON.stringify(s);
  Object.freeze(s.tables);
  Object.freeze(s.dictionary);
  ingest(s);
  assert.equal(JSON.stringify(s), before);
  const out = ingest(s);
  out.entities[0].name = 'changed';
  assert.equal(JSON.stringify(s), before);
});

test('provenance points back to native table / sys_id', () => {
  const snap = ingest();
  const byId = new Map(snap.entities.map((e) => [e.id, e]));
  assert.deepEqual(byId.get(tableEntityId('u_fict_server'))!.sources, [
    {sourceId: 'servicenow', nativeType: 'sys_db_object', nativeId: 'f0000000000000000000000000000002', metadata: {name: 'u_fict_server'}},
  ]);
  assert.deepEqual(byId.get(fieldEntityId('u_fict_asset', 'u_tag'))!.sources, [
    {
      sourceId: 'servicenow',
      nativeType: 'sys_dictionary',
      nativeId: 'f1000000000000000000000000000001',
      metadata: {element: 'u_tag', table: 'u_fict_asset'},
    },
  ]);
  for (const r of snap.relationships) {
    assert.ok(r.sources.length >= 1);
    assert.ok(r.sources.every((s) => s.sourceId === 'servicenow' && s.nativeType && s.nativeId));
  }
  const ext = snap.relationships.find((r) => r.kind === 'extends')!;
  assert.equal(ext.sources[0].nativeId, 'f0000000000000000000000000000002');
  const contains = snap.relationships.find((r) => r.id === containsFieldId('u_fict_asset', 'u_tag'))!;
  assert.deepEqual(contains.sources.map((s) => s.nativeId), ['f1000000000000000000000000000001', ASSET]);
});

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, name.name);
    if (name.isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name.name)) out.push(p);
  }
  return out;
}

test('adapter has no randomness, network, client or environment code', () => {
  const files = walk(path.join(root, 'src/exray/adapters/servicenow')).filter((f) => !f.endsWith('fixture.ts'));
  assert.ok(files.length >= 3);
  const forbidden = [
    /Math\.random/, /\bDate\b/, /crypto/, /\bfetch\b/, /XMLHttpRequest/, /WebSocket/, /\bhttps?:/,
    /\bprocess\b/, /\brequire\b/, /node:/, /\bfs\b/, /\bawait\b/, /\basync\b/, /Promise/, /setTimeout/,
    /\bimport\s+[^;]*from\s+'(?!\.)/,
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const re of forbidden) assert.ok(!re.test(text), `${path.relative(root, file)} matches ${re}`);
  }
});

test('model layer stays vendor-neutral and never imports the adapter', () => {
  for (const file of walk(path.join(root, 'src/exray/model'))) {
    const text = readFileSync(file, 'utf8');
    assert.ok(!/servicenow|sys_db_object|sys_dictionary|adapters/i.test(text), `${file} leaks source-specific names`);
  }
});
