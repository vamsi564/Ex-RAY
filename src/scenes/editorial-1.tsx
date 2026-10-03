import {planStory} from '../exray/compiler';
import {compileScene} from '../exray/compiler/sceneCompiler';
import {editorialEvidence, editorialRender1, editorialStory} from '../exray/fixtures';

/** Motion Canvas bridge for the editorial story, texture variant 1. No architecture data lives here. */
const {plans} = planStory({bundle: editorialEvidence, story: editorialStory, render: editorialRender1});

export default compileScene(plans[0]);
