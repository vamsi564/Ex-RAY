import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildSceneSpecs, planStory, type RenderPlan} from '../src/exray/compiler';
import type {EvidenceBundle, StorySpec} from '../src/exray/contracts';
import {editorialEvidence, editorialRender1, editorialRender2, editorialStory, sampleEvidence, sampleRenderA, sampleStory} from '../src/exray/fixtures';
import {stableStringify} from '../src/exray/utils';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const plan = (render: typeof editorialRender1, bundle = editorialEvidence, story = editorialStory) => planStory({bundle, story, render}).plans[0];

/**
 * The semantic projection of a plan: everything a viewer would call "the
 * story". Variants may differ ONLY in the paths listed in ALLOWED_VARIANT_DIFFERENCES.
 */
export const ALLOWED_VARIANT_DIFFERENCES = ['seed', 'variant', 'texture', 'decisions[element=texture]'];
function semanticProjection(p: RenderPlan) {
  const {seed, variant, texture, decisions, ...rest} = p;
  return {...rest, decisions: decisions.filter(d => d.element !== 'texture')};
}

test('builder: four beats with one scene key become one scene with four phases', () => {
  const scenes = buildSceneSpecs(editorialStory, editorialEvidence);
  assert.equal(scenes.length, 1);
  const [scene] = scenes;
  assert.equal(scene.duration, 12);
  assert.deepEqual(scene.phases.map(p => p.intent), ['establish', 'follow', 'reveal-change', 'return-to-context']);
  assert.deepEqual(scene.phases.map(p => p.duration), [2, 3, 4, 3]);
  assert.deepEqual(scene.phases[1].path, ['intake-calls-validation', 'validation-writes-ledger']);
  assert.equal(scene.phases[1].flowLabel, 'request');
  assert.equal(scene.transitions.exit.kind, 'none', 'a scene ending in context does not fade away');
  const kinds = scene.elements.map(e => e.type);
  assert.equal(kinds.filter(k => k === 'node').length, 3);
  assert.equal(kinds.filter(k => k === 'connector').length, 2);
  assert.equal(kinds.filter(k => k === 'change-indicator').length, 1);
  assert.equal(scene.elements.filter(e => e.type === 'label' && e.role === 'caption').length, 4);
  const text = stableStringify(scene);
  assert.ok(!/#[0-9A-Fa-f]{6}/.test(text), 'SceneSpec must not contain colours');
  assert.ok(!/"x"|"y"|"width"|"height"|"font/.test(text), 'SceneSpec must not contain geometry or fonts');
});

test('builder: Milestone 1 stories still produce one single-phase scene per beat', () => {
  const scenes = buildSceneSpecs(sampleStory, sampleEvidence);
  assert.equal(scenes.length, 1);
  assert.equal(scenes[0].phases.length, 1);
  assert.equal(scenes[0].phases[0].intent, 'reveal-change');
  assert.equal(scenes[0].transitions.exit.kind, 'fade');
});

test('plan: the four beats are scheduled back to back and each fits its duration', () => {
  const p = plan(editorialRender1);
  assert.deepEqual(p.timeline.phases.map(ph => [ph.start, ph.end]), [[0, 2], [2, 5], [5, 9], [9, 12]]);
  for (const ph of p.timeline.phases) {
    assert.ok(ph.contentEnd <= ph.end + 1e-9, `${ph.id} content ${ph.contentEnd} within ${ph.end}`);
  }
  assert.equal(p.timeline.exitKind, 'none');
  assert.ok(p.timeline.holdDuration >= 2, `final readable context ${p.timeline.holdDuration}s`);
  assert.equal(p.camera.focus, undefined, 'fixed camera');
  assert.deepEqual(p.warnings, []);
  assert.equal(p.travellers.length, 1);
  assert.equal(p.travellers[0].label?.text, 'request');
  assert.equal(p.textRows.length, 1);
  assert.deepEqual(p.textRows[0].segments.map(s => s.text), ['validationMode', 'basic', '→', 'schema']);
  assert.ok(p.opacitySteps.length > 0);
  assert.ok(p.nodes.every(n => n.titleSize >= 32), 'primary labels at least 32 px');
  assert.ok(p.labels.filter(l => l.pill).every(l => l.hideAt === undefined || l.hideAt > l.revealAt));
});

test('variants: the semantic projection is identical; only the allowed paths differ', () => {
  const a = plan(editorialRender1);
  const b = plan(editorialRender2);
  assert.equal(stableStringify(semanticProjection(a)), stableStringify(semanticProjection(b)));
  assert.notEqual(a.seed, b.seed);
  assert.notEqual(stableStringify(a.texture), stableStringify(b.texture));
  // explicit: everything else is byte-equal, including geometry, text, colours and timing
  for (const key of ['nodes', 'connectors', 'labels', 'indicators', 'textRows', 'travellers', 'opacitySteps', 'timeline', 'camera'] as const) {
    assert.equal(stableStringify(a[key]), stableStringify(b[key]), key);
  }
});

test('reuse: a data-only edit (label, before/after, summary) compiles with no renderer change', () => {
  const bundle: EvidenceBundle = clone(editorialEvidence);
  bundle.entities[1].name = 'Validation Engine';
  bundle.changes[0].before = 'lenient';
  bundle.changes[0].after = 'strict';
  bundle.changes[0].summary = 'validationMode changed from lenient to strict';
  const p = plan(editorialRender1, bundle);
  assert.equal(p.nodes[1].title, 'Validation Engine');
  assert.deepEqual(p.textRows[0].segments.map(s => s.text), ['validationMode', 'lenient', '→', 'strict']);
  // ids are stable, so geometry and timing are unchanged
  const base = plan(editorialRender1);
  assert.deepEqual(p.nodes.map(n => [n.id, n.x, n.y, n.revealAt]), base.nodes.map(n => [n.id, n.x, n.y, n.revealAt]));
  assert.equal(stableStringify(p.texture), stableStringify(base.texture));
});

test('guards: invalid references and unsupported shapes are rejected, not dropped', () => {
  const story: StorySpec = clone(editorialStory);
  story.beats[1].includes.relationships = ['intake-calls-validation', 'nope'];
  assert.throws(() => buildSceneSpecs(story, editorialEvidence), /unknown relationship "nope"/);

  const branching: EvidenceBundle = clone(editorialEvidence);
  branching.relationships.push({id: 'intake-writes-ledger', from: 'intake-service', to: 'ledger-store', kind: 'writes'});
  const story2: StorySpec = clone(editorialStory);
  story2.beats[1].includes.relationships.push('intake-writes-ledger');
  assert.throws(() => buildSceneSpecs(story2, branching), /branches/);

  const story3: StorySpec = clone(editorialStory);
  story3.beats[2].includes.changes = [];
  assert.throws(() => buildSceneSpecs(story3, editorialEvidence), /at least one change/);

  const story4: StorySpec = clone(editorialStory);
  story4.beats[0].targetDuration = 0.5;
  assert.throws(() => plan(editorialRender1, editorialEvidence, story4), /too short/);

  // a pack without a phases policy cannot host a multi-phase scene
  assert.throws(
    () => planStory({bundle: editorialEvidence, story: editorialStory, render: {...sampleRenderA, storyId: editorialStory.id, customerId: editorialEvidence.metadata.customerId, snapshotId: editorialEvidence.metadata.snapshotId}}),
    /seed/,
  );
});
