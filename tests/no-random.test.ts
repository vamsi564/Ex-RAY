import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';

const root = process.env.EXRAY_ROOT ?? process.cwd();
const srcRoot = path.join(root, 'src');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) {
      walk(p, out);
    } else if (/\.(ts|tsx)$/.test(name)) {
      out.push(p);
    }
  }
  return out;
}

test('no Math.random, Date.now or useRandom in the Ex-RAY rendering path (src/)', () => {
  const files = walk(srcRoot);
  assert.ok(files.length > 10, `expected source files under ${srcRoot}`);
  const offenders: string[] = [];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const pattern of [/Math\.random/, /Date\.now/, /new Date\(\)/, /useRandom/, /crypto\.getRandomValues/]) {
      if (pattern.test(text)) {
        offenders.push(`${path.relative(root, file)}: ${pattern}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('bridge scenes contain no architecture data', () => {
  const scenes = walk(path.join(srcRoot, 'scenes'));
  assert.ok(scenes.length >= 1);
  for (const file of scenes) {
    const text = readFileSync(file, 'utf8');
    for (const word of ['API Gateway', 'Order Runtime', 'Orders Database', 'position=', 'points=']) {
      assert.ok(!text.includes(word), `${path.relative(root, file)} must not contain "${word}"`);
    }
  }
});
