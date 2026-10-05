// Regenerates docs/evidence/m3-d2/: bundles build.ts (real executor + real
// divergeSnapshots + real provenance traces + view model + renderer), builds the
// scenario twice and requires identical bytes, renders each still twice in headless
// Chrome with the network blocked and requires identical PNG bytes, then writes
// PNGs, manifest.json and README.md. Reuses the harness font gate and browser
// policy; the shared harness is not modified.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
import {CHROME_ARGS, resolveChromePath} from '../../harness/browser.mjs';
import {verifyFontAssets, verifyFontsInPage} from '../../harness/fontGate.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const outDir = path.join(root, 'docs/evidence/m3-d2');
const cacheDir = path.join(root, 'node_modules/.cache/exray-m3d2');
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
  entryPoints: [path.join(root, 'scripts/diagnostics/m3d2/build.ts')],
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
for (const k of ['divergenceJson', 'viewModelJson']) if (s[k] !== s2[k]) throw new Error(`${k} is not deterministic`);
if (JSON.stringify(s.pages) !== JSON.stringify(s2.pages)) throw new Error('pages are not deterministic');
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
      const bad = [...document.querySelectorAll('.fit,.node,.panel,.elabel,.cell')]
        .filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
        .map(el => `${el.className}: ${el.textContent.slice(0, 50)}`);
      const out = [...document.querySelectorAll('.node,.panel,.elabel,.abs,.cell')]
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
    const file = `m3-d2-${name}.png`;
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

const divSha = sha256(s.divergenceJson);
const vmSha = sha256(s.viewModelJson);
writeFileSync(path.join(outDir, 'divergence.json'), s.divergenceJson);
writeFileSync(path.join(outDir, 'view-model.json'), s.viewModelJson);

const manifest = {
  milestone: 'M3-D2',
  kind: 'diagnostic review artifact (not customer-facing UI)',
  evidenceClass: 'ILLUSTRATIVE / PROTOTYPE FICTION',
  source: {adapter: 'fictionalAdapter via executeAdapter', fixture: 'fictionalNativeInputFixture + bounded edit set (scripts/diagnostics/m3d2/build.ts)'},
  divergence: {schema: vm.divergenceSchema, file: 'divergence.json', sha256: divSha},
  provenance: {schema: vm.provenanceSchema},
  snapshots: {reference: vm.reference, observed: vm.observed},
  subjects: vm.views.map(v => ({factKind: v.factKind, factId: v.factId, state: v.state, changedFields: v.changedFields, evidenceSides: v.sides.filter(x => x.present).map(x => x.side)})),
  viewModel: {file: 'view-model.json', sha256: vmSha},
  font: {alias: fonts.alias, version: fonts.version, files: fonts.files},
  renderer: {chromeVersion, args: CHROME_ARGS, blockedExternalRequests: blocked.length},
  stills,
};
writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const subjectRows = vm.views
  .map(v => `| \`${v.factId}\` | ${v.factKind} | \`${v.state}\` | ${v.changedFields.length > 0 ? v.changedFields.map(f => `\`${f}\``).join(', ') : '—'} | ${v.sides.filter(x => x.present).map(x => x.side).join(' + ')} |`)
  .join('\n');
const stillRows = Object.values(stills)
  .map(x => `| \`${x.file}\` | \`${x.sha256}\` |`)
  .join('\n');

const readme = `# M3-D2 evidence: provenance-aware change inspection

**Diagnostic review evidence, not customer-facing UI. All data is fictional (ILLUSTRATIVE / PROTOTYPE FICTION).**
The input comes from the prototype \`fictionalAdapter\` fixture plus a bounded edit set,
not from any real system.

## What the stills prove

Two canonical snapshots are produced through the real generic executor
(\`executeAdapter(fictionalAdapter, ...)\`), compared by the real \`divergeSnapshots\`
(\`${vm.divergenceSchema}\`), and each subject fact is traced by the real
\`traceDivergenceFact\` (\`${vm.provenanceSchema}\`). A small view model derived from those
results drives the pages, in the accepted "Ex-RAY original, grounded" grammar (D-16). The view
model cross-checks the trace against the divergence payload and throws on any disagreement.
The renderer holds no change facts of its own.

| | snapshot id | fingerprint |
|---|---|---|
| reference | \`${vm.reference.snapshotId}\` | \`${vm.reference.fingerprint}\` |
| observed | \`${vm.observed.snapshotId}\` | \`${vm.observed.fingerprint}\` |

Fingerprints are the 32-bit \`snapshotFingerprint\` change signal (not cryptographic).

| Fact | Kind | Divergence state | changedFields | Evidence sides |
|---|---|---|---|---|
${subjectRows}

| File | sha256 |
|---|---|
${stillRows}
| \`divergence.json\` | \`${divSha}\` |
| \`view-model.json\` | \`${vmSha}\` |

- **Modified entity** (\`${stills['modified-entity'].file}\`): reference and observed evidence side by
  side, the exact \`changedFields\`, and each changed field's reference and observed value.
- **Observed-only entity** (\`${stills['observed-only-entity'].file}\`): observed evidence only; the
  reference side is an explicit dashed "No evidence on this side" panel.
- **Absent relationship** (\`${stills['absent-relationship'].file}\`): reference evidence only; the
  observed side is an explicit dashed "No evidence on this side" panel.
- **Comparison sheet** (\`${stills.comparison.file}\`): the three subjects as columns, built from the
  same view model.

## Visual encoding (deterministic)

State comes only from the divergence collections; colour is never the only channel.

| State | Source | Glyph | Treatment |
|---|---|---|---|
| observedOnly | \`divergence.*.observedOnly\` | \`+\` teal | solid outline / solid line |
| absentFromObserved | \`divergence.*.absentFromObserved\` | \`−\` clay | dashed outline / dashed line |
| modified | \`divergence.*.modified\` (+ \`changedFields\`) | \`Δ\` violet | aperture corner brackets |

Beams run from the subject only to the side(s) that carry evidence. Source refs are listed
exactly as carried by the trace (carried order; optional parts omitted when absent). They are
evidence linkage, not a causal claim. No rename, causality, impact, risk, severity, confidence
or ownership is inferred or shown, and no raw source row is fabricated.

## Reproduce

\`\`\`
npm run evidence:m3-d2
\`\`\`

The script builds the scenario twice, renders each still twice, and fails on any byte
mismatch. It requires Chrome (\`CHROME_PATH\`, or a standard Linux/macOS location). A clean
rerun must leave \`git status\` unchanged.

## Limitations

- Byte-identical PNGs are verified for repeated renders on one machine with the recorded
  Chrome (${chromeVersion}) and the bundled Inter font. Other Chrome versions, operating
  systems or rasterisers may produce different pixels for the same HTML.
- The HTML and view-model hashes are the machine-independent determinism evidence.
- Layout is sized for the small fictional graph; it is not a general graph layout.
- Provenance-only differences create no divergence entry (D-17) and are not shown.
`;
writeFileSync(path.join(outDir, 'README.md'), readme);
console.log(JSON.stringify({reference: vm.reference, observed: vm.observed, divSha, vmSha, stills, chromeVersion}, null, 2));
