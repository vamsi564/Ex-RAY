import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {divergeSnapshots} from '../src/exray/divergence';
import {traceDivergenceFact} from '../src/exray/provenance';
import {observedInput, referenceInput, buildScenarioPages, runScenario, SUBJECTS} from '../scripts/diagnostics/m3d2/build';
import {renderInspectionPages} from '../scripts/diagnostics/m3d2/render';
import {buildInspectionViewModel} from '../scripts/diagnostics/m3d2/viewModel';

const root = process.env.EXRAY_ROOT ?? process.cwd();
const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const reversed = <T extends {records: unknown[]; links: unknown[]}>(i: T): T => ({...i, records: [...i.records].reverse(), links: [...i.links].reverse()});
const view = (vm: ReturnType<typeof runScenario>['viewModel'], id: string) => vm.views.find((v) => v.factId === id)!;

test('view model is produced only from the real divergence and provenance trace', () => {
  const s = runScenario();
  const again = divergeSnapshots(s.reference.snapshot, s.observed.snapshot);
  assert.deepEqual(s.divergence, again);
  assert.deepEqual(s.viewModel, buildInspectionViewModel(s.reference.snapshot, s.observed.snapshot, again, SUBJECTS));
  assert.deepEqual(s.viewModel.reference, {snapshotId: 'm3d2-reference', fingerprint: s.reference.snapshotFingerprint});
  assert.deepEqual(s.viewModel.observed, {snapshotId: 'm3d2-observed', fingerprint: s.observed.snapshotFingerprint});
  for (const v of s.viewModel.views) {
    const t = traceDivergenceFact(s.divergence, v.factKind, v.factId);
    assert.equal(v.state, t.comparison!.state);
    assert.equal(v.kind, t.fact.kind);
    assert.deepEqual(v.changedFields, t.comparison!.changedFields ?? []);
  }
});

test('states match divergence membership', () => {
  const {divergence: d, viewModel: vm} = runScenario();
  assert.deepEqual(d.entities.modified.map((m) => m.id), ['N-100']);
  assert.deepEqual(d.entities.observedOnly.map((e) => e.id), ['N-400']);
  assert.deepEqual(d.relationships.absentFromObserved.map((r) => r.id), ['L-1']);
  assert.equal(view(vm, 'N-100').state, 'modified');
  assert.equal(view(vm, 'N-400').state, 'observedOnly');
  assert.equal(view(vm, 'L-1').state, 'absentFromObserved');
  // a fact that is not divergent (unchanged) is rejected, not invented
  assert.throws(() => buildInspectionViewModel(runScenario().reference.snapshot, runScenario().observed.snapshot, d, [{factKind: 'entity', factId: 'N-200'}]));
});

test('supplied snapshots must match the divergence refs by snapshotId and fingerprint', () => {
  const s = runScenario();
  const subjects = [{factKind: 'entity' as const, factId: 'N-100'}];
  // same snapshotId, different graph bytes
  const tamper = (snap: typeof s.observed.snapshot) => {
    const c = structuredClone(snap);
    c.entities.find((e) => e.id === 'N-200')!.name = 'Different name, same snapshotId';
    return c;
  };
  const obsT = tamper(s.observed.snapshot);
  assert.equal(obsT.metadata.snapshotId, s.observed.snapshot.metadata.snapshotId);
  assert.throws(() => buildInspectionViewModel(s.reference.snapshot, obsT, s.divergence, subjects), /fingerprint/);
  const refT = tamper(s.reference.snapshot);
  assert.throws(() => buildInspectionViewModel(refT, s.observed.snapshot, s.divergence, subjects), /fingerprint/);
  // matching input still passes
  assert.doesNotThrow(() => buildInspectionViewModel(s.reference.snapshot, s.observed.snapshot, s.divergence, subjects));
});

test('modified view carries both sides in stable order with exact changedFields', () => {
  const {divergence: d, viewModel: vm} = runScenario();
  const v = view(vm, 'N-100');
  const m = d.entities.modified[0];
  assert.deepEqual(v.sides.map((x) => x.side), ['reference', 'observed']);
  assert.ok(v.sides.every((x) => x.present));
  assert.deepEqual(v.changedFields, m.changedFields);
  assert.deepEqual(v.sides[0].values.map((x) => x.field), m.changedFields);
  assert.equal(v.sides[0].values.find((x) => x.field === 'name')!.reference, m.before.name);
  assert.equal(v.sides[1].values.find((x) => x.field === 'name')!.observed, m.after.name);
});

