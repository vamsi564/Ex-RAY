import {makeProject} from '@motion-canvas/core';

import './fonts.css';
import './fonts';
import editorial1 from './scenes/editorial-1?scene';

/** Render-verification project for the editorial treatment, texture variant 1. */
export default makeProject({
  scenes: [editorial1],
});
