// Compare two variants of the same scene: the semantic projection of their
// plans must be identical (only seed, variant, texture and texture decisions
// may differ); their frame hashes are expected to differ because of the
// texture. Usage:
//   node scripts/harness/compareVariants.mjs --a editorial-1 --b editorial-2 \
//        --manifest-a <manifest.json> --manifest-b <manifest.json> --out <summary.json>
import {readFileSync, writeFileSync} from 'node:fs';
import {readPlanInfo} from './planInfo.mjs';
import {ROOT} from './render.mjs';
import {SCENES} from './scenes.mjs';

export const ALLOWED_VARIANT_DIFFERENCES = ['seed', 'variant', 'texture', 'decisions[element=texture]'];

function semanticProjection(plan) {
  const {seed, variant, texture, decisions, ...rest} = plan;
  return {...rest, decisions: decisions.filter(d => d.element !== 'texture')};
}

function stable(value) {
  const sort = v => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v);
  return JSON.stringify(sort(value));
}

export async function compareVariants({sceneA, sceneB, manifestA, manifestB}) {
  const a = await readPlanInfo(ROOT, SCENES[sceneA].fixture, {includePlan: true});
  const b = await readPlanInfo(ROOT, SCENES[sceneB].fixture, {includePlan: true});
  const projA = stable(semanticProjection(a.plan));
  const projB = stable(semanticProjection(b.plan));
  const semanticIdentical = projA === projB;
  const textureDiffers = stable(a.plan.texture) !== stable(b.plan.texture);
  let frames;
  if (manifestA && manifestB) {
    const ma = JSON.parse(readFileSync(manifestA, 'utf8'));
    const mb = JSON.parse(readFileSync(manifestB, 'utf8'));
    const names = Object.keys(ma.frames.sha256);
    const differing = names.filter(n => ma.frames.sha256[n] !== mb.frames.sha256[n]);
    frames = {count: names.length, differing: differing.length, identical: names.length - differing.length, firstDiffering: differing.slice(0, 3)};
  }
  return {
    scenes: {a: sceneA, b: sceneB},
    allowedDifferences: ALLOWED_VARIANT_DIFFERENCES,
    semanticIdentical,
    semanticProjectionBytes: projA.length,
    seeds: {a: a.seed, b: b.seed},
    planFingerprints: {a: a.planFingerprint, b: b.planFingerprint},
    fixtureFingerprints: {a: a.fixtureFingerprint, b: b.fixtureFingerprint},
    texture: {a: a.texture, b: b.texture, differs: textureDiffers},
    phases: a.phases,
    textureDecisions: {a: a.decisions.filter(d => d.element === 'texture'), b: b.decisions.filter(d => d.element === 'texture')},
    frames,
  };
}

const argv = process.argv.slice(2);
const arg = name => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
if (process.argv[1] && process.argv[1].endsWith('compareVariants.mjs')) {
  const result = await compareVariants({sceneA: arg('--a'), sceneB: arg('--b'), manifestA: arg('--manifest-a'), manifestB: arg('--manifest-b')});
  const out = arg('--out');
  if (out) writeFileSync(out, JSON.stringify(result, null, 2));
  console.log(`semantic projection identical: ${result.semanticIdentical}; texture differs: ${result.texture.differs}; fixture fingerprints equal: ${result.fixtureFingerprints.a === result.fixtureFingerprints.b}`);
  if (result.frames) console.log(`frames: ${result.frames.differing}/${result.frames.count} differ between variants`);
  if (!result.semanticIdentical || !result.texture.differs) process.exit(1);
}
