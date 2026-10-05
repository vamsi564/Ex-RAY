// Regenerates docs/evidence/m3-c3/: bundles build.ts, builds the example divergence
// twice, requires identical bytes, and writes divergence-example.json and README.md.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const outDir = path.join(root, 'docs/evidence/m3-c3');
const cacheDir = path.join(root, 'node_modules/.cache/exray-m3c3');
mkdirSync(outDir, {recursive: true});
mkdirSync(cacheDir, {recursive: true});

const bundlePath = path.join(cacheDir, 'build.mjs');
await build({
  entryPoints: [path.join(root, 'scripts/diagnostics/m3c3/build.ts')],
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
if (a.json !== b.json) throw new Error('divergence output is not deterministic');

const sha256 = createHash('sha256').update(a.json).digest('hex');
writeFileSync(path.join(outDir, 'divergence-example.json'), a.json);

const readme = `# M3-C3 evidence: deterministic reference-vs-observed divergence

**Technical evidence only, not customer-facing UI. All data is fictional (ILLUSTRATIVE).**
It comes from the prototype \`fictionalAdapter\` fixture, not from any real system.
The scenario mirrors the M3-C1/M3-C2 example for easy lineage inspection.

Two snapshots are produced through the real generic adapter executor and compared
by \`divergeSnapshots(reference, observed)\` in \`src/exray/divergence/\`, which
delegates structural comparison to \`diffSnapshots\` (schema \`exray-canonical-divergence@1\`).

| role | snapshot id | fingerprint |
|---|---|---|
| reference | \`m3c3-reference\` | \`${a.referenceFingerprint}\` |
| observed | \`m3c3-observed\` | \`${a.observedFingerprint}\` |

Fingerprints are the 32-bit \`snapshotFingerprint\` change signal (not cryptographic).

Example divergence (\`divergence-example.json\`, sha256 \`${sha256}\`):

- entity observedOnly: \`N-400\`
- entity modified: \`N-100\` (\`name\`, \`attributes\`)
- relationship absentFromObserved: \`L-1\`; relationship observedOnly: \`L-3\`

Mapping (mechanical): diff \`added\` -> \`observedOnly\`, \`removed\` -> \`absentFromObserved\`,
\`modified\` -> \`modified\` (unchanged M3-C1 payloads). Facts match by canonical id only;
an id change is absent + observedOnly. Source/provenance-only and snapshot metadata
differences create no divergence.

## Reproduce

\`\`\`
npm run evidence:m3-c3
\`\`\`

The script builds the example twice, fails if the bytes differ, and rewrites this
directory. A clean run must leave \`git status\` unchanged.
`;
writeFileSync(path.join(outDir, 'README.md'), readme);
console.log(`wrote ${outDir}\nreference ${a.referenceFingerprint}\nobserved ${a.observedFingerprint}\nsha256 ${sha256}`);