test('one-sided states carry only the correct side', () => {
  const {viewModel: vm} = runScenario();
  const only = view(vm, 'N-400');
  assert.deepEqual(only.sides.map((x) => x.present), [false, true]);
  assert.deepEqual(only.sides[0].anchors, []);
  assert.deepEqual(only.changedFields, []);
  const absent = view(vm, 'L-1');
  assert.deepEqual(absent.sides.map((x) => x.present), [true, false]);
  assert.deepEqual(absent.sides[1].anchors, []);
  const pages = renderInspectionPages(vm);
  assert.equal(pages['observed-only-entity'].match(/No evidence on this side/g)?.length, 1);
  assert.equal(pages['absent-relationship'].match(/No evidence on this side/g)?.length, 1);
  assert.ok(!pages['modified-entity'].includes('No evidence on this side'));
});

test('source refs visible in the pages correspond exactly to the provenance trace', () => {
  const s = runScenario();
  const pages = renderInspectionPages(s.viewModel);
  const names: Record<string, string> = {'N-100': 'modified-entity', 'N-400': 'observed-only-entity', 'L-1': 'absent-relationship'};
  for (const v of s.viewModel.views) {
    const trace = traceDivergenceFact(s.divergence, v.factKind, v.factId);
    const html = pages[names[v.factId]];
    // the rendered lines, in order, are exactly the trace sources
    const lines = [...html.matchAll(/<div class="src"><span class="dim">([^<]*)<\/span>([^<]*)<\/div>/g)].map((m) => (m[1] + m[2]).replace(/ · /g, '|'));
    const expected = trace.evidence.flatMap((e) => e.sources.map((x) => [x.sourceId, x.nativeType, x.nativeId].filter((p) => p !== undefined).map((p) => escHtml(p as string)).join('|')));
    assert.deepEqual(lines, expected, v.factId);
    assert.ok(html.includes(`(${trace.evidence[0].sources.length})`));
    for (const e of trace.evidence) {
      assert.ok(html.includes(escHtml(e.snapshot.snapshotId)) && html.includes(escHtml(e.snapshot.fingerprint)));
    }
  }
});

test('source refs are carried verbatim, including optional metadata and order', () => {
  const s = runScenario();
  const ref = s.reference.snapshot;
  const obs = structuredClone(s.observed.snapshot);
  const e = obs.entities.find((x) => x.id === 'N-100')!;
  e.sources = [{sourceId: 'src-b', nativeId: 'b-1', metadata: {k: 'v'}}, {sourceId: 'src-a', nativeType: 'T', nativeId: 'a-1'}];
  const vm = buildInspectionViewModel(ref, obs, divergeSnapshots(ref, obs), [{factKind: 'entity', factId: 'N-100'}]);
  const anchors = vm.views[0].sides[1].anchors;
  assert.deepEqual(anchors, [{sourceId: 'src-b', nativeId: 'b-1', metadata: '{"k":"v"}'}, {sourceId: 'src-a', nativeType: 'T', nativeId: 'a-1'}]);
  const html = renderInspectionPages(vm)['modified-entity'];
  assert.ok(html.indexOf('src-b') < html.indexOf('src-a'));
  assert.ok(html.includes('metadata {&quot;k&quot;:&quot;v&quot;}'));
});

test('reordered input does not change the divergence, view model or pages', () => {
  const a = buildScenarioPages();
  const b = buildScenarioPages(reversed(referenceInput()), reversed(observedInput()));
  assert.equal(b.divergenceJson, a.divergenceJson);
  assert.equal(b.viewModelJson, a.viewModelJson);
  assert.deepEqual(b.pages, a.pages);
});

