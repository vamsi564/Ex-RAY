import {createRenderSpec} from '../contracts';

/** The smoke render uses the neutral pack, whose fonts are the bundled alias only. */
export const smokeRenderA = createRenderSpec({
  storyId: 'story-smoke-ledger',
  customerId: 'harness-fictional',
  snapshotId: 'snap-smoke-001',
  stylePack: 'neutral',
  styleVersion: '1',
  variant: 'A',
});
