// Render manifest: everything needed to say "this environment produced these
// bytes". `stableFields` strips what legitimately differs between two runs of
// the same thing (timestamps, run ids, output paths, timings).
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const sha256 = buffer => createHash('sha256').update(buffer).digest('hex');
export const sha256File = file => sha256(readFileSync(file));

function git(root, args) {
  return execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();
}

export function codeRevision(root) {
  const head = git(root, ['rev-parse', 'HEAD']);
  const status = git(root, ['status', '--porcelain']);
  return {head, dirty: status.length > 0, changedPaths: status ? status.split('\n').length : 0};
}

/**
 * Digest of the working tree as git sees it (tracked plus untracked-not-ignored
 * files), excluding generated output and the evidence folder. Covers uncommitted
 * edits, which HEAD alone would hide.
 */
export function sourceDigest(root) {
  const listed = git(root, ['ls-files', '--cached', '--others', '--exclude-standard', '-z'])
    .split('\0')
    .filter(p => p && !p.startsWith('output/') && !p.startsWith('docs/evidence/'))
    .sort();
  const hash = createHash('sha256');
  for (const rel of listed) {
    hash.update(rel).update('\0').update(readFileSync(path.join(root, rel))).update('\0');
  }
  return {sha256: hash.digest('hex'), fileCount: listed.length, excludes: ['output/', 'docs/evidence/']};
}

export function toolVersions(root) {
  const require = (p) => JSON.parse(readFileSync(path.join(root, 'node_modules', p, 'package.json'), 'utf8')).version;
  return {
    node: process.version,
    npm: execFileSync('npm', ['--version'], {cwd: root, encoding: 'utf8'}).trim(),
    puppeteerCore: require('puppeteer-core'),
    motionCanvasCore: require('@motion-canvas/core'),
    motionCanvas2d: require('@motion-canvas/2d'),
    motionCanvasUi: require('@motion-canvas/ui'),
    motionCanvasVitePlugin: require('@motion-canvas/vite-plugin'),
    vite: require('vite'),
    esbuild: require('esbuild'),
  };
}

export function platformInfo() {
  return {platform: os.platform(), release: os.release(), arch: os.arch(), cpuModel: os.cpus()[0]?.model ?? 'unknown'};
}

/** The comparable part of a manifest. */
export function stableFields(manifest) {
  const {runId, startedAt, finishedAt, timings, outputDir, manifestPath, ...rest} = manifest;
  return rest;
}

export function diffStable(a, b) {
  const diffs = [];
  const walk = (x, y, trail) => {
    if (typeof x !== typeof y || (x && typeof x === 'object') !== (y && typeof y === 'object')) {
      diffs.push({path: trail, a: x, b: y});
      return;
    }
    if (x && typeof x === 'object') {
      const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
      for (const k of keys) {
        walk(x[k], y[k], trail ? `${trail}.${k}` : k);
      }
      return;
    }
    if (x !== y) {
      diffs.push({path: trail, a: x, b: y});
    }
  };
  walk(stableFields(a), stableFields(b), '');
  return diffs;
}