test('output is deterministic and responds to input changes', () => {
  const a = buildScenarioPages();
  const b = buildScenarioPages();
  assert.deepEqual(a.pages, b.pages);
  assert.equal(a.viewModelJson, b.viewModelJson);
  assert.deepEqual(Object.keys(a.pages), ['modified-entity', 'observed-only-entity', 'absent-relationship', 'comparison']);
  const o = observedInput();
  o.records[0].note = 'Accepts and queues requests';
  const c = buildScenarioPages(referenceInput(), o);
  assert.notEqual(c.viewModelJson, a.viewModelJson);
  assert.deepEqual(view(c.viewModel, 'N-100').changedFields, ['name', 'description', 'attributes']);
  assert.ok(c.pages['modified-entity'].includes('Accepts and queues requests'));
});

test('no unsupported risk / causality / rename semantics appear', () => {
  const s = buildScenarioPages();
  const banned = /risk|severity|impact|rename|renamed|confidence|owner|caus|breaking|critical|explanation/i;
  assert.ok(!banned.test(s.viewModelJson));
  const note = /No risk, severity, impact, confidence or rename is implied\./g;
  const causal = /not a causal claim\./g;
  for (const html of Object.values(s.pages)) {
    assert.ok(!banned.test(html.replace(note, '').replace(causal, '')));
    assert.ok(html.includes('ILLUSTRATIVE') && html.includes('not customer-facing UI'));
  }
});

test('diagnostic renderer and view model hard-code no fixture or vendor facts', () => {
  for (const f of ['viewModel.ts', 'render.ts']) {
    const text = readFileSync(path.join(root, 'scripts/diagnostics/m3d2', f), 'utf8');
    assert.ok(!/\b[NL]-\d+|Intake|Gateway|Audit|Ledger|Validation|replica|fictional-native|m3d2-|servicenow|sn_|cmdb/i.test(text), `${f} embeds fixture or vendor facts`);
  }
});

test('M3-D2 harness sources avoid platform randomness and clocks', () => {
  for (const f of ['viewModel.ts', 'render.ts', 'build.ts', 'generate.mjs']) {
    const code = readFileSync(path.join(root, 'scripts/diagnostics/m3d2', f), 'utf8').replace(/\/\/.*$/gm, '');
    assert.ok(!/Math\.random|Date\.now|new Date\(|crypto\.getRandomValues/.test(code), `${f} uses nondeterminism`);
  }
});

test('previously accepted evidence is byte-unchanged', () => {
  // sha256 of each accepted file as of main at M3-D1; any edit fails this test.
  const pinned: Record<string, string> = {
    'm3-c1/README.md': '10c2e5315979c7f815f9c8ba592e88682a9714701bf8b75ee2a2765016cc4bbc',
    'm3-c1/diff-example.json': '5ab00b331fec9a36e3f2f10ef48695a1d2f81290f62123ec944562ec8239407c',
    'm3-c2/README.md': '7cf1cd358b3962ce0675db95d51aea00e399298d7bf02bdeb8c3eee72bc99fc6',
    'm3-c2/diff.json': 'de7aaa02ae3aa7096ba788aca6b598c25dd30539c2fd6b9c9d9f1260d27c894b',
    'm3-c2/m3-c2-detail.png': '85f497faddc872f77ac57a17ece2cc17c2371076796cbe8abf971694476c3de0',
    'm3-c2/m3-c2-overview.png': '60097fb2a492caf602e8e44cdb9262606443666f4d60ab1e480a265987e5128d',
    'm3-c2/manifest.json': 'd0fd403b0acae662b88bb1a67d258e074b884121ea1ca7a564d94c209d2f161e',
    'm3-c2/view-model.json': '740735ad3262178d7dffb7875e3f48860856c54f825b5d873d746ea149cc436b',
    'm3-c3/README.md': '51d181e21a57d730f40e125dc09e80c760f84cba687f7a97f06cebbe4666db82',
    'm3-c3/divergence-example.json': 'f1b77af38111a8dba3b466d408a6a35a167e169ca1f9c5c4c74777efb25a068b',
    'm3-d1/README.md': '6a9808a63e4176f6cbcbfbcae9b1b5b5223132a8ccad2895aa76849ce9480936',
    'm3-d1/provenance-example.json': '556ec20ca964d6dd7e3e9fd3fb4a7be2e2a7aab1edb22acfc1e9aa1dfcfd8f94',
  };
  for (const [rel, hash] of Object.entries(pinned)) {
    const actual = createHash('sha256').update(readFileSync(path.join(root, 'docs/evidence', rel))).digest('hex');
    assert.equal(actual, hash, `${rel} changed`);
  }
});
