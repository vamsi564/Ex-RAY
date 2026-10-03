import {makeProject} from '@motion-canvas/core';

import exraySampleA from './scenes/exray-sample-a?scene';
import exraySampleB from './scenes/exray-sample-b?scene';

export default makeProject({
  scenes: [exraySampleA, exraySampleB],
});
