import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildTexture, planStory, validateTexturePolicy} from '../src/exray/compiler';
import {createRenderSpec} from '../src/exray/contracts';
import {editorialEvidence, editorialRender1, editorialRender2, editorialStory} from '../src/exray/fixtures';
import {editorialLightV1, type TexturePolicy} from '../src/exray/style';
import {createRng} from '../src/exray/utils/seed';
import {fingerprint, stableStringify} from '../src/exray/utils';

const policy = editorialLightV1.texture!;
const frame = {width: 1920, height: 1080};
const plan = (render: typeof editorialRender1) => planStory({bundle: editorialEvidence, story: editorialStory, render}).plans[0];

test('texture: identical inputs produce identical point lists', () => {
  const a = buildTexture(policy, frame, '1', createRng(12345).fork('texture'));
  const b = buildTexture(policy, frame, '1', createRng(12345).fork('texture'));
  assert.equal(stableStringify(a), stableStringify(b));
  assert.ok(a.texture.points.length > 100);
});

test('texture: every point and parameter stays inside the pack limits and the frame', () => {
  for (const render of [editorialRender1, editorialRender2]) {
    const t = plan(render).texture!;
    assert.equal(t.algorithm, 'stipple-field/1');
    assert.ok(t.resolved.count <= policy.limits.maxPoints);
    assert.ok(t.resolved.alpha[1] <= policy.limits.maxAlpha);
    assert.ok(t.resolved.radius[1] <= policy.limits.maxRadius);
    for (const p of t.points) {
      assert.ok(Math.abs(p.x) <= frame.width / 2 - policy.margin, `x ${p.x}`);
      assert.ok(Math.abs(p.y) <= frame.height / 2 - policy.margin, `y ${p.y}`);
      assert.ok(p.r >= t.resolved.radius[0] && p.r <= t.resolved.radius[1], `r ${p.r}`);
      assert.ok(p.a >= t.resolved.alpha[0] && p.a <= t.resolved.alpha[1], `a ${p.a}`);
    }
  }
});

test('texture: the variant map resolves envelopes explicitly and records the decision', () => {
  const a = plan(editorialRender1);
  const b = plan(editorialRender2);
  assert.equal(a.texture!.envelope, 'open');
  assert.equal(b.texture!.envelope, 'peripheral');
  assert.equal(a.texture!.envelopeSource, 'variant-map');
  const decisionA = a.decisions.find(d => d.element === 'texture' && d.decision === 'envelope');
  assert.deepEqual(decisionA?.value, {name: 'open', source: 'variant-map'});
  assert.ok(a.decisions.filter(d => d.element === 'texture').length >= 5, 'texture decisions recorded');
  // an unmapped variant falls back to a seeded, recorded pick
  const c = plan(createRenderSpec({...editorialRender1, variant: 'Z'}));
  assert.equal(c.texture!.envelopeSource, 'seeded');
  assert.ok(['open', 'peripheral'].includes(c.texture!.envelope));
});

test('texture: the peripheral envelope leaves the central reading area clear', () => {
  const t = plan(editorialRender2).texture!;
  const clear = t.resolved.clear!;
  const inside = t.points.filter(p => (p.x / clear.rx) ** 2 + (p.y / clear.ry) ** 2 < 1);
  assert.equal(inside.length, 0);
  // and the open envelope does populate the centre
  const open = plan(editorialRender1).texture!;
  const openInside = open.points.filter(p => (p.x / clear.rx) ** 2 + (p.y / clear.ry) ** 2 < 1);
  assert.ok(openInside.length > 50, `open centre has ${openInside.length} points`);
});

test('texture: variants 1 and 2 differ in texture only; the semantic stream is untouched', () => {
  const a = plan(editorialRender1);
  const b = plan(editorialRender2);
  assert.notEqual(fingerprint(a.texture), fingerprint(b.texture));
  const semanticDecisions = (p: typeof a) => p.decisions.filter(d => d.element !== 'texture');
  assert.equal(stableStringify(semanticDecisions(a)), stableStringify(semanticDecisions(b)));
  // the editorial pack neutralises semantic jitter, so semantic decisions are all zero/fixed
  for (const d of semanticDecisions(a)) {
    const v = d.value as any;
    if (d.decision === 'position-jitter') assert.deepEqual(v, {x: 0, y: 0});
    if (d.decision === 'reveal-offset') assert.equal(v, 0);
    if (d.decision === 'pulse-count') assert.equal(v, 0);
  }
});

test('texture: namespace stability — texture points do not depend on how many semantic elements exist', () => {
  const seed = editorialRender1.seed;
  const sceneId = plan(editorialRender1).sceneId;
  const rngA = createRng(seed).fork(sceneId);
  rngA.fork('node:extra').float(); // a semantic fork, drawn before the texture
  const direct = buildTexture(policy, frame, '1', rngA.fork('texture'));
  assert.equal(stableStringify(direct.texture), stableStringify(plan(editorialRender1).texture));
});

test('texture: a policy that breaks its own limits is rejected', () => {
  const broken: TexturePolicy = {...policy, envelopes: {...policy.envelopes, loud: {count: [10, 9000], radius: [1, 1.5], alpha: [0.05, 0.1], distribution: 'uniform'}}};
  assert.throws(() => validateTexturePolicy(broken), /maxPoints/);
  const unmapped: TexturePolicy = {...policy, variantEnvelopes: {'1': 'nope'}};
  assert.throws(() => validateTexturePolicy(unmapped), /unknown envelope/);
});
