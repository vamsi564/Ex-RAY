import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {diffSnapshots} from '../src/exray/diff';
import {SNAPSHOT_SCHEMA, type CanonicalSnapshot} from '../src/exray/model';
import {stableStringify} from '../src/exray/utils';
import {baselineInput, buildScenarioPages, runScenario, targetInput} from '../scripts/diagnostics/m3c2/build';
import {renderChangePages} from '../scripts/diagnostics/m3c2/render';
import {buildChangeViewModel} from '../scripts/diagnostics/m3c2/viewModel';

const root = process.env.EXRAY_ROOT ?? process.cwd();
const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ids = (xs: Array<{id: string}>) => xs.map((x) => x.id);
const reversed = <T extends {records: unknown[]; links: unknown[]}>(i: T): T => ({...i, records: [...i.records].reverse(), links: [...i.links].reverse()});

test('view model is derived from the real diffSnapshots output and the executed snapshots', () => {
  const s = runScenario();
  const again = diffSnapshots(s.before.snapshot, s.after.snapshot);
  assert.deepEqual(s.diff, again);
  assert.deepEqual(s.viewModel, buildChangeViewModel(s.before.snapshot, s.after.snapshot, again));
  assert.equal(s.viewModel.diffSchema, again.schema);
  assert.deepEqual(s.viewModel.before, {snapshotId: 'm3c2-baseline', fingerprint: s.before.snapshotFingerprint});
  assert.deepEqual(s.viewModel.after, {snapshotId: 'm3c2-target', fingerprint: s.after.snapshotFingerprint});
  const html = renderChangePages(s.viewModel);
  for (const page of [html.overview, html.detail]) {
    assert.ok(page.includes(escHtml(s.before.snapshotFingerprint)));
    assert.ok(page.includes(escHtml(s.after.snapshotFingerprint)));
  }
});

test('states exactly match the diff collections; the scenario has the bounded mix', () => {
  const {diff, viewModel: vm, after} = runScenario();
  const of = (xs: Array<{state: string; id: string}>, state: string) => xs.filter((x) => x.state === state).map((x) => x.id);
  assert.deepEqual(of(vm.nodes, 'added'), ids(diff.entities.added));
  assert.deepEqual(of(vm.nodes, 'removed'), ids(diff.entities.removed));
  assert.deepEqual(of(vm.nodes, 'modified'), ids(diff.entities.modified));
  assert.deepEqual(of(vm.edges, 'added'), ids(diff.relationships.added));
  assert.deepEqual(of(vm.edges, 'removed'), ids(diff.relationships.removed));
  assert.deepEqual(of(vm.edges, 'modified'), ids(diff.relationships.modified));
  const changed = new Set([...ids(diff.entities.added), ...ids(diff.entities.modified)]);
  assert.deepEqual(
    of(vm.nodes, 'unchanged'),
    after.snapshot.entities.map((e) => e.id).filter((id) => !changed.has(id)),
  );
  assert.deepEqual(
    [diff.entities.added.length, diff.entities.removed.length, diff.entities.modified.length, diff.relationships.added.length, diff.relationships.removed.length, diff.relationships.modified.length],
    [1, 0, 1, 1, 1, 0],
  );
  assert.deepEqual(vm.entityCounts, {added: 1, removed: 0, modified: 1, unchanged: 2});
  assert.deepEqual(vm.relationshipCounts, {added: 1, removed: 1, modified: 0, unchanged: 1});
  // a removed fact is shown from the baseline, so it is still present in the model
  assert.deepEqual(ids(vm.edges), [...ids(diff.relationships.added), ...ids(diff.relationships.removed), 'L-2'].sort());
});

test('modified-field detail comes from changedFields and the diff facts, not authored labels', () => {
  const {diff, viewModel: vm} = runScenario();
  const m = diff.entities.modified[0];
  const d = vm.details[0];
  assert.equal(d.id, m.id);
  assert.deepEqual(d.fields.filter((f) => f.changed).map((f) => f.field), m.changedFields);
  const name = d.fields.find((f) => f.field === 'name')!;
  assert.equal(name.before, m.before.name);
  assert.equal(name.after, m.after.name);
  const attrs = d.fields.find((f) => f.field === 'attributes')!;
  assert.equal(attrs.before, stableStringify(m.before.attributes));
  assert.equal(attrs.after, stableStringify(m.after.attributes));
  assert.deepEqual(attrs.attributeKeys?.filter((k) => k.changed).map((k) => k.key), ['replicas']);
  // a different edit changes the changed-field set, and the detail follows it
  const t = targetInput();
  t.records[0].label = baselineInput().records[0].label;
  t.records[0].props = baselineInput().records[0].props;
  t.records[0].note = 'Accepts and queues requests';
  const s2 = runScenario(baselineInput(), t);
  assert.deepEqual(s2.diff.entities.modified[0].changedFields, ['description']);
  assert.deepEqual(s2.viewModel.details[0].fields.filter((f) => f.changed).map((f) => f.field), ['description']);
});

