// Regenerates docs/evidence/m3-c2/: bundles build.ts (real executor + real
// diffSnapshots + view model + renderer), builds the scenario twice and requires
// identical bytes, renders each still twice in headless Chrome with the network
// blocked and requires identical PNG bytes, then writes PNGs, manifest.json and
// README.md. Reuses the harness font gate and browser policy; the shared harness
// is not modified.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
import {CHROME_ARGS, resolveChromePath} from '../../harness/browser.mjs';
import {verifyFontAssets, verifyFontsInPage} from '../../harness/fontGate.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const outDir = path.join(root, 'docs/evidence/m3-c2');
const cacheDir = path.join(root, 'node_modules/.cache/exray-m3c2');
mkdirSync(outDir, {recursive: true});
mkdirSync(cacheDir, {recursive: true});

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// Fallback for Linux CI; the shared harness default is a macOS path.
if (!process.env.CHROME_PATH && !existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')) {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium']) {
    if (existsSync(p)) {
      process.env.CHROME_PATH = p;
      break;
    }
  }
}

const bundlePath = path.join(cacheDir, 'build.mjs');
await build({
  entryPoints: [path.join(root, 'scripts/diagnostics/m3c2/build.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: bundlePath,
  logLevel: 'warning',
});
const {buildScenarioPages} = await import(pathToFileURL(bundlePath).href);
const s = buildScenarioPages();
const s2 = buildScenarioPages();
for (const k of ['diffJson', 'viewModelJson']) if (s[k] !== s2[k]) throw new Error(`${k} is not deterministic`);
if (s.pages.overview !== s2.pages.overview || s.pages.detail !== s2.pages.detail) throw new Error('pages are not deterministic');
const vm = s.viewModel;

const fonts = verifyFontAssets(root);
const fontB64 = readFileSync(path.join(root, 'public/fonts/inter/InterVariable.woff2')).toString('base64');
const fontFace = `@font-face{font-family:"${fonts.alias}";src:url(data:font/woff2;base64,${fontB64}) format("woff2");font-weight:100 900;font-style:normal}`;
const withFont = html => html.replace('/*FONT_FACE*/', fontFace);

const chromePath = resolveChromePath();
const browser = await puppeteer.launch({executablePath: chromePath, headless: true, args: CHROME_ARGS});
const chromeVersion = await browser.version();
const blocked = [];
const stills = {};

async function capture(html) {
  const page = await browser.newPage();
  try {
    await page.setViewport({width: 1920, height: 1080, deviceScaleFactor: 1});
    await page.setRequestInterception(true);
    page.on('request', req => {
      const url = req.url();
      if (url.startsWith('data:') || url.startsWith('about:')) {
        req.continue().catch(() => {});
      } else {
        blocked.push(url);
        req.abort('blockedbyclient').catch(() => {});
      }
    });
    await page.setContent(withFont(html), {waitUntil: 'load'});
    await verifyFontsInPage(page, {alias: fonts.alias, weights: [400, 600]});
    // text must not overflow its box, and nothing may extend beyond the frame
    const overflow = await page.evaluate(() => {
      const bad = [...document.querySelectorAll('.fit,.node,.anchor,.panel,.elabel')]
        .filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
        .map(el => `${el.className}: ${el.textContent.slice(0, 50)}`);
      const out = [...document.querySelectorAll('.node,.panel,.elabel,.anchor,.abs')]
        .filter(el => {
          const r = el.getBoundingClientRect();
          return r.left < -1 || r.top < -1 || r.right > 1921 || r.bottom > 1081;
        })
        .map(el => `outside frame: ${el.textContent.slice(0, 50)}`);
      return [...bad, ...out];
    });
    const png = await page.screenshot({type: 'png', clip: {x: 0, y: 0, width: 1920, height: 1080}});
    return {png: Buffer.from(png), overflow};
  } finally {
    await page.close();
  }
}

try {
  for (const [name, html] of Object.entries(s.pages)) {
    const a = await capture(html);
    const b = await capture(html);
    if (!a.png.equals(b.png)) throw new Error(`${name}: two renders of identical input differ`);
    if (a.overflow.length > 0) throw new Error(`${name}: layout overflow ${JSON.stringify(a.overflow)}`);
    const file = `m3-c2-${name}.png`;
    writeFileSync(path.join(outDir, file), a.png);
    stills[name] = {
      file,
      width: a.png.readUInt32BE(16),
      height: a.png.readUInt32BE(20),
      bytes: a.png.length,
      sha256: sha256(a.png),
      renderedTwiceIdentical: true,
      htmlSha256: sha256(html),
    };
  }
} finally {
  await browser.close();
}
if (blocked.length > 0) console.warn(`blocked ${blocked.length} external request(s): ${blocked.slice(0, 5).join(', ')}`);

const diffSha = sha256(s.diffJson);
const vmSha = sha256(s.viewModelJson);
writeFileSync(path.join(outDir, 'diff.json'), s.diffJson);
writeFileSync(path.join(outDir, 'view-model.json'), s.viewModelJson);

const manifest = {
  milestone: 'M3-C2',
  kind: 'diagnostic review artifact (not customer-facing UI)',
  evidenceClass: 'ILLUSTRATIVE / PROTOTYPE FICTION',
  source: {adapter: 'fictionalAdapter via executeAdapter', fixture: 'fictionalNativeInputFixture + bounded edit set (scripts/diagnostics/m3c2/build.ts)'},
  diff: {schema: vm.diffSchema, file: 'diff.json', sha256: diffSha},
  snapshots: {before: vm.before, after: vm.after},
  counts: {entities: vm.entityCounts, relationships: vm.relationshipCounts},
  viewModel: {file: 'view-model.json', sha256: vmSha},
  font: {alias: fonts.alias, version: fonts.version, files: fonts.files},
  renderer: {chromeVersion, args: CHROME_ARGS, blockedExternalRequests: blocked.length},
  stills,
};
writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const fmt = c => `+${c.added} / −${c.removed} / Δ${c.modified} / ${c.unchanged} unchanged`;
const readme = `# M3-C2 evidence: canonical diff visual inspection

**Diagnostic review evidence, not customer-facing UI. All data is fictional (ILLUSTRATIVE / PROTOTYPE FICTION).**
The input comes from the prototype \`fictionalAdapter\` fixture plus a bounded edit set,
not from any real system.

## What the stills prove

Two canonical snapshots are produced through the real generic executor
(\`executeAdapter(fictionalAdapter, ...)\`), compared by the real \`diffSnapshots\`
(\`${vm.diffSchema}\`), and rendered in the accepted "Ex-RAY original, grounded" visual grammar
(D-16). A small view model derived from the two snapshots and the diff drives the pages; the
renderer holds no change facts of its own, and \`EvidenceBundle\` is not involved.

| | snapshot id | fingerprint |
|---|---|---|
| baseline | \`${vm.before.snapshotId}\` | \`${vm.before.fingerprint}\` |
| target | \`${vm.after.snapshotId}\` | \`${vm.after.fingerprint}\` |

Entities: ${fmt(vm.entityCounts)}. Relationships: ${fmt(vm.relationshipCounts)}.

| File | sha256 |
|---|---|
| \`${stills.overview.file}\` | \`${stills.overview.sha256}\` |
| \`${stills.detail.file}\` | \`${stills.detail.sha256}\` |
| \`diff.json\` | \`${diffSha}\` |
| \`view-model.json\` | \`${vmSha}\` |

- **Change overview** (\`${stills.overview.file}\`): baseline/target ids and fingerprints, the canonical
  structure in context, added / removed / modified / unchanged facts, counts, and the source
  anchor of each entity (the beam from an entity to its source ref).
- **Change detail** (\`${stills.detail.file}\`): the modified entity's semantic fields before/after
  (from \`changedFields\`; per-key breakdown for \`attributes\`), the relationships touching it, and
  the provenance anchors of both facts. It states that provenance-only differences are not
  structural changes in M3-C1.

## Visual encoding (deterministic)

State comes only from the diff collections; colour is never the only channel.

| State | Source | Glyph | Treatment |
|---|---|---|---|
| added | \`diff.{entities,relationships}.added\` | \`+\` teal | solid outline / solid line |
| removed | \`diff.{entities,relationships}.removed\` | \`−\` clay | dashed outline / dashed line |
| modified | \`diff.entities.modified\` (+ \`changedFields\`) | \`Δ\` violet | aperture corner brackets |
| unchanged | present in the target and in no collection | none | quiet outline |

No rename, impact, severity, confidence, collision or risk is inferred or shown.

## Reproduce

\`\`\`
npm run evidence:m3-c2
\`\`\`

The script builds the scenario twice, renders each still twice, and fails on any byte
mismatch. It requires Chrome (\`CHROME_PATH\`, or a standard Linux/macOS location).

## Limitations

- Byte-identical PNGs are verified for repeated renders on one machine with the recorded
  Chrome (${chromeVersion}) and the bundled Inter font. Other Chrome versions, operating
  systems or rasterisers may produce different pixels for the same HTML.
- The HTML and view-model hashes are the machine-independent determinism evidence.
- Layout is sized for the small fictional graph; it is not a general graph layout.
- Provenance-only classification, rename detection and impact analysis are future work.
`;
writeFileSync(path.join(outDir, 'README.md'), readme);
console.log(
  JSON.stringify({before: vm.before, after: vm.after, diffSha, vmSha, stills, chromeVersion}, null, 2),
);
