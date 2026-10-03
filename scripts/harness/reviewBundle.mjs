// Assemble review artefacts for a pair of variants from finished run folders:
// keyframes, labelled sheets, an A/B comparison and pixel diff, manifests,
// determinism and semantic-invariance summaries, a README and a review ZIP.
// Usage:
//   node scripts/harness/reviewBundle.mjs --out docs/evidence/m2-a \
//     --a1 <runDir> --a2 <runDir> --b1 <runDir> --b2 <runDir> [--smoke <verify base dir>] \
//     [--keyframes 54,105,225,330] [--beats establish,follow,reveal-change,return-to-context]
import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {compareRuns} from './compare.mjs';
import {compareVariants} from './compareVariants.mjs';
import {ROOT} from './render.mjs';
import {diffFrames, renderSheet} from './reviewSheet.mjs';

const argv = process.argv.slice(2);
const arg = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
const out = path.resolve(arg('--out', 'docs/evidence/review'));
const keyframes = arg('--keyframes', '54,105,225,330').split(',').map(Number);
const beats = arg('--beats', 'establish,follow,reveal-change,return-to-context').split(',');
const runs = Object.fromEntries(['a1', 'a2', 'b1', 'b2'].map(k => [k, path.resolve(arg(`--${k}`))]));
const smokeBase = arg('--smoke');

const manifest = dir => JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const frameFile = (dir, m, f) => path.join(m.volatile.framesDir.startsWith(dir) ? m.volatile.framesDir : path.join(dir, 'frames', m.scene.projectName), `${String(f).padStart(6, '0')}.png`);
const pad = f => String(f).padStart(4, '0');
const seconds = (f, fps) => (f / fps).toFixed(2);

const M = Object.fromEntries(Object.entries(runs).map(([k, dir]) => [k, manifest(dir)]));
const sceneA = M.a1.scene.name;
const sceneB = M.b1.scene.name;
const fps = M.a1.render.settings.fps;

for (const d of ['keyframes', 'manifests', 'summary']) mkdirSync(path.join(out, d), {recursive: true});

// ---- keyframes per variant (from run 1 of each pair) ----
const keyCells = {};
for (const [tag, key, m] of [['variant-1', 'a1', M.a1], ['variant-2', 'b1', M.b1]]) {
  keyCells[tag] = keyframes.map((f, i) => {
    const file = path.join(out, 'keyframes', `${m.scene.name}-f${pad(f)}-${beats[i]}.png`);
    copyFileSync(frameFile(runs[key], m, f), file);
    return {label: `${m.scene.name} (${tag}, texture "${m.plan.decisions.find(d => d.element === 'texture' && d.decision === 'envelope')?.value.name}") - ${beats[i]} - frame ${f} (${seconds(f, fps)} s)`, file};
  });
  await renderSheet({title: `${m.scene.name}: the four beats`, columns: 2, cells: keyCells[tag], outFile: path.join(out, 'keyframes', `${m.scene.name}-beats-sheet.png`)});
}

// ---- A/B comparison (two beats, both variants) + pixel diff of the reveal frame ----
const compareFrames = keyframes.slice(1, 3);
const compareCells = compareFrames.flatMap((f, i) => [
  {label: `${sceneA} (variant 1, open texture) - ${beats[i + 1]} - frame ${f} (${seconds(f, fps)} s)`, file: frameFile(runs.a1, M.a1, f)},
  {label: `${sceneB} (variant 2, peripheral texture) - ${beats[i + 1]} - frame ${f} (${seconds(f, fps)} s)`, file: frameFile(runs.b1, M.b1, f)},
]);
await renderSheet({title: 'Variant 1 vs variant 2: same story, geometry and timing; only the texture differs', columns: 2, cells: compareCells, outFile: path.join(out, 'comparison-variant-1-vs-2.png')});
const diffFrame = keyframes[2];
const diff = await diffFrames({fileA: frameFile(runs.a1, M.a1, diffFrame), fileB: frameFile(runs.b1, M.b1, diffFrame), outFile: path.join(out, `comparison-diff-f${pad(diffFrame)}.png`)});

// ---- motion sampling sheet for variant 1 (every 15th frame) ----
const last = M.a1.render.frameIds.to;
const motionCells = [];
for (let f = 0; f <= last; f += 15) motionCells.push({label: `frame ${f} (${seconds(f, fps)} s)`, file: frameFile(runs.a1, M.a1, f)});
await renderSheet({title: `${sceneA}: every 15th frame`, columns: 5, cellWidth: 360, cells: motionCells, outFile: path.join(out, 'keyframes', `${sceneA}-motion-sampling.png`)});

// ---- manifests ----
for (const [k, dir] of Object.entries(runs)) copyFileSync(path.join(dir, 'manifest.json'), path.join(out, 'manifests', `${M[k].scene.name}-run${k.endsWith('1') ? 1 : 2}.json`));

