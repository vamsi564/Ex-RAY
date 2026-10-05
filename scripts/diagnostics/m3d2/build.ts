// M3-D2 scenario + pipeline. The ONLY place that declares which fictional input
// edits and which subjects exist. Both snapshots go through the real generic
// executor, divergence comes from the real divergeSnapshots, evidence from the
// real provenance trace API; the view model and pages derive from those results.
// Bundled by generate.mjs and by the tests.
import {
  executeAdapter,
  fictionalAdapter,
  fictionalNativeInputFixture,
  type FictionalNativeInput,
  type SnapshotContext,
} from '../../../src/exray/adapters';
import {divergeSnapshots} from '../../../src/exray/divergence';
import {stableStringify} from '../../../src/exray/utils';
import {renderInspectionPages} from './render';
import {buildInspectionViewModel, type Subject} from './viewModel';

export const REFERENCE_CONTEXT: SnapshotContext = {
  snapshotId: 'm3d2-reference',
  scopeId: 'scope-m3d2-fiction',
  capturedAt: '2026-10-05T00:00:00Z',
};
export const OBSERVED_CONTEXT: SnapshotContext = {...REFERENCE_CONTEXT, snapshotId: 'm3d2-observed'};

/** One subject per required still: modified, observedOnly, absentFromObserved. */
export const SUBJECTS: readonly Subject[] = [
  {factKind: 'entity', factId: 'N-100'},
  {factKind: 'entity', factId: 'N-400'},
  {factKind: 'relationship', factId: 'L-1'},
];

/** PROTOTYPE FICTION: reference native input (the shipped fictional fixture). */
export function referenceInput(): FictionalNativeInput {
  return structuredClone(fictionalNativeInputFixture);
}

/** PROTOTYPE FICTION: observed native input = reference + a bounded edit set. */
export function observedInput(): FictionalNativeInput {
  const input = referenceInput();
  input.records[0].props = {tier_cd: 'edge', replica_n: 3}; // modified entity: attributes
  input.records[0].label = 'Intake Gateway'; // modified entity: name
  input.records.push({oid: 'N-400', otype: 'DST', label: 'Audit Store'}); // observed-only entity
  input.links = input.links.filter((l) => l.lid !== 'L-1'); // relationship absent from observed
  return input;
}

export function runScenario(
  reference: FictionalNativeInput = referenceInput(),
  observed: FictionalNativeInput = observedInput(),
  subjects: readonly Subject[] = SUBJECTS,
) {
  const r = executeAdapter(fictionalAdapter, reference, REFERENCE_CONTEXT);
  const o = executeAdapter(fictionalAdapter, observed, OBSERVED_CONTEXT);
  const divergence = divergeSnapshots(r.snapshot, o.snapshot);
  const viewModel = buildInspectionViewModel(r.snapshot, o.snapshot, divergence, subjects);
  return {reference: r, observed: o, divergence, viewModel};
}

export function buildScenarioPages(reference?: FictionalNativeInput, observed?: FictionalNativeInput, subjects?: readonly Subject[]) {
  const s = runScenario(reference, observed, subjects);
  return {
    ...s,
    divergenceJson: stableStringify(s.divergence, 2) + '\n',
    viewModelJson: stableStringify(s.viewModel, 2) + '\n',
    pages: renderInspectionPages(s.viewModel),
  };
}
