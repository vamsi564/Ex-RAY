// Compare two render manifests: every stable field and every frame hash.
import {diffStable} from './manifest.mjs';

export function compareRuns(a, b) {
  const {volatile: _va, ...sa} = a;
  const {volatile: _vb, ...sb} = b;
  const fieldDiffs = diffStable(sa, sb).filter(d => !d.path.startsWith('frames.sha256'));
  const names = new Set([...Object.keys(a.frames.sha256), ...Object.keys(b.frames.sha256)]);
  const frameMismatches = [];
  for (const name of [...names].sort()) {
    if (a.frames.sha256[name] !== b.frames.sha256[name]) {
      frameMismatches.push({name, a: a.frames.sha256[name], b: b.frames.sha256[name]});
    }
  }
  return {
    ok: fieldDiffs.length === 0 && frameMismatches.length === 0,
    fieldDiffs,
    frameCount: names.size,
    matchingFrames: names.size - frameMismatches.length,
    frameMismatches,
  };
}
