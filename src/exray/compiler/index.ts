import type {EvidenceBundle, RenderSpec, SceneSpec, StorySpec} from '../contracts';
import {getStylePack, type StylePack} from '../style';
import {buildRenderPlan, type RenderPlan} from './renderPlan';
import {buildSceneSpecs} from './sceneBuilder';

export {buildSceneSpecs} from './sceneBuilder';
export {buildRenderPlan} from './renderPlan';
export type * from './renderPlan';
export {buildTexture, validateTexturePolicy} from './texture';
export type {PlannedTexture, StipplePoint} from './texture';

/**
 * The pure half of the pipeline:
 *   EvidenceBundle + StorySpec -> SceneSpec[] -> RenderPlan[]
 *
 * No Motion Canvas import here, so this module runs in Node for tests. The
 * Motion Canvas emitter lives in `./sceneCompiler` and consumes `plans`.
 */
export interface PipelineInput {
  bundle: EvidenceBundle;
  story: StorySpec;
  render: RenderSpec;
}

export interface PipelineOutput {
  scenes: SceneSpec[];
  plans: RenderPlan[];
  style: StylePack;
}

export function planStory({bundle, story, render}: PipelineInput): PipelineOutput {
  if (render.storyId !== story.id) {
    throw new Error(`RenderSpec is for story "${render.storyId}" but received story "${story.id}"`);
  }
  if (render.customerId !== bundle.metadata.customerId) {
    throw new Error(`RenderSpec customer "${render.customerId}" does not match bundle customer "${bundle.metadata.customerId}"`);
  }
  if (render.snapshotId !== bundle.metadata.snapshotId) {
    throw new Error(`RenderSpec snapshot "${render.snapshotId}" does not match bundle snapshot "${bundle.metadata.snapshotId}"`);
  }
  const style = getStylePack(render.stylePack, render.styleVersion);
  const scenes = buildSceneSpecs(story, bundle);
  const plans = scenes.map(scene => buildRenderPlan(scene, render, style));
  return {scenes, plans, style};
}
