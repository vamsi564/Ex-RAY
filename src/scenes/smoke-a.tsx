import {planStory} from '../exray/compiler';
import {compileScene} from '../exray/compiler/sceneCompiler';
import {smokeEvidence, smokeRenderA, smokeStory} from '../exray/fixtures';

/** Motion Canvas bridge for the smoke fixture, variant A. No architecture data lives here. */
const {plans} = planStory({bundle: smokeEvidence, story: smokeStory, render: smokeRenderA});

export default compileScene(plans[0]);
