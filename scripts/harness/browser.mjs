// Browser launch policy shared by the harness scripts. One place for the Chrome
// path and the flags, so the manifest records exactly what ran.
import {existsSync} from 'node:fs';

export const DEFAULT_CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Flags chosen for determinism and isolation, not for speed. */
export const CHROME_ARGS = [
  '--disable-gpu', // software rasterisation: identical pixels run to run on one machine
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-background-networking',
  '--disable-component-update',
  '--disable-default-apps',
  '--disable-extensions',
  '--disable-sync',
  '--disable-features=Translate,OptimizationHints,MediaRouter',
  '--font-render-hinting=none',
  '--hide-scrollbars',
  '--mute-audio',
];

export function resolveChromePath() {
  const candidate = process.env.CHROME_PATH || DEFAULT_CHROME_PATH;
  if (!existsSync(candidate)) {
    throw new Error(`Chrome not found at "${candidate}"; set CHROME_PATH`);
  }
  return candidate;
}