// ---- determinism per pair, semantic invariance across variants ----
const pairs = [['a1', 'a2'], ['b1', 'b2']].map(([x, y]) => {
  const cmp = compareRuns(M[x], M[y]);
  return {scene: M[x].scene.name, expectedFrames: M[x].render.frameIds.count, actual: {run1: M[x].frames.count, run2: M[y].frames.count}, matchingHashes: cmp.matchingFrames, frameMismatches: cmp.frameMismatches.length, stableFieldDiffs: cmp.fieldDiffs, ok: cmp.ok};
});
const variants = await compareVariants({sceneA, sceneB, manifestA: path.join(runs.a1, 'manifest.json'), manifestB: path.join(runs.b1, 'manifest.json')});
let smoke;
if (smokeBase) {
  const s = JSON.parse(readFileSync(path.join(smokeBase, 'summary.json'), 'utf8'));
  const sa = manifest(path.join(smokeBase, 'run-a'));
  const prev = JSON.parse(readFileSync(path.join(ROOT, 'docs/evidence/m1-2/manifest-run-a.json'), 'utf8'));
  const names = Object.keys(prev.frames.sha256);
  const same = names.filter(n => prev.frames.sha256[n] === sa.frames.sha256[n]).length;
  smoke = {
    summary: s.results.map(r => ({name: r.name, status: r.status})),
    ok: s.ok,
    againstM12Evidence: {frames: names.length, identical: same, browserThen: prev.browser.version, browserNow: sa.browser.version, toolsEqual: JSON.stringify(prev.tools) === JSON.stringify(sa.tools), platformEqual: JSON.stringify(prev.platform) === JSON.stringify(sa.platform)},
  };
}
const determinism = {pairs, variants: {semanticIdentical: variants.semanticIdentical, allowedDifferences: variants.allowedDifferences, textureDiffers: variants.texture.differs, framesDifferingBetweenVariants: variants.frames, revealFramePixelDiff: {frame: diffFrame, ...diff, outFile: path.basename(diff.outFile)}}, smoke};
writeFileSync(path.join(out, 'summary', 'determinism.json'), JSON.stringify(determinism, null, 2));
writeFileSync(path.join(out, 'summary', 'semantic-invariance.json'), JSON.stringify({...variants, phases: undefined}, null, 2));
writeFileSync(path.join(out, 'summary', 'plan-texture-excerpt.json'), JSON.stringify({scenes: {a: sceneA, b: sceneB}, phases: variants.phases, texture: variants.texture, textureDecisions: variants.textureDecisions, pointSample: {a: M.a1.plan.decisions.filter(d => d.element === 'texture')}}, null, 2));

