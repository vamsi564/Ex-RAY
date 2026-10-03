# Milestone 2-A evidence (2026-10-03)

Editorial visual treatment (`editorial-light@1`) with the deterministic stipple texture, rendered by
the repository-local harness. Scenes: `editorial-1` (variant 1, open texture) and `editorial-2`
(variant 2, peripheral texture). Fictional fixture, marked ILLUSTRATIVE.

## Scene IDs, frames and commands

| Item | Value |
|---|---|
| Scene ids (plan) | story-editorial-validation-change--main (both variants; same story) |
| Registered scenes | editorial-1, editorial-2 (`scripts/harness/scenes.mjs`) |
| Frame ids | 0..360 (361 frames) from range [0, 12] s at 30 fps |
| Frame convention | from=ceil(range[0]*fps); to=min(durationSeconds*fps, ceil(range[1]*fps)), inclusive; file=<output>/<projectName>/<frame zero-padded to 6>.png (groupByScene=false) |
| Render | `npm run render -- editorial-1` / `npm run render -- editorial-2` |
| Pair verification | `node scripts/harness/verify.mjs --scene editorial-1 --skip-negative --port 9320` (and editorial-2) |
| Baseline verification | `npm run verify:render` (smoke-a, with negative tests) |
| This bundle | `node scripts/harness/reviewBundle.mjs --out docs/evidence/m2-a --a1 ... --a2 ... --b1 ... --b2 ... --smoke ...` |
| Local preview of the motion | `npm start`, then open http://localhost:9000/editorial-1 or /editorial-2 and press Space (Motion Canvas editor, requires the dev server; preview sessions are not network-blocked) |

## Environment recorded in all four manifests

| Field | Value |
|---|---|
| Browser | Chrome/154.0.8037.97, headless, device scale 1, flags --disable-gpu --no-first-run --no-default-browser-check --disable-background-networking --disable-component-update --disable-default-apps --disable-extensions --disable-sync --font-render-hinting=none --hide-scrollbars --mute-audio |
| puppeteer-core / esbuild / Motion Canvas / Vite / Node / npm | 23.11.1 / 0.18.20 / 3.17.2 / 4.5.14 / v22.23.2 / 10.9.8 |
| OS | darwin 25.6.0 arm64 |
| Code revision at render time | 2ebae1d7aa060c6c3356dd63528a6ca725b07d0e (dirty: true; 48 changed paths). The renders were made before the M2-A commit; the source digest below identifies the exact working tree. |
| Source digest at render time | 3a3c90a6a92b0732e44e7e430543af50293226f6d704f53a363bb8f25a96bb04 over 97 files (excludes output/, docs/evidence/) |
| Lockfile sha256 | 0f84ddb78712d8c9fa0bf4c82b11fc6d2f98667f15df0cd37d13667cc4f836c0 |
| Font | Inter 4.1 as `ExrayInter`, woff2 sha256 693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3 |
| Seeds | variant 1: 3812560375; variant 2: 3829337994 |
| Plan fingerprints | variant 1: 4d60fa9b; variant 2: e98b7aeb |

## Determinism (two fresh server/browser sessions per variant)

| Scene | Expected frames | Actual run 1 | Actual run 2 | Matching SHA-256 | Stable-field diffs |
|---|---|---|---|---|---|
| editorial-1 | 361 | 361 | 361 | 361/361 | 0 |
| editorial-2 | 361 | 361 | 361 | 361/361 | 0 |

## Semantic invariance across variants

Semantic projection (everything except `seed`, `variant`, `texture` and texture decisions) identical: **true**.
Texture plans differ: **true** (variant 1: open, 1150 points; variant 2: peripheral, 1734 points, clear centre 640x300).
Frames differing between variants: 361/361 (the texture is present from frame 0).
Reveal frame 225 pixel diff: 30253 pixels, max channel delta 45, bounding box [22,22,1897,1057] (background only; see `comparison-diff-f0225.png`).
The semantic projection test lives in `tests/editorial.test.ts` and lists the allowed differences explicitly.

## Baseline (smoke-a) verification under the same environment

ALL PASS (14/14 steps). Against the M1.2 evidence manifest: 211/211 frames byte-identical; browser then Chrome/154.0.8037.97, now Chrome/154.0.8037.97; tools equal: true; platform equal: true.

## Files

- `keyframes/`: four beat keyframes per variant, a 2x2 sheet per variant, and `editorial-1-motion-sampling.png` (every 15th frame of variant 1).
- `comparison-variant-1-vs-2.png`: follow and reveal frames side by side; labels sit outside the rendered content.
- `comparison-diff-f0225.png`: red marks every differing pixel between the two variants at frame 225.
- `manifests/`: the four render manifests.
- `summary/determinism.json`, `summary/semantic-invariance.json`, `summary/plan-texture-excerpt.json`.

Motion inspection note: the author inspected sampled frames (the keyframes, transition frames and the every-15th-frame sheet), not real-time playback.
