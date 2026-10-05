// Regenerates docs/evidence/m3-c1/: bundles build.ts, builds the example diff
// twice, requires identical bytes, and writes diff-example.json and README.md.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const outDir = path.join(root, 'docs/evidence/m3-c1');
const cacheDir = path.join(root, 'node_modules/.cache/exray-m3c1');
mkdirSync(outDir, {recursive: true});
mkdirSync(cacheDir, {recursive: true});

const bundlePath = path.join(cacheDir, 'build.mjs');
await build({
  entryPoints: [path.join(root, 'scripts/diagnostics/m3c1/build.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: bundlePath,
  logLevel: 'warning',
});
const {buildExample} = await import(pathToFileURL(bundlePath).href);
const a = buildExample();
const b = buildExample();
if (a.json !== b.json) throw new Error('diff output is not deterministic');

const sha256 = createHash('sha256').update(a.json).digest('hex');
writeFileSync(path.join(outDir, 'diff-example.json'), a.json);

const readme = `# M3-C1 evidence: deterministic CanonicalSnapshot diff

**Technical evidence only, not customer-facing UI. All data is fictional (ILLUSTRATIVE).**
It comes from the prototype \`fictionalAdapter\` fixture, not from any real system.

Two snapshots are produced through the real generic adapter executor and compared
by the vendor-neutral \`diffSnapshots\` engine in \`src/exray/diff/\`.

| | snapshot id | fingerprint |
|---|---|---|
| before | \`m3c1-before\` | \`${a.beforeFingerprint}\` |
| after | \`m3c1-after\` | \`${a.afterFingerprint}\` |

Fingerprints are the 32-bit \`snapshotFingerprint\` change signal (not cryptographic).

Example changes (\`diff-example.json\`, sha256 \`${sha256}\`):

- entity added: \`N-400\`
- entity modified: \`N-100\` (\`name\`, \`attributes\`)
- relationship removed: \`L-1\`; relationship added: \`L-3\`

Semantic rules: entities are modified on \`kind | name | description | attributes\`;
relationships on \`kind | from | to | attributes\`. Facts match by canonical id only.
Source refs are preserved on returned facts, but source/provenance-only changes and
snapshot metadata differences do not create graph changes (provenance-only
classification is future work).

## Reproduce

\`\`\`
npm run evidence:m3-c1
\`\`\`

The script builds the example twice, fails if the bytes differ, and rewrites this
directory. A clean run must leave \`git status\` unchanged.
`;
writeFileSync(path.join(outDir, 'README.md'), readme);
console.log(`wrote ${outDir}\nbefore ${a.beforeFingerprint}\nafter ${a.afterFingerprint}\nsha256 ${sha256}`);
