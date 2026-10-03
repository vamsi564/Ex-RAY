// Review artefacts from native rendered frames, composed by Chrome itself:
//   sheet: a labelled grid of PNG frames (labels live in header cells outside the images)
//   diff:  per-pixel comparison of two frames (count, bounding box, red overlay image)
// No image-generation tools; the frames are embedded unchanged and scaled by the browser.
import puppeteer from 'puppeteer-core';
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {CHROME_ARGS, resolveChromePath} from './browser.mjs';

const dataUrl = file => `data:image/png;base64,${readFileSync(file).toString('base64')}`;

async function withPage(fn) {
  const browser = await puppeteer.launch({executablePath: resolveChromePath(), headless: true, args: CHROME_ARGS, defaultViewport: {width: 1920, height: 1080, deviceScaleFactor: 1}});
  try {
    const page = await browser.newPage();
    return await fn(page);
  } finally {
    await browser.close();
  }
}

/** cells: [{label, file}], columns: number, title: string -> PNG at outFile */
export async function renderSheet({title, columns, cellWidth = 880, cells, outFile}) {
  const cellHeight = Math.round((cellWidth * 1080) / 1920);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:#1F2227;color:#E8EAED;font:500 18px/1.3 -apple-system,Helvetica,Arial,sans-serif}
    h1{margin:0;padding:22px 28px 10px;font-size:22px;font-weight:600}
    .grid{display:grid;grid-template-columns:repeat(${columns},${cellWidth}px);gap:18px 24px;padding:8px 28px 28px}
    .cell{display:flex;flex-direction:column;gap:8px}
    .cell .label{font-size:17px;color:#C9CED6}
    .cell img{width:${cellWidth}px;height:${cellHeight}px;display:block;border:1px solid #3A3F47;background:#000}
  </style></head><body><h1>${escape(title)}</h1><div class="grid">${cells
    .map(c => `<div class="cell"><div class="label">${escape(c.label)}</div><img src="${dataUrl(c.file)}"></div>`)
    .join('')}</div></body></html>`;
  await withPage(async page => {
    await page.setContent(html, {waitUntil: 'load'});
    const body = await page.$('body');
    const box = await body.boundingBox();
    await page.setViewport({width: Math.ceil(box.width), height: Math.ceil(box.height), deviceScaleFactor: 1});
    await page.screenshot({path: outFile, fullPage: true});
  });
  return outFile;
}

/** Pixel comparison of two same-size PNGs; writes a red-overlay diff image. */
export async function diffFrames({fileA, fileB, outFile}) {
  return withPage(async page => {
    await page.setContent('<!doctype html><canvas id="a"></canvas><canvas id="b"></canvas><canvas id="d"></canvas>');
    const result = await page.evaluate(
      async (srcA, srcB) => {
        const load = src => new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });
        const [ia, ib] = await Promise.all([load(srcA), load(srcB)]);
        const w = ia.width;
        const h = ia.height;
        const draw = (id, img) => {
          const c = document.getElementById(id);
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          return ctx;
        };
        const ca = draw('a', ia).getImageData(0, 0, w, h).data;
        const cb = draw('b', ib).getImageData(0, 0, w, h).data;
        const d = document.getElementById('d');
        d.width = w;
        d.height = h;
        const dctx = d.getContext('2d');
        dctx.drawImage(ia, 0, 0);
        const out = dctx.getImageData(0, 0, w, h);
        let n = 0;
        let maxDelta = 0;
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let i = 0; i < ca.length; i += 4) {
          const delta = Math.max(Math.abs(ca[i] - cb[i]), Math.abs(ca[i + 1] - cb[i + 1]), Math.abs(ca[i + 2] - cb[i + 2]));
          const p = i / 4;
          const x = p % w;
          const y = (p - x) / w;
          if (delta > 0) {
            n++;
            if (delta > maxDelta) maxDelta = delta;
            if (x < x0) x0 = x;
            if (y < y0) y0 = y;
            if (x > x1) x1 = x;
            if (y > y1) y1 = y;
            out.data[i] = 220;
            out.data[i + 1] = 30;
            out.data[i + 2] = 30;
            out.data[i + 3] = 255;
          } else {
            out.data[i] = Math.round(out.data[i] * 0.35 + 255 * 0.65);
            out.data[i + 1] = Math.round(out.data[i + 1] * 0.35 + 255 * 0.65);
            out.data[i + 2] = Math.round(out.data[i + 2] * 0.35 + 255 * 0.65);
          }
        }
        dctx.putImageData(out, 0, 0);
        return {width: w, height: h, differingPixels: n, maxChannelDelta: maxDelta, box: n ? [x0, y0, x1, y1] : null, png: d.toDataURL('image/png')};
      },
      dataUrl(fileA),
      dataUrl(fileB),
    );
    const {png, ...stats} = result;
    writeFileSync(outFile, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    return {...stats, outFile};
  });
}

function escape(s) {
  return String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
}

if (process.argv[1] && path.resolve(process.argv[1]).endsWith('reviewSheet.mjs')) {
  console.log('usage: import {renderSheet, diffFrames} from this module');
}
