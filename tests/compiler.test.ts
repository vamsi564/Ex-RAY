import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildRenderPlan, buildSceneSpecs, planStory, type RenderPlan} from '../src/exray/compiler';
import {createRenderSpec, type EvidenceBundle, type StorySpec} from '../src/exray/contracts';
import {sampleEvidence, sampleRenderA, sampleRenderB, sampleStory} from '../src/exray/fixtures';
import {getStylePack, stoneLightV1} from '../src/exray/style';
import {fingerprint, stableStringify} from '../src/exray/utils';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** Everything in a plan that the seed is NOT allowed to touch. */
function topology(plan: RenderPlan) {
  return {
    sceneId: plan.sceneId,
    sceneType: plan.sceneType,
    stylePack: plan.stylePack,
    duration: plan.duration,
    background: plan.background,
    nodes: plan.nodes.map(n => ({id: n.id, title: n.title, subtitle: n.subtitle, w: n.width, h: n.height, fill: n.fill, stroke: n.stroke, accent: n.accent, revealDuration: n.revealDuration})),
    connectors: plan.connectors.map(c => ({id: c.id, dashed: c.dashed, arrow: c.arrow, stroke: c.stroke, drawDuration: c.drawDuration})),
    labels: plan.labels.map(l => ({id: l.id, text: l.text, space: l.space, role: l.pill ? 'pill' : 'text'})),
    indicators: plan.indicators.map(i => ({id: i.id, targetId: i.targetId, state: i.state, color: i.color, badge: i.badge.text})),
    timeline: {enterDuration: plan.timeline.enterDuration, exitDuration: plan.timeline.exitDuration, exitAt: plan.timeline.exitAt},
    warnings: plan.warnings,
  };
}

