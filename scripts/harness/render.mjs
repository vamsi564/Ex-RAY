// Render one registered scene through the Motion Canvas editor in headless
// Chrome, with the network blocked, fonts verified, frames checked, and a
// manifest written. Usage:
//   node scripts/harness/render.mjs --scene smoke-a [--run-dir DIR] [--port 9310]
import puppeteer from 'puppeteer-core';
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CHROME_ARGS, resolveChromePath} from './browser.mjs';
import {isRenderIdle, startRender, waitForEditor, RENDER_BUTTON} from './editorAdapter.mjs';
import {FRAME_CONVENTION, expectedFrames, verifyFrames, waitForFrames} from './frames.mjs';
import {verifyFontAssets, verifyFontsInPage, verifySceneFonts} from './fontGate.mjs';
import {codeRevision, platformInfo, sha256File, sourceDigest, toolVersions} from './manifest.mjs';
import {exerciseNetworkPolicy, installNetworkPolicy, summarizeNetwork} from './network.mjs';
import {readPlanInfo} from './planInfo.mjs';
import {REQUIRED_RENDER_SETTINGS, SCENES} from './scenes.mjs';
import {startServer} from './server.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FONT_WEIGHTS = [400, 600, 700];
const EXTERNAL_PROBE = 'https://example.com/exray-network-policy-probe';
const TIMEOUTS = {editor: 120_000, fonts: 15_000, render: 10 * 60_000}; // editor: first load may include a Vite dependency optimisation pass

export function readRenderSettings(root, metaRel) {
  const meta = JSON.parse(readFileSync(path.join(root, metaRel), 'utf8'));
  const r = meta.rendering ?? {};
  const s = meta.shared ?? {};
  const settings = {
    size: s.size,
    range: s.range,
    fps: r.fps,
    resolutionScale: r.resolutionScale,
    colorSpace: r.colorSpace,
    exporter: r.exporter?.name,
    fileType: r.exporter?.options?.fileType,
    quality: r.exporter?.options?.quality,
    groupByScene: r.exporter?.options?.groupByScene,
  };
  const want = REQUIRED_RENDER_SETTINGS;
  const problems = [];
  if (settings.size?.x !== want.size.x || settings.size?.y !== want.size.y) problems.push(`size ${JSON.stringify(settings.size)} != ${JSON.stringify(want.size)}`);
  for (const key of ['fps', 'resolutionScale', 'colorSpace', 'exporter', 'fileType', 'groupByScene']) {
    if (settings[key] !== want[key]) problems.push(`${key} ${JSON.stringify(settings[key])} != ${JSON.stringify(want[key])}`);
  }
  if (!Array.isArray(settings.range) || typeof settings.range[0] !== 'number' || typeof settings.range[1] !== 'number') {
    problems.push(`range must be an explicit [start, end] in seconds, got ${JSON.stringify(settings.range)}`);
  }
  if (problems.length > 0) {
    throw new Error(`render settings in ${metaRel} are not the required explicit settings: ${problems.join('; ')}`);
  }
  return settings;
}

