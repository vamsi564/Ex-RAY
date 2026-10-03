import type {StorySpec} from '../contracts';

/**
 * The narrative told from `sampleEvidence`: one beat that establishes the
 * order path and reveals the single modified component.
 */
export const sampleStory: StorySpec = {
  id: 'story-order-path-change',
  title: 'What changed in the order path',
  audience: 'engineer',
  targetDuration: 12,
  evidenceBundleId: 'bundle-acme-order-path-001',
  beats: [
    {
      id: 'beat-reveal-runtime-change',
      intent: 'reveal-change',
      statement: 'The Order Runtime changed. The gateway and the database did not.',
      focus: ['order-runtime'],
      includes: {
        entities: ['api-gateway', 'order-runtime', 'orders-db'],
        relationships: ['gateway-calls-runtime', 'runtime-writes-db'],
        changes: ['change-runtime-retry'],
      },
      emphasis: 'normal',
      targetDuration: 12,
    },
  ],
};
