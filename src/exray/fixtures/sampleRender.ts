import {createRenderSpec, type RenderIdentity} from '../contracts';

/** Identity shared by every render of the sample story. */
export const sampleRenderIdentity: Omit<RenderIdentity, 'variant'> = {
  storyId: 'story-order-path-change',
  customerId: 'acme-fictional',
  snapshotId: 'snap-2026-10-03',
  stylePack: 'stone-light',
  styleVersion: '1',
};

/** Variant A: the reference render. */
export const sampleRenderA = createRenderSpec({...sampleRenderIdentity, variant: 'A'});

/** Variant B: identical in every field except `variant`. */
export const sampleRenderB = createRenderSpec({...sampleRenderIdentity, variant: 'B'});
