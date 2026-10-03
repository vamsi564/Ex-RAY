import {planStory} from '../exray/compiler';
import {compileScene} from '../exray/compiler/sceneCompiler';
import {editorialEvidence, editorialRender2, editorialStory} from '../exray/fixtures';

/** Motion Canvas bridge for the editorial story, texture variant 2. No architecture data lives here. */
const {plans} = planStory({bundle: editorialEvidence, story: editorialStory, render: editorialRender2});

export default compileScene(plans[0]);
