# Milestone 1.2 evidence (2026-10-03)

Self-contained render verification: `npm run verify:render` (scene `smoke-a`, fictional, ILLUSTRATIVE).
Produced by the repository-local harness under `scripts/harness/`; no sibling repository or skill
tooling was used. Manifests and the verification summary are copied here verbatim.

## Environment recorded in both manifests

| Field | Value |
|---|---|
| Browser | Chrome/154.0.8037.97 at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (headless, device scale 1) |
| Chrome flags | --disable-gpu --no-first-run --no-default-browser-check --disable-background-networking --disable-component-update --disable-default-apps --disable-extensions --disable-sync --font-render-hinting=none --hide-scrollbars --mute-audio |
| puppeteer-core / esbuild | 23.11.1 / 0.18.20 |
| Motion Canvas core / 2d / ui / vite-plugin | 3.17.2 / 3.17.2 / 3.17.2 / 3.17.2 |
| Vite / Node / npm | 4.5.14 / v22.23.2 / 10.9.8 |
| OS | darwin 25.6.0 arm64 (Apple M5 Pro) |
| Code revision | d7a770f7c6d883aecd6b1da1b16a9d2424ac97a0 (dirty: true, 16 changed paths at render time) |
| Source digest | 84302bad7f197094dbeb61e8a402620adbab67eec31da84bd083c13c2fc25cdb over 72 files (excludes output/, docs/evidence/) |
| Lockfile sha256 | 0f84ddb78712d8c9fa0bf4c82b11fc6d2f98667f15df0cd37d13667cc4f836c0 |
| Font asset | Inter 4.1 as alias `ExrayInter`, InterVariable.woff2 sha256 693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3 |
| Render settings | 1920x1080, scale 1, 30 fps, srgb, @motion-canvas/core/image-sequence (image/png, groupByScene false), range [0, 7] s |
| Frame IDs | 0..210 (211 frames) |
| Frame convention | from=ceil(range[0]*fps); to=min(durationSeconds*fps, ceil(range[1]*fps)), inclusive; file=<output>/<projectName>/<frame zero-padded to 6>.png (groupByScene=false) |
| Plan | scene story-smoke-ledger--beat-smoke, seed 2197977429, fixture fingerprint cd1060c7, plan fingerprint 36f0e0d8, style neutral@1 |

## Results

| Status | Step | Detail |
|---|---|---|
| PASS | preflight: puppeteer-core drives system Chrome and exports canvas PNG | Chrome/154.0.8037.97, puppeteer-core 23.11.1 |
| PASS | render A: fresh server and browser | 211 frames, 0 external responses |
| PASS | render B: fresh server and browser | 211 frames, 0 external responses |
| PASS | compare A and B: stable manifest fields and every frame hash | 211/211 frames identical, 0 field diffs |
| PASS | font gate: external responses were zero and fonts verified in both runs | alias ExrayInter, weights 400/600/700 |
| PASS | negative: a missing output frame fails frame verification | rejected: frames: 1 missing (first: 000105.png) |
| PASS | negative: an extra file in the frame folder fails verification | rejected: frames: 1 unexpected files (first: 999999.png) |
| PASS | negative: a truncated frame fails verification | rejected: frames: 000000.png: missing IEND chunk (truncated file) |
| PASS | negative: a scene asking for a non-bundled font family is rejected | rejected: font gate: scene asks for non-bundled font families: sans=Inter (expected "ExrayInter") |
| PASS | negative: missing font asset fails before any browser starts | rejected: font gate: bundled font asset missing: public/fonts/inter/InterVariable.woff2 |
| PASS | restore check: font asset byte-identical after the negative test | 693b77d4f32ee9b8 |
| PASS | negative: missing @font-face registration fails in the page before export | rejected: font gate: no FontFace registered for "ExrayInter" (registered: []) |
| PASS | restore check: fonts.css byte-identical after the negative test | 524 bytes |
| PASS | network blocker: deliberate external fetch is refused, local fetch succeeds (isolated page) | external {"reached":false,"error":"TypeError: Failed to fetch"}, local status 200 |

Expected frames: 211 (derived from the explicit range and the exporter convention above).
Actual frames: run A 211, run B 211. Matching SHA-256: 211/211.
Stable manifest fields differing between runs: 0. External responses on the capture page: run A 0, run B 0.

Sample frame hashes (run A; run B identical for every frame):

| Frame | SHA-256 | A vs B |
|---|---|---|
| 000000.png | 11cad70fe6a12ab50332968d52f2fbdac834c852741fd91400edb7dbd963aba1 | identical |
| 000075.png | 92c8c6e481115ac8fe5edf4f2e433e41e7adfd2146aed6cc536c951b7301fa79 | identical |
| 000150.png | d5f86dc36be1f20b2416c479dea75ae1784eac73c64bdc8f6b24815128ed84c4 | identical |
| 000210.png | 11cad70fe6a12ab50332968d52f2fbdac834c852741fd91400edb7dbd963aba1 | identical |

## Network enforcement scope

Chrome DevTools request interception on the capture page only: requests to the local Vite origin
(http and ws) continue, everything else is aborted before leaving the browser, cache disabled,
service workers bypassed. This is not an OS firewall; the Vite server and Node are unaffected.
Deliberate probe inside the page: external fetch {"reached":false,"error":"TypeError: Failed to fetch"}, local fetch status 200.

## Stills

- `smoke-a-f0075-structure.png` (frame 75, 2.5 s): both components and the connector.
- `smoke-a-f0150-change.png` (frame 150, 5.0 s): the MODIFIED ring, badge and detail line.
