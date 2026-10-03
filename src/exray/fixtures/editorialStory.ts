import type {StorySpec} from '../contracts';

/** Four beats, one composition: establish, follow, reveal the change, return to context. */
export const editorialStory: StorySpec = {
  id: 'story-editorial-validation-change',
  title: 'A validation setting changed',
  audience: 'engineer',
  targetDuration: 12,
  evidenceBundleId: 'bundle-editorial-validation-001',
  beats: [
    {
      id: 'establish',
      scene: 'main',
      intent: 'establish',
      statement: 'Three components: Intake Service, Validation Runtime and Ledger Store.',
      focus: [],
      includes: {
        entities: ['intake-service', 'validation-runtime', 'ledger-store'],
        relationships: ['intake-calls-validation', 'validation-writes-ledger'],
        changes: [],
      },
      targetDuration: 2,
    },
    {
      id: 'follow',
      scene: 'main',
      intent: 'follow',
      statement: 'A request passes from Intake Service through Validation Runtime into Ledger Store.',
      focus: [],
      includes: {
        entities: ['intake-service', 'validation-runtime', 'ledger-store'],
        relationships: ['intake-calls-validation', 'validation-writes-ledger'],
        changes: [],
      },
      flow: {label: 'request'},
      targetDuration: 3,
    },
    {
      id: 'reveal',
      scene: 'main',
      intent: 'reveal-change',
      statement: 'Validation Runtime changed: validationMode is now schema, not basic.',
      focus: ['validation-runtime'],
      includes: {
        entities: ['intake-service', 'validation-runtime', 'ledger-store'],
        relationships: ['intake-calls-validation', 'validation-writes-ledger'],
        changes: ['change-validation-mode'],
      },
      targetDuration: 4,
    },
    {
      id: 'context',
      scene: 'main',
      intent: 'return-to-context',
      statement: 'Intake Service and Ledger Store are unchanged. Only Validation Runtime changed.',
      focus: ['validation-runtime'],
      includes: {
        entities: ['intake-service', 'validation-runtime', 'ledger-store'],
        relationships: ['intake-calls-validation', 'validation-writes-ledger'],
        changes: ['change-validation-mode'],
      },
      targetDuration: 3,
    },
  ],
};
