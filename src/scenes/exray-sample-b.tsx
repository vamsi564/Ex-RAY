import {planStory} from '../exray/compiler';
import {compileScene} from '../exray/compiler/sceneCompiler';
import {sampleEvidence, sampleRenderB, sampleStory} from '../exray/fixtures';

/**
 * Motion Canvas bridge for the sample story, variant B: the same evidence,
 * story and style as variant A; only the RenderSpec `variant` differs.
 */
const {plans} = planStory({bundle: sampleEvidence, story: sampleStory, render: sampleRenderB});

export default compileScene(plans[0]);
