// Expected-frame derivation and on-disk verification.
//
// Convention (from @motion-canvas/core 3.17.2 Renderer + ImageExporter and the
// vite plugin's exporter partial):
//   from = ceil(range[0] * fps)
//   to   = min(playback.duration, ceil(range[1] * fps))   -- inclusive
//   file = <output>/<projectName>/<frame padded to 6 digits>.<ext from MIME type>
// where playback.duration for a scene of D seconds is D * fps (frame 0 is the
// first frame, frame D*fps the last).
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {readPngInfo} from './png.mjs';
import {sha256} from './manifest.mjs';

export const FRAME_CONVENTION =
  'from=ceil(range[0]*fps); to=min(durationSeconds*fps, ceil(range[1]*fps)), inclusive; ' +
  'file=<output>/<projectName>/<frame zero-padded to 6>.png (groupByScene=false)';

export function expectedFrames({range, fps, durationSeconds}) {
  const from = Math.ceil(range[0] * fps);
  const to = Math.min(Math.round(durationSeconds * fps), Math.ceil(range[1] * fps));
  if (!(to >= from)) {
    throw new Error(`frames: empty range ${from}..${to}`);
  }
  const names = [];
  for (let f = from; f <= to; f++) {
    names.push(`${String(f).padStart(6, '0')}.png`);
  }
  return {from, to, count: names.length, names};
}

/** All expected files present, readable, right size, nothing extra. Throws on the first problem. */
export function verifyFrames(dir, expected, size) {
  const present = readdirSync(dir).filter(f => !f.startsWith('.')).sort();
  const expectedSet = new Set(expected.names);
  const missing = expected.names.filter(n => !present.includes(n));
  if (missing.length > 0) {
    throw new Error(`frames: ${missing.length} missing (first: ${missing.slice(0, 3).join(', ')})`);
  }
  const extra = present.filter(n => !expectedSet.has(n));
  if (extra.length > 0) {
    throw new Error(`frames: ${extra.length} unexpected files (first: ${extra.slice(0, 3).join(', ')})`);
  }
  const hashes = {};
  for (const name of expected.names) {
    const buffer = readFileSync(path.join(dir, name));
    const info = readPngInfo(buffer);
    if (!info.ok) {
      throw new Error(`frames: ${name}: ${info.reason}`);
    }
    if (info.width !== size.x || info.height !== size.y) {
      throw new Error(`frames: ${name}: ${info.width}x${info.height}, expected ${size.x}x${size.y}`);
    }
    hashes[name] = sha256(buffer);
  }
  return hashes;
}

/** Polls until every expected file exists, is a complete PNG, and sizes are stable. */
export async function waitForFrames(dir, expected, {timeoutMs, isIdle, pollMs = 500}) {
  const deadline = Date.now() + timeoutMs;
  let lastSizes = '';
  let stablePolls = 0;
  while (Date.now() < deadline) {
    let listing = [];
    try {
      listing = readdirSync(dir).filter(f => f.endsWith('.png'));
    } catch {
      listing = [];
    }
    const have = expected.names.filter(n => listing.includes(n));
    if (have.length === expected.count) {
      const sizes = have.map(n => statSync(path.join(dir, n)).size).join(',');
      stablePolls = sizes === lastSizes ? stablePolls + 1 : 0;
      lastSizes = sizes;
      const complete = have.every(n => readPngInfo(readFileSync(path.join(dir, n))).ok);
      if (complete && stablePolls >= 2 && (await isIdle())) {
        return {waitedMs: timeoutMs - (deadline - Date.now())};
      }
    }
    await new Promise(r => setTimeout(r, pollMs));
  }
  let listing = [];
  try {
    listing = readdirSync(dir).filter(f => f.endsWith('.png'));
  } catch {}
  throw new Error(`frames: timed out after ${timeoutMs} ms with ${listing.length}/${expected.count} files present`);
}
