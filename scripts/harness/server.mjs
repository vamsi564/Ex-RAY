// A Vite dev server for one Motion Canvas project, started programmatically so
// the harness owns its lifecycle (and can always close it). The export plugin
// writes frames to `outputDir/<projectName>/`, so each run gets its own folder.
import path from 'node:path';
import {createServer} from 'vite';
import motionCanvasPlugin from '@motion-canvas/vite-plugin';

// The plugin ships as CommonJS; under ESM interop its function sits on `.default`.
const motionCanvas = motionCanvasPlugin.default ?? motionCanvasPlugin;

export const HOST = '127.0.0.1';

export async function startServer({root, project, outputDir, port}) {
  const server = await createServer({
    configFile: false,
    root,
    logLevel: 'silent',
    clearScreen: false,
    plugins: [motionCanvas({project: [project], output: outputDir})],
    server: {host: HOST, port, strictPort: true, hmr: {host: HOST, port}},
  });
  await server.listen();
  const url = `http://${HOST}:${port}/`;
  return {
    url,
    origin: `http://${HOST}:${port}`,
    projectName: path.parse(project).name,
    close: () => server.close(),
  };
}
