// Bundles tests/*.test.ts with esbuild (a dependency of Vite, so nothing new
// is installed) and runs them with Node's built-in test runner. The pure
// layers under test import nothing from Motion Canvas.
import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
import {mkdirSync, readdirSync} from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const testDir = path.join(root, 'tests');
const outDir = path.join(root, 'node_modules', '.cache', 'exray-tests');
mkdirSync(outDir, {recursive: true});

const entries = readdirSync(testDir)
  .filter(f => f.endsWith('.test.ts'))
  .sort()
  .map(f => path.join(testDir, f));

await build({
  entryPoints: entries,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outdir: outDir,
  outExtension: {'.js': '.mjs'},
  sourcemap: 'inline',
  logLevel: 'warning',
});

const outFiles = entries.map(e => path.join(outDir, path.basename(e).replace(/\.ts$/, '.mjs')));
const result = spawnSync(process.execPath, ['--test', ...outFiles], {stdio: 'inherit', cwd: root, env: {...process.env, EXRAY_ROOT: root}});
process.exit(result.status ?? 1);
