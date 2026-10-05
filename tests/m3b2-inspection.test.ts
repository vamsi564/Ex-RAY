import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {executeAdapter} from '../src/exray/adapters';
import {
  serviceNowSchemaAdapter,
  serviceNowSchemaContextFixture,
  serviceNowSchemaFixture,
  type ServiceNowSchemaInput,
} from '../src/exray/adapters/servicenow';
import {buildConceptPages, buildFixturePages, buildFixtureViewModel} from '../scripts/diagnostics/m3b2/build';
import {renderConceptPages} from '../scripts/diagnostics/m3b2/concepts';
import {renderInspectionPages} from '../scripts/diagnostics/m3b2/render';
import {buildInspectionViewModel} from '../scripts/diagnostics/m3b2/viewModel';

const root = process.env.EXRAY_ROOT ?? process.cwd();
const run = (input: ServiceNowSchemaInput) => executeAdapter(serviceNowSchemaAdapter, input, serviceNowSchemaContextFixture);
const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

test('view model mirrors the executed snapshot exactly (truth source)', () => {
  const result = run(serviceNowSchemaFixture);
  const vm = buildFixtureViewModel();
  assert.equal(vm.fingerprint, result.snapshotFingerprint);
  assert.deepEqual(vm.metadata, result.snapshot.metadata);
  assert.deepEqual(vm.entities.map(e => [e.id, e.kind, e.name]), result.snapshot.entities.map(e => [e.id, e.kind, e.name]));
  assert.deepEqual(
    vm.relationships.map(r => [r.id, r.kind, r.from, r.to]),
    result.snapshot.relationships.map(r => [r.id, r.kind, r.from, r.to]),
  );
  assert.equal(vm.entities.length, 5);
  assert.equal(vm.relationships.length, 4);
});

test('graph facts follow the adapter, not a duplicate graph: changing the input changes the view model and pages', () => {
  const changed = structuredClone(serviceNowSchemaFixture) as {tables: any[]; dictionary: any[]};
  changed.dictionary.push({sys_id: 'f1000000000000000000000000000009', name: 'u_fict_asset', element: 'u_extra_probe'});
  const vm = buildInspectionViewModel(changed as ServiceNowSchemaInput, run(changed as ServiceNowSchemaInput));
  assert.equal(vm.entities.length, 6);
  assert.notEqual(vm.fingerprint, buildFixtureViewModel().fingerprint);
  const html = renderInspectionPages(vm).overview;
  assert.ok(html.includes('u_extra_probe'));
  assert.ok(html.includes(escHtml(vm.fingerprint)));
});

test('harness sources hold no hand-authored graph facts', () => {
  for (const f of ['viewModel.ts', 'render.ts']) {
    const text = readFileSync(path.join(root, 'scripts/diagnostics/m3b2', f), 'utf8');
    assert.ok(!/u_fict|servicenow:(table|field)|f0000000|f1000000/.test(text), `${f} must not embed fixture facts`);
  }
});

test('every provenance anchor resolves to a supplied row, and the board shows them', () => {
  const vm = buildFixtureViewModel();
  for (const x of [...vm.entities, ...vm.relationships]) {
    assert.ok(x.anchors.length > 0);
    assert.ok(x.anchors.every(a => a.resolved), `${x.id} has an unresolved anchor`);
  }
  const {detail} = buildFixturePages();
  const server = vm.entities.find(e => e.id.endsWith(':u_fict_server') && e.kind === 'table')!;
  assert.ok(detail.includes(server.anchors[0].nativeId));
  const field = vm.entities.find(e => e.kind === 'field' && e.name === 'u_hostname')!;
  assert.ok(detail.includes(field.anchors[0].nativeId));
});

test('a dangling anchor is flagged rather than hidden', () => {
  const result = run(serviceNowSchemaFixture);
  const other = structuredClone(serviceNowSchemaFixture) as {tables: any[]; dictionary: any[]};
  other.dictionary = other.dictionary.slice(1); // the executed result still anchors to the removed row
  const vm = buildInspectionViewModel(other as ServiceNowSchemaInput, result);
  assert.ok(vm.entities.some(e => e.anchors.some(a => !a.resolved)));
  assert.ok(renderInspectionPages(vm).overview.includes('UNRESOLVED'));
});

test('pages are deterministic and the overview carries the fictional marker', () => {
  const a = buildFixturePages();
  const b = buildFixturePages();
  assert.deepEqual(a, b);
  assert.ok(a.overview.includes('ILLUSTRATIVE'));
  assert.ok(a.detail.includes('ILLUSTRATIVE'));
  assert.ok(a.overview.includes(buildFixtureViewModel().fingerprint));
});

test('M3-B2R concepts: three distinct deterministic pages from one executed snapshot, marked, no embedded facts', () => {
  const vm = buildFixtureViewModel();
  const a = buildConceptPages();
  assert.deepEqual(a, buildConceptPages());
  const pages = [a.atlas, a.cartography, a.exray];
  assert.equal(new Set(pages).size, 3);
  for (const html of pages) {
    assert.ok(html.includes('ILLUSTRATIVE'));
    assert.ok(html.includes(escHtml(vm.fingerprint)));
    for (const e of vm.entities) assert.ok(html.includes(escHtml(e.name)), `${e.name} missing`);
  }
  const text = readFileSync(path.join(root, 'scripts/diagnostics/m3b2/concepts.ts'), 'utf8');
  assert.ok(!/u_fict|servicenow:(table|field)|f0000000|f1000000/.test(text), 'concepts.ts must not embed fixture facts');
  assert.ok(!/Math\.random|Date\.now|new Date\(|crypto\.getRandomValues/.test(text.replace(/\/\/.*$/gm, '')));
});

test('M3-B2R concepts follow the adapter: a changed input appears in all three', () => {
  const changed = structuredClone(serviceNowSchemaFixture) as {tables: any[]; dictionary: any[]};
  changed.dictionary.push({sys_id: 'f1000000000000000000000000000009', name: 'u_fict_asset', element: 'u_extra_probe'});
  const vm = buildInspectionViewModel(changed as ServiceNowSchemaInput, run(changed as ServiceNowSchemaInput));
  const p = renderConceptPages(vm);
  for (const html of [p.atlas, p.cartography, p.exray]) assert.ok(html.includes('u_extra_probe'));
});

test('harness sources avoid platform randomness and clocks', () => {
  for (const f of ['viewModel.ts', 'render.ts', 'concepts.ts', 'build.ts', 'generate.mjs']) {
    const text = readFileSync(path.join(root, 'scripts/diagnostics/m3b2', f), 'utf8');
    const code = text.replace(/\/\/.*$/gm, '');
    if (f === 'generate.mjs') {
      assert.ok(!/Math\.random|new Date\(|crypto\.getRandomValues/.test(code));
      continue; // generate.mjs uses Date.now only for an import cache-buster, never in output
    }
    assert.ok(!/Math\.random|Date\.now|new Date\(|crypto\.getRandomValues/.test(code), `${f} uses nondeterminism`);
  }
});
