// Preflight: can puppeteer-core drive the detected system Chrome, and can that
// Chrome export a canvas to PNG? Prints a JSON record (path, version, flags) that
// the render manifest reuses. Exits non-zero on any failure.
import puppeteer from 'puppeteer-core';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CHROME_ARGS, resolveChromePath} from './browser.mjs';

const require = createRequire(import.meta.url);

export async function runPreflight() {
  const executablePath = resolveChromePath();
  const t0 = Date.now();
  let browser;
  try {
  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: CHROME_ARGS,
    defaultViewport: {width: 1280, height: 800, deviceScaleFactor: 1},
    timeout: 30_000,
  });
  const page = await browser.newPage();
  await page.goto('about:blank');
  const canvasPngExport = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 4;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#123456';
    ctx.fillRect(0, 0, 4, 4);
    return c.toDataURL('image/png').startsWith('data:image/png;base64,');
  });
  const record = {
    puppeteerCore: require('puppeteer-core/package.json').version,
    browserVersion: await browser.version(),
    userAgent: await browser.userAgent(),
    executablePath,
    args: CHROME_ARGS,
    canvasPngExport,
    launchMs: Date.now() - t0,
  };
  if (!canvasPngExport) {
    throw new Error('canvas toDataURL(image/png) did not produce a PNG');
  }
  return record;
  } finally {
    await browser?.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await runPreflight(), null, 2));
}
