import {planStory} from '../exray/compiler';
import {compileScene} from '../exray/compiler/sceneCompiler';
import {sampleEvidence, sampleRenderA, sampleStory} from '../exray/fixtures';

/**
 * Motion Canvas bridge for the sample story, variant A.
 * Nothing about the architecture is written here; change the fixtures in
 * src/exray/fixtures to change what appears.
 */
const {plans} = planStory({bundle: sampleEvidence, story: sampleStory, render: sampleRenderA});

export default compileScene(plans[0]);
