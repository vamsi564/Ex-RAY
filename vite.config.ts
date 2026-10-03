import {defineConfig} from 'vite';
import motionCanvas from '@motion-canvas/vite-plugin';

export default defineConfig({
  plugins: [
    motionCanvas({
      project: ['./src/project.ts', './src/smoke.ts', './src/editorial-1.ts', './src/editorial-2.ts'],
    }),
  ],
});
