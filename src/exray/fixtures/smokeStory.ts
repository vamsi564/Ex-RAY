import type {StorySpec} from '../contracts';

/** One seven-second beat; long enough for the indicator pulses, short enough to render often. */
export const smokeStory: StorySpec = {
  id: 'story-smoke-ledger',
  title: 'Render verification smoke',
  audience: 'engineer',
  targetDuration: 7,
  evidenceBundleId: 'bundle-smoke-ledger-001',
  beats: [
    {
      id: 'beat-smoke',
      intent: 'reveal-change',
      statement: 'The Ledger Store changed. The Intake Service did not.',
      focus: ['ledger-store'],
      includes: {
        entities: ['intake-service', 'ledger-store'],
        relationships: ['intake-writes-ledger'],
        changes: ['change-ledger-index'],
      },
      emphasis: 'normal',
      targetDuration: 7,
    },
  ],
};