test('provenance anchors shown come from the canonical facts', () => {
  const {diff, viewModel: vm} = runScenario();
  const m = diff.entities.modified[0];
  const d = vm.details[0];
  const expected = (sources: typeof m.before.sources) => sources.map((s) => ({sourceId: s.sourceId, nativeType: s.nativeType ?? '', nativeId: s.nativeId ?? ''}));
  assert.deepEqual(d.beforeAnchors, expected(m.before.sources));
  assert.deepEqual(d.afterAnchors, expected(m.after.sources));
  assert.ok(d.sourcesIdentical);
  const added = diff.entities.added[0];
  assert.deepEqual(vm.nodes.find((n) => n.id === added.id)!.anchors, expected(added.sources));
  const pages = renderChangePages(vm);
  assert.ok(pages.detail.includes(escHtml(m.after.sources[0].nativeId!)));
  assert.ok(pages.overview.includes(escHtml(added.sources[0].nativeId!)));
  assert.ok(pages.detail.includes('not a structural change'));
});

test('a provenance-only difference is not a change in the view model', () => {
  const snap = (nativeId: string): CanonicalSnapshot => ({
    metadata: {schema: SNAPSHOT_SCHEMA, snapshotId: nativeId, scopeId: 's', sourceId: 'x', capturedAt: '2026-01-01T00:00:00Z'},
    entities: [{id: 'e1', kind: 'service', name: 'Alpha', sources: [{sourceId: 'x', nativeId}]}],
    relationships: [],
  });
  const a = snap('src-1');
  const b = snap('src-2');
  const vm = buildChangeViewModel(a, b, diffSnapshots(a, b));
  assert.deepEqual(vm.nodes.map((n) => n.state), ['unchanged']);
  assert.equal(vm.details.length, 0);
  assert.deepEqual(vm.entityCounts, {added: 0, removed: 0, modified: 0, unchanged: 1});
  assert.ok(renderChangePages(vm).detail.includes('No modified entities'));
});

test('changing the fictional input changes the diff-driven model and pages', () => {
  const base = buildScenarioPages();
  const t = targetInput();
  t.records[0].props = {tier_cd: 'edge', replica_n: 7};
  t.records.push({oid: 'N-500', otype: 'RTM', label: 'Replay Runtime'});
  const changed = buildScenarioPages(baselineInput(), t);
  assert.notEqual(changed.viewModelJson, base.viewModelJson);
  assert.notEqual(changed.viewModel.after.fingerprint, base.viewModel.after.fingerprint);
  assert.deepEqual(changed.viewModel.entityCounts, {added: 2, removed: 0, modified: 1, unchanged: 2});
  assert.ok(changed.pages.overview.includes('Replay Runtime'));
  assert.ok(changed.pages.detail.includes('7'));
  assert.ok(!base.pages.overview.includes('Replay Runtime'));
  // removing an entity (and its relationships) shows as removed
  const gone = baselineInput();
  const t2 = targetInput();
  t2.records = t2.records.filter((r) => r.oid !== 'N-300');
  t2.links = t2.links.filter((l) => l.to_oid !== 'N-300' && l.from_oid !== 'N-300');
  const removed = runScenario(gone, t2);
  assert.deepEqual(removed.viewModel.nodes.filter((n) => n.state === 'removed').map((n) => n.id), ['N-300']);
});

test('reordered input does not change the diff, view model or pages', () => {
  const a = buildScenarioPages();
  const b = buildScenarioPages(reversed(baselineInput()), reversed(targetInput()));
  assert.equal(b.diffJson, a.diffJson);
  assert.equal(b.viewModelJson, a.viewModelJson);
  assert.deepEqual(b.pages, a.pages);
});