// ---- README ----
const env = M.a1;
const readme = `# Milestone 2-A evidence (${new Date().toISOString().slice(0, 10)})

Editorial visual treatment (\`editorial-light@1\`) with the deterministic stipple texture, rendered by
the repository-local harness. Scenes: \`${sceneA}\` (variant 1, open texture) and \`${sceneB}\`
(variant 2, peripheral texture). Fictional fixture, marked ILLUSTRATIVE.

## Scene IDs, frames and commands

| Item | Value |
|---|---|
| Scene ids (plan) | ${M.a1.plan.sceneId} (both variants; same story) |
| Registered scenes | ${sceneA}, ${sceneB} (\`scripts/harness/scenes.mjs\`) |
| Frame ids | ${env.render.frameIds.from}..${env.render.frameIds.to} (${env.render.frameIds.count} frames) from range [${env.render.settings.range.join(', ')}] s at ${fps} fps |
| Frame convention | ${env.render.convention} |
| Render | \`npm run render -- ${sceneA}\` / \`npm run render -- ${sceneB}\` |
| Pair verification | \`node scripts/harness/verify.mjs --scene ${sceneA} --skip-negative --port 9320\` (and ${sceneB}) |
| Baseline verification | \`npm run verify:render\` (smoke-a, with negative tests) |
| This bundle | \`node scripts/harness/reviewBundle.mjs --out docs/evidence/m2-a --a1 ... --a2 ... --b1 ... --b2 ... --smoke ...\` |
| Local preview of the motion | \`npm start\`, then open http://localhost:9000/${sceneA} or /${sceneB} and press Space (Motion Canvas editor, requires the dev server; preview sessions are not network-blocked) |

## Environment recorded in all four manifests

| Field | Value |
|---|---|
| Browser | ${env.browser.version}, headless, device scale ${env.browser.viewport.deviceScaleFactor}, flags ${env.browser.args.join(' ')} |
| puppeteer-core / esbuild / Motion Canvas / Vite / Node / npm | ${env.tools.puppeteerCore} / ${env.tools.esbuild} / ${env.tools.motionCanvasCore} / ${env.tools.vite} / ${env.tools.node} / ${env.tools.npm} |
| OS | ${env.platform.platform} ${env.platform.release} ${env.platform.arch} |
| Code revision at render time | ${env.code.head} (dirty: ${env.code.dirty}; ${env.code.changedPaths} changed paths). The renders were made before the M2-A commit; the source digest below identifies the exact working tree. |
| Source digest at render time | ${env.code.source.sha256} over ${env.code.source.fileCount} files (excludes ${env.code.source.excludes.join(', ')}) |
| Lockfile sha256 | ${env.code.lockfileSha256} |
| Font | ${env.fonts.assets.family} ${env.fonts.assets.version} as \`${env.fonts.assets.alias}\`, woff2 sha256 ${env.fonts.assets.files['InterVariable.woff2'].sha256} |
| Seeds | variant 1: ${M.a1.plan.seed}; variant 2: ${M.b1.plan.seed} |
| Plan fingerprints | variant 1: ${M.a1.plan.planFingerprint}; variant 2: ${M.b1.plan.planFingerprint} |

## Determinism (two fresh server/browser sessions per variant)

| Scene | Expected frames | Actual run 1 | Actual run 2 | Matching SHA-256 | Stable-field diffs |
|---|---|---|---|---|---|
${pairs.map(p => `| ${p.scene} | ${p.expectedFrames} | ${p.actual.run1} | ${p.actual.run2} | ${p.matchingHashes}/${p.expectedFrames} | ${p.stableFieldDiffs.length} |`).join('\n')}

## Semantic invariance across variants

Semantic projection (everything except \`seed\`, \`variant\`, \`texture\` and texture decisions) identical: **${variants.semanticIdentical}**.
Texture plans differ: **${variants.texture.differs}** (variant 1: ${variants.texture.a.envelope}, ${variants.texture.a.pointCount} points; variant 2: ${variants.texture.b.envelope}, ${variants.texture.b.pointCount} points, clear centre ${variants.texture.b.resolved.clear ? variants.texture.b.resolved.clear.rx + 'x' + variants.texture.b.resolved.clear.ry : 'n/a'}).
Frames differing between variants: ${variants.frames.differing}/${variants.frames.count} (the texture is present from frame 0).
Reveal frame ${diffFrame} pixel diff: ${diff.differingPixels} pixels, max channel delta ${diff.maxChannelDelta}, bounding box ${JSON.stringify(diff.box)} (background only; see \`${path.basename(diff.outFile)}\`).
The semantic projection test lives in \`tests/editorial.test.ts\` and lists the allowed differences explicitly.

## Baseline (smoke-a) verification under the same environment

${smoke ? `${smoke.ok ? 'ALL PASS' : 'FAILURES'} (${smoke.summary.filter(r => r.status === 'PASS').length}/${smoke.summary.length} steps). Against the M1.2 evidence manifest: ${smoke.againstM12Evidence.identical}/${smoke.againstM12Evidence.frames} frames byte-identical; browser then ${smoke.againstM12Evidence.browserThen}, now ${smoke.againstM12Evidence.browserNow}; tools equal: ${smoke.againstM12Evidence.toolsEqual}; platform equal: ${smoke.againstM12Evidence.platformEqual}.` : 'not included in this bundle'}

## Files

- \`keyframes/\`: four beat keyframes per variant, a 2x2 sheet per variant, and \`${sceneA}-motion-sampling.png\` (every 15th frame of variant 1).
- \`comparison-variant-1-vs-2.png\`: follow and reveal frames side by side; labels sit outside the rendered content.
- \`${path.basename(diff.outFile)}\`: red marks every differing pixel between the two variants at frame ${diffFrame}.
- \`manifests/\`: the four render manifests.
- \`summary/determinism.json\`, \`summary/semantic-invariance.json\`, \`summary/plan-texture-excerpt.json\`.

Motion inspection note: the author inspected sampled frames (the keyframes, transition frames and the every-15th-frame sheet), not real-time playback.
`;
writeFileSync(path.join(out, 'README.md'), readme);

// ---- review zip (selected files only) ----
const zip = path.join(out, path.basename(out) + '-review.zip');
if (existsSync(zip)) rmSync(zip);
execFileSync('zip', ['-r', '-X', '-q', zip, 'README.md', 'keyframes', 'manifests', 'summary', 'comparison-variant-1-vs-2.png', path.basename(diff.outFile)], {cwd: out});
console.log(JSON.stringify({out, zip, pairs: pairs.map(p => `${p.scene}: ${p.matchingHashes}/${p.expectedFrames} (${p.ok ? 'ok' : 'MISMATCH'})`), semanticIdentical: variants.semanticIdentical, diff: {frame: diffFrame, pixels: diff.differingPixels, box: diff.box}, smoke: smoke ? smoke.againstM12Evidence : null}, null, 1));
