// Render verification: preflight, two fresh renders, frame-by-frame comparison,
// and the negative tests (missing frame, missing font asset, missing font
// registration, network blocker). Prints PASS/FAIL per step; exits non-zero if
// any step fails. Usage: node scripts/harness/verify.mjs [--scene smoke-a]
import {copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import puppeteer from 'puppeteer-core';
import {CHROME_ARGS, resolveChromePath} from './browser.mjs';
import {compareRuns} from './compare.mjs';
import {verifyFrames} from './frames.mjs';
import {verifySceneFonts} from './fontGate.mjs';
import {sha256File} from './manifest.mjs';
import {exerciseNetworkPolicy, installNetworkPolicy} from './network.mjs';
import {runPreflight} from './preflight.mjs';
import {MUTATION_LOCK, ROOT, renderScene} from './render.mjs';
import {startServer} from './server.mjs';

const sceneName = process.argv.includes('--scene') ? process.argv[process.argv.indexOf('--scene') + 1] : 'smoke-a';
const skipNegative = process.argv.includes('--skip-negative');
const basePort = process.argv.includes('--port') ? Number(process.argv[process.argv.indexOf('--port') + 1]) : 9310;
const labelA = process.argv.includes('--labels') ? process.argv[process.argv.indexOf('--labels') + 1].split(',') : ['A', 'B'];
const base = path.join(ROOT, 'output', 'harness', `verify-${sceneName}-${Date.now()}`);
mkdirSync(base, {recursive: true});
const results = [];
const step = async (name, fn) => {
  const t0 = Date.now();
  try {
    const detail = await fn();
    results.push({name, status: 'PASS', ms: Date.now() - t0, detail});
    console.log(`PASS  ${name}${detail?.summary ? `  (${detail.summary})` : ''}`);
  } catch (e) {
    results.push({name, status: 'FAIL', ms: Date.now() - t0, error: String(e.message ?? e)});
    console.log(`FAIL  ${name}: ${e.message ?? e}`);
  }
};
/** A step that must throw; passes only if it fails with the expected text. */
const mustFail = async (name, fn, expectedText) => {
  await step(name, async () => {
    let threw;
    try {
      await fn();
    } catch (e) {
      threw = e;
    }
    if (!threw) {
      throw new Error('did not fail, but was required to');
    }
    if (!String(threw.message).includes(expectedText)) {
      throw new Error(`failed for the wrong reason: ${threw.message}`);
    }
    return {summary: `rejected: ${String(threw.message).slice(0, 110)}`};
  });
};

const FONT = path.join(ROOT, 'public/fonts/inter/InterVariable.woff2');
const FONT_CSS = path.join(ROOT, 'src/fonts.ts');
const fontHashBefore = sha256File(FONT);
const cssBefore = readFileSync(FONT_CSS);

let runA;
let runB;

await step('preflight: puppeteer-core drives system Chrome and exports canvas PNG', async () => {
  const record = await runPreflight();
  return {summary: `${record.browserVersion}, puppeteer-core ${record.puppeteerCore}`, record};
});

await step(`render ${labelA[0]}: fresh server and browser`, async () => {
  runA = await renderScene({sceneName, runDir: path.join(base, 'run-a'), port: basePort});
  return {summary: `${runA.manifest.frames.count} frames, ${runA.manifest.network.externalResponseCount} external responses`};
});

await step(`render ${labelA[1]}: fresh server and browser`, async () => {
  runB = await renderScene({sceneName, runDir: path.join(base, 'run-b'), port: basePort});
  return {summary: `${runB.manifest.frames.count} frames, ${runB.manifest.network.externalResponseCount} external responses`};
});

await step('compare A and B: stable manifest fields and every frame hash', async () => {
  if (!runA || !runB) throw new Error('a render failed');
  const cmp = compareRuns(runA.manifest, runB.manifest);
  if (!cmp.ok) {
    throw new Error(`${cmp.fieldDiffs.length} field diffs ${JSON.stringify(cmp.fieldDiffs.slice(0, 5))}; ${cmp.frameMismatches.length}/${cmp.frameCount} frames differ`);
  }
  return {summary: `${cmp.matchingFrames}/${cmp.frameCount} frames identical, 0 field diffs`, cmp};
});

await step('font gate: external responses were zero and fonts verified in both runs', async () => {
  for (const run of [runA, runB]) {
    if (!run) throw new Error('a render failed');
    const m = run.manifest;
    if (m.network.externalResponseCount !== 0) throw new Error('external responses > 0');
    if (!m.fonts.page.ok) throw new Error('font gate did not pass');
    if (m.fonts.page.family !== 'ExrayInter') throw new Error(`font family ${m.fonts.page.family}`);
  }
  return {summary: `alias ExrayInter, weights ${runA.manifest.fonts.requiredWeights.join('/')}`};
});

if (skipNegative) {
  console.log('(negative tests skipped: --skip-negative; they run with the smoke scene)');
}
const negative = skipNegative ? async () => {} : mustFail;
const negativeStep = skipNegative ? async () => {} : step;

await negative('negative: a missing output frame fails frame verification', async () => {
  if (!runA) throw new Error('missing frame: render A unavailable');
  const dir = path.join(base, 'neg-missing-frame');
  cpSync(runA.framesDir, dir, {recursive: true});
  const names = runA.manifest.frames.sha256;
  const victim = Object.keys(names)[Math.floor(Object.keys(names).length / 2)];
  unlinkSync(path.join(dir, victim));
  const expected = {names: Object.keys(names), count: Object.keys(names).length};
  verifyFrames(dir, expected, runA.manifest.render.settings.size);
}, 'missing');

await negative('negative: an extra file in the frame folder fails verification', async () => {
  if (!runA) throw new Error('extra file: render A unavailable');
  const dir = path.join(base, 'neg-extra-frame');
  cpSync(runA.framesDir, dir, {recursive: true});
  writeFileSync(path.join(dir, '999999.png'), 'not a frame');
  const names = Object.keys(runA.manifest.frames.sha256);
  verifyFrames(dir, {names, count: names.length}, runA.manifest.render.settings.size);
}, 'unexpected');

await negative('negative: a truncated frame fails verification', async () => {
  if (!runA) throw new Error('truncated: render A unavailable');
  const dir = path.join(base, 'neg-truncated-frame');
  cpSync(runA.framesDir, dir, {recursive: true});
  const names = Object.keys(runA.manifest.frames.sha256);
  const buf = readFileSync(path.join(dir, names[0]));
  writeFileSync(path.join(dir, names[0]), buf.subarray(0, buf.length - 20));
  verifyFrames(dir, {names, count: names.length}, runA.manifest.render.settings.size);
}, 'IEND');

await negative('negative: a scene asking for a non-bundled font family is rejected', async () => {
  verifySceneFonts({sans: 'Inter', mono: 'ExrayInter'}, 'ExrayInter');
}, 'non-bundled');

// The two tests below mutate files other sessions depend on (the font asset and its
// registration module). A lock file makes any concurrent render refuse to start.
const lock = () => {
  mkdirSync(path.dirname(MUTATION_LOCK), {recursive: true});
  writeFileSync(MUTATION_LOCK, `${process.pid} ${new Date().toISOString()}\n`);
};
const unlock = () => {
  if (existsSync(MUTATION_LOCK)) rmSync(MUTATION_LOCK);
};

await negative('negative: missing font asset fails before any browser starts', async () => {
  const moved = FONT + '.moved-by-verify';
  lock();
  renameSync(FONT, moved);
  try {
    await renderScene({sceneName, runDir: path.join(base, 'neg-missing-asset'), port: basePort + 1, ignoreMutationLock: true});
  } finally {
    renameSync(moved, FONT);
    unlock();
  }
}, 'font gate: bundled font asset missing');

await negativeStep('restore check: font asset byte-identical after the negative test', async () => {
  if (sha256File(FONT) !== fontHashBefore) throw new Error('font asset changed');
  return {summary: fontHashBefore.slice(0, 16)};
});

await negative('negative: missing font registration (src/fonts.ts) fails in the page before export', async () => {
  lock();
  writeFileSync(FONT_CSS, '// fonts.ts emptied by verify.mjs for a negative test; restored afterwards\nexport {};\n');
  try {
    await renderScene({sceneName, runDir: path.join(base, 'neg-missing-registration'), port: basePort + 2, ignoreMutationLock: true});
  } finally {
    writeFileSync(FONT_CSS, cssBefore);
    unlock();
  }
}, 'no FontFace registered');

await negativeStep('restore check: fonts.ts byte-identical after the negative test', async () => {
  if (!readFileSync(FONT_CSS).equals(cssBefore)) throw new Error('fonts.ts changed');
  return {summary: `${cssBefore.length} bytes`};
});

await negativeStep('network blocker: deliberate external fetch is refused, local fetch succeeds (isolated page)', async () => {
  const server = await startServer({root: ROOT, project: './src/smoke.ts', outputDir: path.join(base, 'neg-network'), port: basePort + 3});
  let browser;
  try {
    browser = await puppeteer.launch({executablePath: resolveChromePath(), headless: true, args: CHROME_ARGS});
    const page = await browser.newPage();
    const tracker = await installNetworkPolicy(page, {allowedOrigins: [server.origin]});
    await page.goto(`${server.origin}/fonts/inter/fonts.lock.json`, {waitUntil: 'load'});
    const probe = await exerciseNetworkPolicy(page, {localUrl: `${server.origin}/fonts/inter/fonts.lock.json`, externalUrl: 'https://example.com/exray-network-policy-probe'});
    if (tracker.externalResponses.length !== 0) throw new Error('external response observed');
    if (!tracker.blocked.some(u => u.startsWith('https://example.com/'))) throw new Error('probe was not recorded as blocked');
    return {summary: `external ${JSON.stringify(probe.external)}, local status ${probe.local.status}`};
  } finally {
    await browser?.close().catch(() => {});
    await server.close();
  }
});

const summary = {
  schema: 'exray-verify-summary/1',
  scene: sceneName,
  base,
  results,
  ok: results.every(r => r.status === 'PASS'),
  runs: runA && runB ? {a: runA.manifestPath, b: runB.manifestPath} : undefined,
};
writeFileSync(path.join(base, 'summary.json'), JSON.stringify(summary, null, 2));
console.log(`\n${summary.ok ? 'ALL PASS' : 'FAILURES'}: ${results.filter(r => r.status === 'PASS').length}/${results.length} steps passed; summary ${path.join(base, 'summary.json')}`);
process.exit(summary.ok ? 0 : 1);
