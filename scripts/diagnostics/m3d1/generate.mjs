// Regenerates docs/evidence/m3-d1/: bundles build.ts, builds the example traces
// twice, requires identical bytes, and writes provenance-example.json and README.md.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const outDir = path.join(root, 'docs/evidence/m3-d1');
const cacheDir = path.join(root, 'node_modules/.cache/exray-m3d1');
mkdirSync(outDir, {recursive: true});
mkdirSync(cacheDir, {recursive: true});

const bundlePath = path.join(cacheDir, 'build.mjs');
await build({
  entryPoints: [path.join(root, 'scripts/diagnostics/m3d1/build.ts')],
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
if (a.json !== b.json) throw new Error('provenance output is not deterministic');

const sha256 = createHash('sha256').update(a.json).digest('hex');
writeFileSync(path.join(outDir, 'provenance-example.json'), a.json);

const readme = `# M3-D1 evidence: deterministic provenance trace contract

**Technical evidence only, not customer-facing UI. All data is fictional (ILLUSTRATIVE).**
It comes from the prototype \`fictionalAdapter\` fixture, not from any real system.
The scenario mirrors the M3-C3 example for easy lineage inspection.

Two snapshots are produced through the real generic adapter executor, compared by
\`divergeSnapshots\` / \`diffSnapshots\`, and traced by \`src/exray/provenance/\`
(schema \`exray-provenance-trace@1\`).

| role | snapshot id | fingerprint |
|---|---|---|
| reference | \`m3d1-reference\` | \`${a.referenceFingerprint}\` |
| observed | \`m3d1-observed\` | \`${a.observedFingerprint}\` |

Fingerprints are the 32-bit \`snapshotFingerprint\` change signal (not cryptographic).

Example traces (\`provenance-example.json\`, sha256 \`${sha256}\`):

- \`snapshotEntity\` (\`N-200\`) and \`snapshotRelationship\` (\`L-2\`): plain snapshot traces, source refs exactly as carried
- \`divergenceModifiedEntity\` (\`N-100\`): before/after (reference/observed) source refs plus the real \`changedFields\`
- \`divergenceObservedOnlyEntity\` (\`N-400\`): observed evidence only
- \`divergenceAbsentRelationship\` (\`L-1\`): reference evidence only
- \`diffAddedRelationship\` (\`L-3\`): after evidence only

Semantics: a trace is evidence linkage, not a claim of causality. It contains only
what the canonical fact, diff or divergence already carries (fact id and kind,
comparison state, \`changedFields\`, snapshot ids and fingerprints, and source refs
copied verbatim). It adds no raw source rows, confidence, ownership, risk, impact or
explanation, performs no identity/rename resolution, and does not classify
provenance-only changes (those create no diff/divergence entry, so such a fact is
traceable only as a plain snapshot fact).

## Reproduce

\`\`\`
npm run evidence:m3-d1
\`\`\`

The script builds the example twice, fails if the bytes differ, and rewrites this
directory. A clean run must leave \`git status\` unchanged.
`;
writeFileSync(path.join(outDir, 'README.md'), readme);
console.log(`wrote ${outDir}\nreference ${a.referenceFingerprint}\nobserved ${a.observedFingerprint}\nsha256 ${sha256}`);