export async function renderScene({sceneName, runDir, port = 9310, root = ROOT}) {
  const scene = SCENES[sceneName];
  if (!scene) {
    throw new Error(`unknown scene "${sceneName}"; registered: ${Object.keys(SCENES).join(', ')}`);
  }
  if (existsSync(runDir) && readdirSync(runDir).length > 0) {
    throw new Error(`run dir must be empty: ${runDir}`);
  }
  mkdirSync(runDir, {recursive: true});
  const outputDir = path.join(runDir, 'frames');
  const startedAt = new Date().toISOString();
  const t0 = Date.now();
  const timings = {};
  const pageErrors = [];

  // ---- before any browser: assets, plan, settings, expectations ----
  const fontAssets = verifyFontAssets(root);
  const plan = await readPlanInfo(root, scene.fixture);
  verifySceneFonts(plan.fonts, fontAssets.alias);
  const settings = readRenderSettings(root, scene.meta);
  if (settings.range[1] !== plan.durationSeconds) {
    throw new Error(`range end ${settings.range[1]}s does not equal the planned scene duration ${plan.durationSeconds}s`);
  }
  const expected = expectedFrames({range: settings.range, fps: settings.fps, durationSeconds: plan.durationSeconds});
  timings.prepareMs = Date.now() - t0;

  let server;
  let browser;
  let page;
  let network;
  try {
    server = await startServer({root, project: scene.project, outputDir, port});
    const framesDir = path.join(outputDir, server.projectName);
    const executablePath = resolveChromePath();
    const viewport = {width: 1600, height: 1000, deviceScaleFactor: 1};
    browser = await puppeteer.launch({executablePath, headless: true, args: CHROME_ARGS, defaultViewport: viewport, timeout: 30_000});
    page = await browser.newPage();
    page.setDefaultTimeout(TIMEOUTS.editor);
    page.on('pageerror', e => pageErrors.push(String(e)));
    page.on('console', m => {
      if (m.type() === 'error') pageErrors.push(`console: ${m.text().slice(0, 300)}`);
    });

    // ---- network policy, installed before navigation ----
    network = await installNetworkPolicy(page, {allowedOrigins: [server.origin, server.origin.replace('http://', 'ws://')]});

    const tNav = Date.now();
    await page.goto(server.url, {waitUntil: 'load', timeout: TIMEOUTS.editor});
    await waitForEditor(page, {timeoutMs: TIMEOUTS.editor});
    timings.editorReadyMs = Date.now() - tNav;

    // ---- font gate in the page, before anything is exported ----
    const fontsInPage = await verifyFontsInPage(page, {alias: fontAssets.alias, weights: FONT_WEIGHTS, timeoutMs: TIMEOUTS.fonts});

    // ---- deliberate network probe ----
    const probe = await exerciseNetworkPolicy(page, {localUrl: `${server.origin}/fonts/inter/fonts.lock.json`, externalUrl: EXTERNAL_PROBE});

    // ---- export ----
    const tRender = Date.now();
    const control = await startRender(page);
    const waited = await waitForFrames(framesDir, expected, {timeoutMs: TIMEOUTS.render, isIdle: () => isRenderIdle(page)});
    timings.renderMs = Date.now() - tRender;
    const frameHashes = verifyFrames(framesDir, expected, settings.size);
    if (network.externalResponses.length > 0) {
      throw new Error(`network policy: ${network.externalResponses.length} external responses were received`);
    }

    const manifest = {
      schema: 'exray-render-manifest/1',
      scene: {name: sceneName, project: scene.project, meta: scene.meta, projectName: server.projectName},
      plan: {
        sceneId: plan.sceneId,
        seed: plan.seed,
        variant: plan.variant,
        stylePack: plan.stylePack,
        durationSeconds: plan.durationSeconds,
        fonts: plan.fonts,
        fixtureFingerprint: plan.fixtureFingerprint,
        planFingerprint: plan.planFingerprint,
        decisions: plan.decisions,
        warnings: plan.warnings,
      },
      code: {...codeRevision(root), source: sourceDigest(root), lockfileSha256: sha256File(path.join(root, 'package-lock.json'))},
      tools: toolVersions(root),
      platform: platformInfo(),
      browser: {executablePath, version: await browser.version(), userAgent: await browser.userAgent(), args: CHROME_ARGS, headless: true, viewport},
      editor: {renderControl: RENDER_BUTTON, controlTextBefore: control.textBefore},
      fonts: {assets: fontAssets, page: fontsInPage, requiredWeights: FONT_WEIGHTS},
      network: {...summarizeNetwork(network), probe},
      render: {settings, frameIds: {from: expected.from, to: expected.to, count: expected.count}, convention: FRAME_CONVENTION},
      frames: {count: expected.count, sha256: frameHashes},
      pageErrors,
      volatile: {runId: `${sceneName}-${startedAt.replace(/[:.]/g, '-')}-${process.pid}`, startedAt, finishedAt: new Date().toISOString(), timings: {...timings, waitedMs: waited.waitedMs}, outputDir, framesDir, port},
    };
    // blocked-request details can legitimately differ between runs (retries); keep them out of the stable part
    manifest.volatile.blockedRequests = manifest.network.blockedRequests;
    manifest.volatile.blockedRequestCount = manifest.network.blockedRequestCount;
    delete manifest.network.blockedRequests;
    delete manifest.network.blockedRequestCount;
    const manifestPath = path.join(runDir, 'manifest.json');
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    return {manifest, manifestPath, framesDir};
  } catch (error) {
    // leave enough behind to diagnose without re-running
    try {
      const debug = {error: String(error), pageErrors, allowedRequests: network?.allowed ?? [], blockedRequests: network?.blocked ?? []};
      if (page) {
        debug.url = page.url();
        debug.htmlHead = (await page.content().catch(() => '')).slice(0, 1500);
        await page.screenshot({path: path.join(runDir, 'debug.png')}).catch(() => {});
      }
      writeFileSync(path.join(runDir, 'debug.json'), JSON.stringify(debug, null, 2));
    } catch {}
    throw error;
  } finally {
    await browser?.close().catch(() => {});
    await server?.close().catch(() => {});
  }
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      out[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const sceneName = args.scene ?? 'smoke-a';
  const runDir = args['run-dir'] ? path.resolve(args['run-dir']) : path.join(ROOT, 'output', 'harness', `${sceneName}-${Date.now()}`);
  try {
    const {manifest, manifestPath} = await renderScene({sceneName, runDir, port: args.port ? Number(args.port) : undefined});
    console.log(`rendered ${manifest.frames.count} frames (${manifest.render.frameIds.from}..${manifest.render.frameIds.to}); manifest: ${manifestPath}`);
    console.log(`plan ${manifest.plan.planFingerprint} seed ${manifest.plan.seed}; external responses ${manifest.network.externalResponseCount}; fonts ok (${Object.keys(manifest.fonts.page.weights).join('/')})`);
  } catch (e) {
    console.error(`RENDER FAILED: ${e.message}`);
    process.exit(1);
  }
}
