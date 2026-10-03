import assert from 'node:assert/strict';
import {test} from 'node:test';
import {SEED_SCHEME, canonicalSeedString, createRng, createSeededRng, deriveSeed, type SeedIdentity} from '../src/exray/utils/seed';
import {fnv1a32} from '../src/exray/utils/hash';

const identity: SeedIdentity = {
  customerId: 'acme-fictional',
  storyId: 'story-order-path-change',
  snapshotId: 'snap-2026-10-03',
  styleVersion: '1',
  variant: 'A',
};

test('deriveSeed: identical identity -> identical seed', () => {
  assert.equal(deriveSeed(identity), deriveSeed({...identity}));
  assert.equal(deriveSeed(identity), deriveSeed(JSON.parse(JSON.stringify(identity))));
});

test('deriveSeed: every identity field participates', () => {
  const base = deriveSeed(identity);
  for (const field of Object.keys(identity) as Array<keyof SeedIdentity>) {
    const changed = deriveSeed({...identity, [field]: identity[field] + 'x'});
    assert.notEqual(changed, base, `${field} must change the seed`);
  }
});

test('deriveSeed: a reference FNV-1a over the canonical string agrees', () => {
  const text = canonicalSeedString(identity);
  assert.equal(text, `${SEED_SCHEME}|acme-fictional|story-order-path-change|snap-2026-10-03|1|A`);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  assert.equal(deriveSeed(identity), h >>> 0);
  assert.equal(fnv1a32(text), h >>> 0);
});

test('deriveSeed: separator characters cannot collide', () => {
  const a = deriveSeed({...identity, customerId: 'a|b', storyId: 'c'});
  const b = deriveSeed({...identity, customerId: 'a', storyId: 'b|c'});
  assert.notEqual(a, b);
});

test('deriveSeed: rejects empty fields', () => {
  assert.throws(() => deriveSeed({...identity, variant: ''}), /variant/);
});

test('createRng: same seed -> same sequence; different seed -> different sequence', () => {
  const a = createRng(123456);
  const b = createRng(123456);
  const c = createRng(123457);
  const seqA = Array.from({length: 32}, () => a.float());
  const seqB = Array.from({length: 32}, () => b.float());
  const seqC = Array.from({length: 32}, () => c.float());
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
});

test('createRng: helpers stay within their contracts', () => {
  const rng = createRng(deriveSeed(identity));
  for (let i = 0; i < 2000; i++) {
    const f = rng.float();
    assert.ok(f >= 0 && f < 1, `float ${f}`);
    const r = rng.range(-3, 7);
    assert.ok(r >= -3 && r < 7, `range ${r}`);
    const n = rng.int(2, 3);
    assert.ok(n === 2 || n === 3, `int ${n}`);
    const j = rng.jitter(6);
    assert.ok(Math.abs(j.x) <= 6 && Math.abs(j.y) <= 6, `jitter ${j.x},${j.y}`);
    const s = rng.sign();
    assert.ok(s === 1 || s === -1);
    assert.ok(['a', 'b', 'c'].includes(rng.pick(['a', 'b', 'c'])));
  }
  assert.throws(() => rng.pick([]));
  assert.throws(() => rng.int(3, 2));
  assert.throws(() => createRng(-1));
  assert.throws(() => createRng(1.5));
});

test('createRng: int() reaches both ends of an inclusive range', () => {
  const rng = createRng(42);
  const seen = new Set<number>();
  for (let i = 0; i < 500; i++) {
    seen.add(rng.int(2, 3));
  }
  assert.deepEqual([...seen].sort(), [2, 3]);
});

test('createRng: floats are roughly uniform', () => {
  const rng = createRng(7);
  let sum = 0;
  const buckets = new Array(10).fill(0);
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const f = rng.float();
    sum += f;
    buckets[Math.floor(f * 10)]++;
  }
  assert.ok(Math.abs(sum / N - 0.5) < 0.02, `mean ${sum / N}`);
  for (const b of buckets) {
    assert.ok(Math.abs(b / N - 0.1) < 0.02, `bucket ${b / N}`);
  }
});

test('fork: sub-streams depend only on the parent seed and the label', () => {
  const root1 = createRng(99);
  const root2 = createRng(99);
  root2.float();
  root2.float();
  root2.jitter(10); // draws from root2 must not disturb its forks
  const a1 = root1.fork('node:runtime');
  const a2 = root2.fork('node:runtime');
  assert.deepEqual([a1.float(), a1.float(), a1.int(0, 100)], [a2.float(), a2.float(), a2.int(0, 100)]);
  assert.notEqual(root1.fork('node:runtime').float(), root1.fork('node:gateway').float());
  assert.equal(a1.label, 'root/node:runtime');
});

test('fork: order-independent across siblings', () => {
  const r = createRng(2024);
  const first = [r.fork('x').float(), r.fork('y').float()];
  const r2 = createRng(2024);
  const second = [r2.fork('y').float(), r2.fork('x').float()].reverse();
  assert.deepEqual(first, second);
});

test('createSeededRng: convenience matches deriveSeed + createRng', () => {
  const a = createSeededRng(identity);
  const b = createRng(deriveSeed(identity));
  assert.equal(a.seed, b.seed);
  assert.equal(a.float(), b.float());
});

test('report: sample seeds (for the milestone evidence)', () => {
  const a = deriveSeed(identity);
  const b = deriveSeed({...identity, variant: 'B'});
  console.log(`seed A = ${a} (0x${a.toString(16)})  seed B = ${b} (0x${b.toString(16)})`);
  assert.notEqual(a, b);
});
