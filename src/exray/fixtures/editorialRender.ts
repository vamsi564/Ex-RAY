import {createRenderSpec, type RenderIdentity} from '../contracts';

const identity: Omit<RenderIdentity, 'variant'> = {
  storyId: 'story-editorial-validation-change',
  customerId: 'editorial-fictional',
  snapshotId: 'snap-editorial-001',
  stylePack: 'editorial-light',
  styleVersion: '1',
};

/** Variant 1: the open, diffuse texture envelope. */
export const editorialRender1 = createRenderSpec({...identity, variant: '1'});

/** Variant 2: the concentrated peripheral texture envelope with a clear centre. */
export const editorialRender2 = createRenderSpec({...identity, variant: '2'});
