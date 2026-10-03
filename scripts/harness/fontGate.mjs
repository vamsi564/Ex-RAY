// Font gate. Two checks, both must pass before any frame is exported:
//   1. on disk: every bundled font file matches the hash in fonts.lock.json;
//   2. in the page: FontFace entries exist for the alias, load() returns a
//      non-empty result for each required weight, every face reports
//      status "loaded", and document.fonts.check() agrees.
// A missing asset, a missing @font-face registration, or a scene that asks for
// a family other than the bundled alias are all hard errors, never fallbacks.
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';

export function verifyFontAssets(root) {
  const lockPath = path.join(root, 'public/fonts/inter/fonts.lock.json');
  if (!existsSync(lockPath)) {
    throw new Error(`font gate: lock file missing at ${lockPath}`);
  }
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  const files = {};
  for (const [file, expected] of Object.entries(lock.files)) {
    const filePath = path.join(root, 'public/fonts/inter', file);
    if (!existsSync(filePath)) {
      throw new Error(`font gate: bundled font asset missing: public/fonts/inter/${file}`);
    }
    const bytes = readFileSync(filePath);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    if (sha256 !== expected.sha256) {
      throw new Error(`font gate: ${file} sha256 ${sha256} does not match lock ${expected.sha256}`);
    }
    files[file] = {sha256, bytes: bytes.length};
  }
  return {alias: lock.alias, family: lock.family, version: lock.version, files};
}

export function verifySceneFonts(planFonts, alias) {
  const bad = Object.entries(planFonts).filter(([, family]) => family !== alias);
  if (bad.length > 0) {
    throw new Error(`font gate: scene asks for non-bundled font families: ${bad.map(([k, v]) => `${k}=${v}`).join(', ')} (expected "${alias}")`);
  }
}

export async function verifyFontsInPage(page, {alias, weights, timeoutMs = 15_000}) {
  // the face is registered asynchronously from its bytes; give it the timeout to appear
  const deadline = Date.now() + timeoutMs;
  let registered = 0;
  while (Date.now() < deadline) {
    registered = await page.evaluate(family => {
      let n = 0;
      document.fonts.forEach(f => { if (f.family.replace(/^["']|["']$/g, '') === family) n++; });
      return n;
    }, alias);
    if (registered > 0) break;
    await new Promise(r => setTimeout(r, 250));
  }
  const result = await page.evaluate(
    async (family, wanted, timeout) => {
      const faces = [];
      document.fonts.forEach(f => faces.push(f));
      const mine = faces.filter(f => f.family.replace(/^["']|["']$/g, '') === family);
      if (mine.length === 0) {
        return {ok: false, reason: `no FontFace registered for "${family}"`, registered: faces.map(f => f.family)};
      }
      const timer = new Promise((_, reject) => setTimeout(() => reject(new Error('font load timeout')), timeout));
      const perWeight = {};
      for (const w of wanted) {
        const spec = `${w} 24px "${family}"`;
        let loaded;
        try {
          loaded = await Promise.race([document.fonts.load(spec), timer]);
        } catch (e) {
          return {ok: false, reason: `document.fonts.load("${spec}") failed: ${String(e)}`};
        }
        if (!loaded || loaded.length === 0) {
          return {ok: false, reason: `document.fonts.load("${spec}") returned no faces`};
        }
        const notLoaded = loaded.filter(f => f.status !== 'loaded');
        if (notLoaded.length > 0) {
          return {ok: false, reason: `faces not loaded for "${spec}": ${notLoaded.map(f => f.status).join(', ')}`};
        }
        if (!document.fonts.check(spec)) {
          return {ok: false, reason: `document.fonts.check("${spec}") is false`};
        }
        perWeight[w] = {faces: loaded.length, status: 'loaded', weightRange: loaded[0].weight};
      }
      return {ok: true, family, registeredFaces: mine.length, weights: perWeight};
    },
    alias,
    weights,
    timeoutMs,
  );
  if (!result.ok) {
    throw new Error(`font gate: ${result.reason}${result.registered ? ` (registered: ${JSON.stringify(result.registered)})` : ''}`);
  }
  return result;
}

/**
 * Canvas text-metrics signature: the measured width of a neutral sample in the
 * alias versus the generic fallback, per weight. Taken before and after the
 * export, it must (a) differ from the fallback, proving the alias is in effect
 * on the canvas, and (b) be identical afterwards, proving no substitution
 * happened mid-render. FontFace status alone cannot see an evicted face.
 */
export async function fontSignature(page, {alias, weights}) {
  return page.evaluate(
    (family, wanted) => {
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      const sample = 'Sphinx of black quartz, judge my vow 0123456789';
      const out = {};
      for (const w of wanted) {
        ctx.font = `${w} 40px "${family}"`;
        const alias = ctx.measureText(sample).width;
        ctx.font = `${w} 40px sans-serif`;
        const fallback = ctx.measureText(sample).width;
        out[w] = {alias: Math.round(alias * 1000) / 1000, fallback: Math.round(fallback * 1000) / 1000};
      }
      return out;
    },
    alias,
    weights,
  );
}

export function assertSignatureInEffect(signature, alias) {
  for (const [w, s] of Object.entries(signature)) {
    if (s.alias === s.fallback) {
      throw new Error(`font gate: "${alias}" weight ${w} measures exactly like the generic fallback (${s.alias}); the alias is not in effect on the canvas`);
    }
  }
}

export function assertSignatureUnchanged(before, after, alias) {
  for (const w of Object.keys(before)) {
    if (!after[w] || before[w].alias !== after[w].alias) {
      throw new Error(`font gate: "${alias}" weight ${w} metrics changed during the export (${before[w].alias} -> ${after[w]?.alias}); text was substituted mid-render`);
    }
  }
}