test('scene builder: the fixture story yields one architecture-change scene with the expected elements', () => {
  const scenes = buildSceneSpecs(sampleStory, sampleEvidence);
  assert.equal(scenes.length, 1);
  const [scene] = scenes;
  assert.equal(scene.type, 'architecture-change');
  assert.equal(scene.duration, 12);
  const kinds = scene.elements.map(e => e.type);
  assert.equal(kinds.filter(k => k === 'node').length, 3);
  assert.equal(kinds.filter(k => k === 'connector').length, 2);
  assert.equal(kinds.filter(k => k === 'change-indicator').length, 1);
  assert.ok(scene.elements.some(e => e.type === 'label' && e.role === 'marker' && e.text === 'ILLUSTRATIVE'), 'fiction is marked ILLUSTRATIVE');
  assert.ok(scene.elements.some(e => e.type === 'label' && e.role === 'caption'));
  assert.deepEqual(scene.camera, {framing: 'focus', focusElementId: 'order-runtime', zoom: 1.06});
  // no pixels, colours or fonts leak into the SceneSpec
  const text = stableStringify(scene);
  assert.ok(!/#[0-9A-Fa-f]{6}/.test(text), 'SceneSpec must not contain colours');
  assert.ok(!/"x"|"y"|"width"|"height"|"font/.test(text), 'SceneSpec must not contain geometry or fonts');
});

test('determinism: identical inputs produce byte-identical render plans', () => {
  const a = planStory({bundle: sampleEvidence, story: sampleStory, render: sampleRenderA});
  const b = planStory({bundle: clone(sampleEvidence), story: clone(sampleStory), render: clone(sampleRenderA)});
  assert.equal(stableStringify(a.plans), stableStringify(b.plans));
  assert.equal(fingerprint(a.plans), fingerprint(b.plans));
  // and again through the lower-level API, with a fresh style lookup
  const scene = buildSceneSpecs(sampleStory, sampleEvidence)[0];
  const direct = buildRenderPlan(scene, sampleRenderA, getStylePack('stone-light', '1'));
  assert.equal(stableStringify(direct), stableStringify(a.plans[0]));
});

test('variant: changing only `variant` changes seeded decisions, inside the envelope, and nothing else', () => {
  const a = planStory({bundle: sampleEvidence, story: sampleStory, render: sampleRenderA}).plans[0];
  const b = planStory({bundle: sampleEvidence, story: sampleStory, render: sampleRenderB}).plans[0];
  assert.notEqual(a.seed, b.seed);
  assert.notEqual(stableStringify(a), stableStringify(b), 'plans must differ');
  assert.equal(stableStringify(topology(a)), stableStringify(topology(b)), 'topology must not differ');
  assert.notEqual(stableStringify(a.decisions), stableStringify(b.decisions), 'seeded decisions must differ');

  const v = stoneLightV1.variation;
  for (let i = 0; i < a.nodes.length; i++) {
    const na = a.nodes[i];
    const nb = b.nodes[i];
    assert.equal(na.id, nb.id);
    assert.ok(Math.abs(na.x - nb.x) <= 2 * v.nodeJitter + 1e-6, `node ${na.id} x drift ${na.x - nb.x}`);
    assert.ok(Math.abs(na.y - nb.y) <= 2 * v.nodeJitter + 1e-6, `node ${na.id} y drift`);
    assert.ok(Math.abs(na.revealAt - nb.revealAt) <= 2 * v.staggerJitter + 1e-6, `node ${na.id} timing drift`);
  }
  // reveal order is the narrative order in both variants
  for (const plan of [a, b]) {
    for (let i = 1; i < plan.nodes.length; i++) {
      assert.ok(plan.nodes[i].revealAt > plan.nodes[i - 1].revealAt, 'reveal order stable');
      assert.ok(plan.nodes[i].x > plan.nodes[i - 1].x, 'flow order stable');
    }
  }
  for (const plan of [a, b]) {
    for (const ind of plan.indicators) {
      assert.ok(ind.pulses >= v.pulseCount[0] && ind.pulses <= v.pulseCount[1]);
      assert.ok(ind.pulseScale >= v.pulseScale[0] && ind.pulseScale <= v.pulseScale[1]);
    }
  }
});

test('variant: the same variant string is stable across separate pipeline runs', () => {
  const renders = [sampleRenderA, sampleRenderB, createRenderSpec({...sampleRenderA, variant: 'A'})];
  const fps = renders.map(r => fingerprint(planStory({bundle: sampleEvidence, story: sampleStory, render: r}).plans));
  assert.equal(fps[0], fps[2]);
  assert.notEqual(fps[0], fps[1]);
});

test('fixture change: adding an entity to the evidence and the beat adds a node without touching the compiler', () => {
  const bundle: EvidenceBundle = clone(sampleEvidence);
  bundle.entities.push({id: 'audit-log', name: 'Audit Log', kind: 'datastore', description: 'Keeps a record of every order'});
  bundle.relationships.push({id: 'runtime-writes-audit', from: 'order-runtime', to: 'audit-log', kind: 'writes'});
  bundle.changes.push({id: 'change-audit-added', target: 'audit-log', state: 'added', summary: 'New audit trail'});
  const story: StorySpec = clone(sampleStory);
  story.beats[0].includes.entities.push('audit-log');
  story.beats[0].includes.relationships.push('runtime-writes-audit');
  story.beats[0].includes.changes.push('change-audit-added');
  story.beats[0].targetDuration = 14;

  const {plans} = planStory({bundle, story, render: sampleRenderA});
  const plan = plans[0];
  assert.equal(plan.nodes.length, 4);
  assert.equal(plan.connectors.length, 3);
  assert.equal(plan.indicators.length, 2);
  assert.deepEqual(plan.indicators.map(i => i.state), ['modified', 'added']);
  assert.equal(plan.nodes[3].title, 'Audit Log');
  // the three original nodes keep their own seeded decisions (fork by element id)
  const base = planStory({bundle: sampleEvidence, story: sampleStory, render: sampleRenderA}).plans[0];
  for (const original of base.decisions) {
    const same = plan.decisions.find(d => d.element === original.element && d.decision === original.decision);
    assert.ok(same, `decision ${original.decision} for ${original.element} still present`);
    assert.deepEqual(same!.value, original.value, `decision for ${original.element} unchanged by adding a node`);
  }
});

test('guards: a hand-edited seed is rejected', () => {
  const tampered = {...sampleRenderA, seed: (sampleRenderA.seed ^ 1) >>> 0};
  assert.throws(() => planStory({bundle: sampleEvidence, story: sampleStory, render: tampered}), /seed/);
});

test('guards: mismatched identities and unsupported intents are explicit errors', () => {
  assert.throws(() => planStory({bundle: sampleEvidence, story: sampleStory, render: {...sampleRenderA, storyId: 'other'}}), /story/);
  assert.throws(() => planStory({bundle: sampleEvidence, story: sampleStory, render: createRenderSpec({...sampleRenderA, stylePack: 'nope'})}), /style pack/);
  const story: StorySpec = clone(sampleStory);
  story.beats[0].intent = 'synthesize';
  assert.throws(() => buildSceneSpecs(story, sampleEvidence), /not supported/);
  const short: StorySpec = clone(sampleStory);
  short.beats[0].targetDuration = 3;
  assert.throws(() => planStory({bundle: sampleEvidence, story: short, render: sampleRenderA}), /too short/);
});

test('report: render plan summary (for the milestone evidence)', () => {
  for (const render of [sampleRenderA, sampleRenderB]) {
    const plan = planStory({bundle: sampleEvidence, story: sampleStory, render}).plans[0];
    console.log(`variant ${render.variant}: seed=${plan.seed} fingerprint=${fingerprint(plan)} contentEnd=${plan.timeline.contentEnd}s hold=${plan.timeline.holdDuration}s warnings=${JSON.stringify(plan.warnings)}`);
    for (const d of plan.decisions) {
      console.log(`  ${d.element.padEnd(22)} ${d.decision.padEnd(16)} ${JSON.stringify(d.value)}`);
    }
  }
});
