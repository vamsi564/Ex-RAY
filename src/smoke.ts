import {makeProject} from '@motion-canvas/core';

// Fonts are registered here, on the project the render harness opens, so the
// font gate can verify them before any frame is exported.
import './fonts.css';
import './fonts';
import smokeA from './scenes/smoke-a?scene';

/** Render-verification project: exactly one short fictional scene. */
export default makeProject({
  scenes: [smokeA],
});
