// Regenerates the M3-B2 inspection stills: bundles build.ts (real adapter +
// shared executor + view model + renderer), renders each page in headless
// Chrome twice with network blocked, requires identical bytes, and writes PNGs
// and manifest.json to docs/evidence/m3-b2/. Reuses the harness font gate and
// browser policy; the shared harness is not modified.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
import {CHROME_ARGS, resolveChromePath} from '../../harness/browser.mjs';
import {verifyFontAssets, verifyFontsInPage} from '../../harness/fontGate.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const outDir = path.join(root, 'docs/evidence/m3-b2');
const cacheDir = path.join(root, 'node_modules/.cache/exray-m3b2');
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
  entryPoints: [path.join(root, 'scripts/diagnostics/m3b2/build.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: bundlePath,
  logLevel: 'warning',
});
const {buildFixtureViewModel, buildFixturePages, buildConceptPages, renderComparisonSheet} = await import(pathToFileURL(bundlePath).href + `?t=${Date.now()}`);
const viewModel = buildFixtureViewModel();
const pages = buildFixturePages();
const conceptPages = buildConceptPages();
const conceptDir = path.join(root, 'docs/evidence/m3-b2r');
mkdirSync(conceptDir, {recursive: true});

const fonts = verifyFontAssets(root);
const fontB64 = readFileSync(path.join(root, 'public/fonts/inter/InterVariable.woff2')).toString('base64');
const fontFace = `@font-face{font-family:"${fonts.alias}";src:url(data:font/woff2;base64,${fontB64}) format("woff2");font-weight:100 900;font-style:normal}`;
const withFont = html => html.replace('/*FONT_FACE*/', fontFace);

const chromePath = resolveChromePath();
const browser = await puppeteer.launch({executablePath: chromePath, headless: true, args: CHROME_ARGS});
const chromeVersion = await browser.version();
const blocked = [];
const results = {};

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
    const fontGate = await verifyFontsInPage(page, {alias: fonts.alias, weights: [400, 500, 600, 650]});
    // text must not overflow its box anywhere on the board
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('.row,.node,.card,.seam,.badge,.fit')]
        .filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
        .map(el => `${el.className}: ${el.textContent.slice(0, 50)}`),
    );
    const png = await page.screenshot({type: 'png', clip: {x: 0, y: 0, width: 1920, height: 1080}});
    return {png: Buffer.from(png), fontGate, overflow};
  } finally {
    await page.close();
  }
}

try {
  for (const [name, html] of Object.entries(pages)) {
    const a = await capture(html);
    const b = await capture(html);
    if (!a.png.equals(b.png)) throw new Error(`${name}: two renders of identical input differ`);
    if (a.overflow.length > 0) throw new Error(`${name}: text overflow in ${JSON.stringify(a.overflow)}`);
    const file = `m3-b2-${name}.png`;
    writeFileSync(path.join(outDir, file), a.png);
    const w = a.png.readUInt32BE(16);
    const h = a.png.readUInt32BE(20);
    results[name] = {file, width: w, height: h, bytes: a.png.length, sha256: sha256(a.png), renderedTwiceIdentical: true, htmlSha256: sha256(html)};
  }
  // M3-B2R: three visual concepts of the same view model, then a comparison sheet.
  const conceptResults = {};
  const dataUrls = {};
  for (const [name, html] of Object.entries(conceptPages)) {
    const a = await capture(html);
    const b = await capture(html);
    if (!a.png.equals(b.png)) throw new Error(`concept ${name}: two renders of identical input differ`);
    const file = `m3-b2r-${name}.png`;
    writeFileSync(path.join(conceptDir, file), a.png);
    dataUrls[name] = `data:image/png;base64,${a.png.toString('base64')}`;
    conceptResults[name] = {file, width: a.png.readUInt32BE(16), height: a.png.readUInt32BE(20), bytes: a.png.length, sha256: sha256(a.png), renderedTwiceIdentical: true, htmlSha256: sha256(html)};
  }
  const sheetHtml = renderComparisonSheet(viewModel, dataUrls);
  const sa = await capture(sheetHtml);
  const sb = await capture(sheetHtml);
  if (!sa.png.equals(sb.png)) throw new Error('comparison sheet: two renders differ');
  writeFileSync(path.join(conceptDir, 'm3-b2r-comparison.png'), sa.png);
  conceptResults.comparison = {file: 'm3-b2r-comparison.png', width: sa.png.readUInt32BE(16), height: sa.png.readUInt32BE(20), bytes: sa.png.length, sha256: sha256(sa.png), renderedTwiceIdentical: true, htmlSha256: sha256(sheetHtml)};
  writeFileSync(
    path.join(conceptDir, 'manifest.json'),
    JSON.stringify(
      {
        milestone: 'M3-B2R',
        kind: 'visual-language exploration (diagnostic review artifact, not customer-facing UI)',
        evidenceClass: 'ILLUSTRATIVE / PROTOTYPE FICTION',
        snapshot: {snapshotId: viewModel.metadata.snapshotId, fingerprint: viewModel.fingerprint, entities: viewModel.entities.length, relationships: viewModel.relationships.length},
        renderer: {chromeVersion, args: CHROME_ARGS},
        stills: conceptResults,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(JSON.stringify(conceptResults, null, 2));
} finally {
  await browser.close();
}
if (blocked.length > 0) console.warn(`blocked ${blocked.length} external request(s): ${blocked.slice(0, 5).join(', ')}`);

const manifest = {
  milestone: 'M3-B2',
  kind: 'diagnostic review artifact (not customer-facing UI)',
  evidenceClass: 'ILLUSTRATIVE / PROTOTYPE FICTION',
  source: {adapter: 'serviceNowSchemaAdapter via executeAdapter', fixture: 'serviceNowSchemaFixture + serviceNowSchemaContextFixture (src/exray/adapters/servicenow/fixture.ts)'},
  snapshot: {
    snapshotId: viewModel.metadata.snapshotId,
    fingerprint: viewModel.fingerprint,
    entities: viewModel.entities.length,
    relationships: viewModel.relationships.length,
  },
  font: {alias: fonts.alias, version: fonts.version, files: fonts.files},
  renderer: {chromePath, chromeVersion, args: CHROME_ARGS, blockedExternalRequests: blocked.length},
  pages: results,
};
writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({fingerprint: viewModel.fingerprint, pages: results}, null, 2));
