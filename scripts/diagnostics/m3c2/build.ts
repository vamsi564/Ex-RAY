// M3-C2 scenario + pipeline. The ONLY place that declares which fictional input
// edits exist. Both snapshots go through the real generic executor, the change
// set is computed by the real diffSnapshots, and the view model and pages are
// derived from those results. Bundled by generate.mjs and by the tests.
import {
  executeAdapter,
  fictionalAdapter,
  fictionalNativeInputFixture,
  type FictionalNativeInput,
  type SnapshotContext,
} from '../../../src/exray/adapters';
import {diffSnapshots} from '../../../src/exray/diff';
import {stableStringify} from '../../../src/exray/utils';
import {renderChangePages} from './render';
import {buildChangeViewModel} from './viewModel';

export const BEFORE_CONTEXT: SnapshotContext = {
  snapshotId: 'm3c2-baseline',
  scopeId: 'scope-m3c2-fiction',
  capturedAt: '2026-10-05T00:00:00Z',
};
export const AFTER_CONTEXT: SnapshotContext = {...BEFORE_CONTEXT, snapshotId: 'm3c2-target'};

/** PROTOTYPE FICTION: baseline native input (the shipped fictional fixture). */
export function baselineInput(): FictionalNativeInput {
  return structuredClone(fictionalNativeInputFixture);
}

/** PROTOTYPE FICTION: target native input = baseline + a bounded edit set. */
export function targetInput(): FictionalNativeInput {
  const input = baselineInput();
  input.records[0].props = {tier_cd: 'edge', replica_n: 3}; // modified entity: attributes
  input.records[0].label = 'Intake Gateway'; // modified entity: name
  input.records.push({oid: 'N-400', otype: 'DST', label: 'Audit Store'}); // added entity
  input.links = input.links.filter((l) => l.lid !== 'L-1'); // removed relationship
  input.links.push({lid: 'L-3', from_oid: 'N-200', to_oid: 'N-400', ltype: 'PUT'}); // added relationship
  return input;
}

export function runScenario(before: FictionalNativeInput = baselineInput(), after: FictionalNativeInput = targetInput()) {
  const b = executeAdapter(fictionalAdapter, before, BEFORE_CONTEXT);
  const a = executeAdapter(fictionalAdapter, after, AFTER_CONTEXT);
  const diff = diffSnapshots(b.snapshot, a.snapshot);
  const viewModel = buildChangeViewModel(b.snapshot, a.snapshot, diff);
  return {before: b, after: a, diff, viewModel};
}

export function buildScenarioPages(before?: FictionalNativeInput, after?: FictionalNativeInput) {
  const s = runScenario(before, after);
  return {
    ...s,
    diffJson: stableStringify(s.diff, 2) + '\n',
    viewModelJson: stableStringify(s.viewModel, 2) + '\n',
    pages: renderChangePages(s.viewModel),
  };
}