test('no unsupported risk / severity / rename semantics appear', () => {
  const s = buildScenarioPages();
  const banned = /risk|severity|impact|rename|renamed|confidence|collision|breaking|critical/i;
  assert.ok(!banned.test(s.viewModelJson));
  assert.ok(!banned.test(s.diffJson));
  // the only mention allowed is the explicit disclaimer
  const stripped = (html: string) => html.replace(/No risk, severity, impact or rename is implied\./g, '');
  assert.ok(!banned.test(stripped(s.pages.overview)));
  assert.ok(!banned.test(stripped(s.pages.detail)));
  assert.ok(s.pages.overview.includes('ILLUSTRATIVE') && s.pages.detail.includes('ILLUSTRATIVE'));
  assert.ok(s.pages.overview.includes('not customer-facing UI'));
});

test('diagnostic renderer and view model hard-code no fixture change facts', () => {
  for (const f of ['viewModel.ts', 'render.ts']) {
    const text = readFileSync(path.join(root, 'scripts/diagnostics/m3c2', f), 'utf8');
    assert.ok(!/\b[NL]-\d+|Intake|Gateway|Audit|Ledger|Validation|replica|fictional-native|m3c2-/.test(text), `${f} embeds fixture facts`);
  }
});

test('output ordering is deterministic: facts sorted by canonical id, repeatable bytes', () => {
  const a = buildScenarioPages();
  const b = buildScenarioPages();
  assert.equal(a.viewModelJson, b.viewModelJson);
  assert.deepEqual(a.pages, b.pages);
  const sorted = (xs: Array<{id: string}>) => ids(xs).every((id, i, arr) => i === 0 || arr[i - 1] < id);
  assert.ok(sorted(a.viewModel.nodes));
  assert.ok(sorted(a.viewModel.edges));
});

test('M3-C2 harness sources avoid platform randomness and clocks', () => {
  for (const f of ['viewModel.ts', 'render.ts', 'build.ts', 'generate.mjs']) {
    const code = readFileSync(path.join(root, 'scripts/diagnostics/m3c2', f), 'utf8').replace(/\/\/.*$/gm, '');
    assert.ok(!/Math\.random|Date\.now|new Date\(|crypto\.getRandomValues/.test(code), `${f} uses nondeterminism`);
  }
});

test('accepted M3-B2 / M3-B2R evidence is byte-unchanged', () => {
  // sha256 of each accepted file as of main at M3-C1; any edit fails this test.
  const pinned: Record<string, string> = {
    'm3-b2/README.md': 'cc7cf3a767a67fe98fe105002dd67f30527442dcbadf0df83f63e562ced8b8e4',
    'm3-b2/m3-b2-detail.png': 'ef6fb42732cc55ddd440464984af8512db27cb386e90cbcebdca13ad4f2ee20c',
    'm3-b2/m3-b2-overview.png': '08f490b96ab1bf7748b252570fbb7337eab9eac7f912579dcb11b72c1dfefe55',
    'm3-b2/manifest.json': 'a45f05c7c7f16cafca3c307bcca19659b8ca5180aed160e6faf39217320d441b',
    'm3-b2r/README.md': '3bb002df5e2b42cd8db9e638616b60b88ccff9c98c2dcea210c95c0c418d2ab4',
    'm3-b2r/m3-b2r-atlas.png': '806f85d1433d49d838c23b9b5f5a78af0576b2ce7067ce480f35eb30711d01e5',
    'm3-b2r/m3-b2r-cartography.png': '181111937d5f1a6db1b7c8461366d8457687039b9dd0ebc65ff5dcef8cf7681e',
    'm3-b2r/m3-b2r-comparison.png': 'ab8343a64ccc7ceeab73c597a13e1c7e2b9064ed1fbbbb6828369530034ff350',
    'm3-b2r/m3-b2r-exray.png': 'b7dfd470ee845473715c750d3ef243d16a0ed4448e1641cdef4a786eb69c7c82',
    'm3-b2r/manifest.json': '95cef95f234f86f627532376774a9c33534c13c40f72f8845d726f6cf3802041',
  };
  for (const [rel, hash] of Object.entries(pinned)) {
    const actual = createHash('sha256').update(readFileSync(path.join(root, 'docs/evidence', rel))).digest('hex');
    assert.equal(actual, hash, `${rel} changed`);
  }
});
