# Third-party inventory

**Status: engineering inventory, not legal clearance.** Compiled 2026-10-03 from the
repository at commit `0043239` (Milestone 1 baseline), `package-lock.json`, the installed
`node_modules`, and the tools used to produce the Milestone 1 evidence. Entries marked
**NEEDS REVIEW** are facts this inventory could not verify locally; nothing here grants or
assumes a permission.

## A. Direct dependencies (declared in `package.json`)

| Package | Installed | Licence | Copyright holder (from package) | Notice file | Used for | Notice obligation (summary, not advice) |
|---|---|---|---|---|---|---|
| @motion-canvas/core | 3.17.2 | MIT | motion-canvas (c) 2022 | LICENSE | runtime: scene/animation engine | keep copyright + permission notice with any redistributed copy of the library code (e.g. `dist/`); rendered frames contain no library code |
| @motion-canvas/2d | 3.17.2 | MIT | motion-canvas (c) 2022 | LICENSE | runtime: 2D nodes, JSX | as above |
| @motion-canvas/ui | 3.17.2 | MIT | motion-canvas (c) 2022 | LICENSE | dev: editor used for preview and headless capture | as above; the editor also loads the JetBrains Mono web font (see D) |
| @motion-canvas/vite-plugin | 3.17.2 | MIT | motion-canvas (c) 2022 | LICENSE | dev: project/scene loader | as above |
| vite | 4.5.14 | MIT | Evan You | LICENSE.md | dev: build and dev server | as above |
| typescript | 5.9.3 | Apache-2.0 | Microsoft Corp. | LICENSE.txt, ThirdPartyNoticeText.txt | dev: type checking | Apache-2.0 LICENSE and NOTICE accompany any redistribution of TypeScript itself; not redistributed by this project |
| esbuild | 0.18.20 | MIT | (evanw) | LICENSE.md | dev: bundles tests and the harness plan probe | declared as an exact devDependency since M1.2 |
| puppeteer-core | 23.11.1 | Apache-2.0 | The Chromium Authors (Google) | LICENSE | dev: drives the system Chrome for the render harness | Apache-2.0 LICENSE/NOTICE accompany redistribution of puppeteer-core itself; not redistributed by this project |

## B. Every package in `package-lock.json`

Generated from the lockfile and the installed packages (regenerated for M1.2 after adding esbuild and puppeteer-core as direct devDependencies). "optional" packages are platform
binaries npm skips on this machine; their licence field could not be read locally.

| Package | Version | Licence | Kind | Notice file(s) | Author field |
|---|---|---|---|---|---|
| @codemirror/language | 6.12.4 | MIT | runtime | LICENSE | Marijn Haverbeke |
| @codemirror/state | 6.7.6 | MIT | runtime | LICENSE | Marijn Haverbeke |
| @codemirror/view | 6.43.13 | MIT | runtime | LICENSE | Marijn Haverbeke |
| @esbuild/android-arm | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/android-arm64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/android-x64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/darwin-arm64 | 0.18.20 | MIT | dev | none in package |  |
| @esbuild/darwin-x64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/freebsd-arm64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/freebsd-x64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-arm | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-arm64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-ia32 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-loong64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-mips64el | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-ppc64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-riscv64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-s390x | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/linux-x64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/netbsd-x64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/openbsd-x64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/sunos-x64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/win32-arm64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/win32-ia32 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @esbuild/win32-x64 | 0.18.20 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| @lezer/common | 1.5.3 | MIT | runtime | LICENSE | Marijn Haverbeke |
| @lezer/highlight | 1.2.5 | MIT | runtime | LICENSE | Marijn Haverbeke |
| @lezer/lr | 1.4.10 | MIT | runtime | LICENSE | Marijn Haverbeke |
| @marijn/find-cluster-break | 1.0.4 | MIT | runtime | LICENSE | Marijn Haverbeke |
| @motion-canvas/2d | 3.17.2 | MIT | runtime | LICENSE | motion-canvas |
| @motion-canvas/core | 3.17.2 | MIT | runtime | LICENSE | motion-canvas |
| @motion-canvas/ui | 3.17.2 | MIT | dev | LICENSE | motion-canvas |
| @motion-canvas/vite-plugin | 3.17.2 | MIT | dev | LICENSE | motion-canvas |
| @nodelib/fs.scandir | 2.1.5 | MIT | dev | LICENSE |  |
| @nodelib/fs.stat | 2.0.5 | MIT | dev | LICENSE |  |
| @nodelib/fs.walk | 1.2.8 | MIT | dev | LICENSE |  |
| @preact/signals | 1.3.4 | MIT | dev | LICENSE |  |
| @preact/signals-core | 1.14.4 | MIT | dev | LICENSE |  |
| @puppeteer/browsers | 2.6.1 | Apache-2.0 | dev | none in package | The Chromium Authors |
| @tootallnate/quickjs-emscripten | 0.23.0 | MIT | dev | LICENSE |  |
| @types/chroma-js | 2.4.4 | MIT | runtime | LICENSE |  |
| @types/hast | 2.3.10 | MIT | runtime | LICENSE |  |
| @types/node | 26.6.4 | MIT | dev | LICENSE |  |
| @types/unist | 2.0.11 | MIT | runtime | LICENSE |  |
| @types/yauzl | 2.10.3 | MIT | dev | LICENSE |  |
| @wooorm/starry-night | 1.7.0 | MIT | runtime | license, notice | Titus Wormer  (https://wooorm.com) |
| @xmldom/xmldom | 0.9.10 | MIT | runtime | LICENSE |  |
| agent-base | 7.1.4 | MIT | dev | LICENSE | Nathan Rajlich  (http://n8.io/) |
| ansi-regex | 5.0.1 | MIT | dev | license | Sindre Sorhus |
| ansi-styles | 4.3.0 | MIT | dev | license | Sindre Sorhus |
| ast-types | 0.13.4 | MIT | dev | LICENSE | Ben Newman |
| b4a | 1.9.0 | Apache-2.0 | dev | LICENSE | Holepunch |
| bare-events | 2.9.2 | Apache-2.0 | dev | LICENSE | Holepunch |
| bare-fs | 4.8.2 | Apache-2.0 | dev | LICENSE | Holepunch |
| bare-path | 3.1.2 | Apache-2.0 | dev | LICENSE, NOTICE | Holepunch |
| bare-stream | 2.13.4 | Apache-2.0 | dev | LICENSE | Holepunch |
| bare-url | 2.5.4 | Apache-2.0 | dev | LICENSE | Holepunch |
| base64-js | 1.5.1 | MIT | dev | LICENSE | T. Jameson Little |
| basic-ftp | 5.3.1 | MIT | dev | LICENSE.txt | Patrick Juchli |
| braces | 3.0.3 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| buffer | 5.7.1 | MIT | dev | LICENSE | Feross Aboukhadijeh |
| buffer-crc32 | 0.2.13 | MIT | dev | LICENSE | Brian J. Brennan |
| chroma-js | 2.4.2 | (BSD-3-Clause AND Apache-2.0) | runtime | LICENSE | Gregor Aisch |
| chromium-bidi | 0.11.0 | Apache-2.0 | dev | LICENSE | The Chromium Authors |
| cliui | 8.0.1 | ISC | dev | LICENSE.txt | Ben Coe |
| code-fns | 0.8.2 | MIT | runtime | LICENSE |  |
| color-convert | 2.0.1 | MIT | dev | LICENSE | Heather Arthur |
| color-name | 1.1.4 | MIT | dev | LICENSE | DY |
| commander | 13.1.0 | MIT | runtime | LICENSE | TJ Holowaychuk |
| crelt | 1.0.7 | MIT | runtime | LICENSE | Marijn Haverbeke |
| data-uri-to-buffer | 6.0.2 | MIT | dev | LICENSE | Nathan Rajlich  (http://n8.io/) |
| debug | 4.4.3 | MIT | dev | LICENSE | Josh Junon (https://github.com/qix-) |
| degenerator | 5.0.1 | MIT | dev | none in package | Nathan Rajlich  (http://n8.io/) |
| devtools-protocol | 0.0.1367902 | BSD-3-Clause | dev | LICENSE | The Chromium Authors |
| emoji-regex | 8.0.0 | MIT | dev | LICENSE-MIT.txt | Mathias Bynens |
| end-of-stream | 1.4.5 | MIT | dev | LICENSE | Mathias Buus |
| esbuild | 0.18.20 | MIT | dev | LICENSE.md |  |
| escalade | 3.2.0 | MIT | dev | license | Luke Edwards |
| escodegen | 2.1.0 | BSD-2-Clause | dev | LICENSE.BSD |  |
| esm | 3.2.25 | MIT | runtime | LICENSE | John-David Dalton |
| esprima | 4.0.1 | BSD-2-Clause | dev | LICENSE.BSD | Ariya Hidayat |
| estraverse | 5.3.0 | BSD-2-Clause | dev | LICENSE.BSD |  |
| esutils | 2.0.3 | BSD-2-Clause | dev | LICENSE.BSD |  |
| events-universal | 1.0.1 | Apache-2.0 | dev | LICENSE | Holepunch |
| extract-zip | 2.0.1 | BSD-2-Clause | dev | LICENSE | max ogden |
| fast-fifo | 1.3.2 | MIT | dev | LICENSE | Mathias Buus (@mafintosh) |
| fast-glob | 3.3.3 | MIT | dev | LICENSE | Denis Malinochkin |
| fastq | 1.20.3 | ISC | dev | LICENSE | Matteo Collina |
| fd-slicer | 1.1.0 | MIT | dev | LICENSE | Andrew Kelley |
| fill-range | 7.1.1 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| follow-redirects | 1.16.1 | MIT | dev | LICENSE | Ruben Verborgh  (https://ruben.verborgh.org/) |
| fsevents | 2.3.3 | MIT | dev | LICENSE |  |
| get-caller-file | 2.0.5 | ISC | dev | LICENSE.md | Stefan Penner |
| get-stream | 5.2.0 | MIT | dev | license | Sindre Sorhus |
| get-uri | 6.0.5 | MIT | dev | LICENSE | Nathan Rajlich  (http://n8.io/) |
| glob-parent | 5.1.2 | ISC | dev | LICENSE | Gulp Team  (https://gulpjs.com/) |
| http-proxy-agent | 7.0.2 | MIT | dev | LICENSE | Nathan Rajlich  (http://n8.io/) |
| https-proxy-agent | 7.0.6 | MIT | dev | LICENSE | Nathan Rajlich  (http://n8.io/) |
| ieee754 | 1.2.1 | BSD-3-Clause | dev | LICENSE | Feross Aboukhadijeh |
| import-meta-resolve | 2.2.2 | MIT | runtime | license | Titus Wormer  (https://wooorm.com) |
| ip-address | 10.7.3 | MIT | dev | LICENSE | Beau Gunderson  (https://beaugunderson.com/) |
| is-extglob | 2.1.1 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| is-fullwidth-code-point | 3.0.0 | MIT | dev | license | Sindre Sorhus |
| is-glob | 4.0.3 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| is-number | 7.0.0 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| lru-cache | 7.18.3 | ISC | dev | LICENSE | Isaac Z. Schlueter |
| mathjax-full | 3.2.2 | Apache-2.0 | runtime | LICENSE |  |
| merge2 | 1.4.1 | MIT | dev | LICENSE |  |
| mhchemparser | 4.2.1 | Apache-2.0 | runtime | LICENSE.txt | Martin Hensel |
| micromatch | 4.0.8 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| mime-db | 1.52.0 | MIT | dev | LICENSE |  |
| mime-types | 2.1.35 | MIT | dev | LICENSE |  |
| mitt | 3.0.1 | MIT | dev | LICENSE |  |
| mj-context-menu | 0.6.1 | Apache-2.0 | runtime | none in package |  |
| ms | 2.1.3 | MIT | dev | license.md |  |
| nanoid | 3.3.19 | MIT | dev | LICENSE | Andrey Sitnik |
| netmask | 2.1.1 | MIT | dev | LICENSE.md | Olivier Poitrey |
| once | 1.4.0 | ISC | dev | LICENSE | Isaac Z. Schlueter  (http://blog.izs.me/) |
| pac-proxy-agent | 7.2.0 | MIT | dev | LICENSE | Nathan Rajlich  (http://n8.io/) |
| pac-resolver | 7.0.1 | MIT | dev | LICENSE | Nathan Rajlich  (http://n8.io/) |
| parse-svg-path | 0.1.2 | MIT | runtime | License | Jake Rosoman |
| pend | 1.2.0 | MIT | dev | LICENSE | Andrew Kelley |
| picocolors | 1.1.1 | ISC | dev | LICENSE | Alexey Raspopov |
| picomatch | 2.3.2 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| postcss | 8.5.28 | MIT | dev | LICENSE | Andrey Sitnik |
| preact | 10.29.8 | MIT | dev | LICENSE |  |
| progress | 2.0.3 | MIT | dev | LICENSE | TJ Holowaychuk |
| proxy-agent | 6.5.0 | MIT | dev | LICENSE | Nathan Rajlich  (http://n8.io/) |
| proxy-from-env | 1.1.0 | MIT | dev | LICENSE | Rob Wu  (https://robwu.nl/) |
| pump | 3.0.4 | MIT | dev | LICENSE | Mathias Buus Madsen |
| puppeteer-core | 23.11.1 | Apache-2.0 | dev | none in package | The Chromium Authors |
| queue-microtask | 1.2.3 | MIT | dev | LICENSE | Feross Aboukhadijeh |
| require-directory | 2.1.1 | MIT | dev | LICENSE | Troy Goode  (http://github.com/troygoode/) |
| reusify | 1.1.0 | MIT | dev | LICENSE | Matteo Collina |
| rollup | 3.30.0 | MIT | dev | LICENSE.md | Rich Harris |
| run-parallel | 1.2.0 | MIT | dev | LICENSE | Feross Aboukhadijeh |
| semver | 7.8.5 | ISC | dev | LICENSE | GitHub Inc. |
| smart-buffer | 4.2.0 | MIT | dev | LICENSE | Josh Glazebrook |
| socks | 2.8.10 | MIT | dev | LICENSE | Josh Glazebrook |
| socks-proxy-agent | 8.0.5 | MIT | dev | LICENSE | Nathan Rajlich |
| source-map | 0.6.1 | BSD-3-Clause | dev | LICENSE | Nick Fitzgerald |
| source-map-js | 1.2.2 | BSD-3-Clause | dev | LICENSE | Valentin 7rulnik Semirulnik |
| speech-rule-engine | 4.1.4 | Apache-2.0 | runtime | LICENSE |  |
| streamx | 2.28.1 | MIT | dev | LICENSE | Mathias Buus (@mafintosh) |
| string-width | 4.2.3 | MIT | dev | license | Sindre Sorhus |
| strip-ansi | 6.0.1 | MIT | dev | license | Sindre Sorhus |
| style-mod | 4.1.4 | MIT | runtime | LICENSE | Marijn Haverbeke |
| tar-fs | 3.1.3 | MIT | dev | LICENSE | Mathias Buus |
| tar-stream | 3.2.2 | MIT | dev | LICENSE | Mathias Buus |
| teex | 1.0.1 | MIT | dev | LICENSE | Mathias Buus (@mafintosh) |
| text-decoder | 1.2.7 | Apache-2.0 | dev | LICENSE | Holepunch |
| through | 2.3.8 | MIT | dev | LICENSE.APACHE2, LICENSE.MIT | Dominic Tarr  (dominictarr.com) |
| to-regex-range | 5.0.1 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| tslib | 2.8.1 | 0BSD | dev | LICENSE.txt | Microsoft Corp. |
| typed-query-selector | 2.12.3 | MIT | dev | LICENSE | Pig Fang |
| typescript | 5.9.3 | Apache-2.0 | dev | LICENSE.txt, ThirdPartyNoticeText.txt | Microsoft Corp. |
| unbzip2-stream | 1.4.3 | MIT | dev | LICENSE | Jan Bölsche |
| undici-types | 8.9.0 | MIT | dev | LICENSE |  |
| vite | 4.5.14 | MIT | dev | LICENSE.md | Evan You |
| vscode-oniguruma | 1.7.0 | MIT | runtime | LICENSE.txt, NOTICES.txt | Microsoft Corporation |
| vscode-textmate | 9.3.2 | MIT | runtime | LICENSE.md | Microsoft Corporation |
| w3c-keyname | 2.2.8 | MIT | runtime | LICENSE | Marijn Haverbeke |
| wicked-good-xpath | 1.3.0 | MIT | runtime | LICENSE | Google Inc. |
| wrap-ansi | 7.0.0 | MIT | dev | license | Sindre Sorhus |
| wrappy | 1.0.2 | ISC | dev | LICENSE | Isaac Z. Schlueter  (http://blog.izs.me/) |
| ws | 8.22.0 | MIT | dev | LICENSE | Einar Otto Stangvik  (http://2x.io) |
| y18n | 5.0.8 | ISC | dev | LICENSE | Ben Coe |
| yargs | 17.7.3 | MIT | dev | LICENSE |  |
| yargs-parser | 21.1.1 | ISC | dev | LICENSE.txt | Ben Coe |
| yauzl | 2.10.0 | MIT | dev | LICENSE | Josh Wolfe |
| zod | 3.23.8 | MIT | dev | LICENSE | Colin McDonnell |

Observations on the table:

- Every installed package declares MIT, ISC, Apache-2.0, BSD or a combination of those.
  `chroma-js` declares `(BSD-3-Clause AND Apache-2.0)`; both are permissive, and the
  Apache part carries a NOTICE obligation if chroma-js itself is redistributed.
- The `@esbuild/*` platform packages other than `darwin-arm64` are not installed on this
  machine (optional dependencies). Upstream they belong to the esbuild project; their
  licence could not be read locally and is marked NEEDS REVIEW rather than assumed.
- Packages under `@codemirror/*`, `@lezer/*`, `mathjax-full`, `@xmldom/xmldom`, `preact`
  and similar arrive through `@motion-canvas/ui` (the editor) and are dev-time only; none
  of their code is in rendered output.
- Packages such as `chromium-bidi`, `devtools-protocol`, `ws`, `tar-fs`, `yargs`, `debug` and
  `@puppeteer/browsers` arrive through `puppeteer-core` (dev-time, harness only). The harness
  never downloads a browser: it uses the system Chrome recorded in the manifest.
- npm reported two deprecation warnings at install (`@xmldom/xmldom@0.9.10`,
  `mathjax-full@3.2.2`). These are maintenance notes, not licence issues.

## C. Runtime and tooling outside the repository

| Tool | Version observed | Licence | Where | Used for | Notes |
|---|---|---|---|---|---|
| Node.js | 22.23.2 | MIT plus licences of bundled components (see `nodejs.org/LICENSE`) | system | runs tests, scripts, Vite | not redistributed |
| npm | 10.9.8 | Artistic-2.0 | system | installs | not redistributed |
| Google Chrome | 154.0.8037.97 | proprietary (Google Chrome Terms of Service) | /Applications | headless rendering of evidence frames via puppeteer | rendering only; no Chrome code or assets in outputs |
| puppeteer-core | 23.11.1 | Apache-2.0 | `node_modules` (direct devDependency since M1.2) | drives the editor for the repository-local harness | the earlier copy under ~/.cache (installed by the skill) is no longer used by EX-RAY |
| Python | 3.9.6 | PSF-2.0 | system | `hashruns.py` (frame hashing) | not redistributed |
| macOS `md5` | system | BSD | system | hash tables in docs/evidence | n/a |
| ffmpeg / ffprobe binaries | present at "Visual Story Telling/tools/ffmpeg" | **NEEDS REVIEW** (LGPL or GPL depending on the build; not inspected) | sibling folder | **not used by EX-RAY**; the skill's export path would use them | inventoried so no one assumes an export is cleared |

## D. Fonts

The style pack references two font stacks: sans `Inter, Helvetica Neue, Arial, sans-serif`
and mono `JetBrains Mono, Menlo, Consolas, monospace`. Which font actually renders depends
on the rendering machine, which also affects pixel reproducibility.

| Font | Referenced as | Present on this machine | Rendered in M1 evidence | Licence | Notes |
|---|---|---|---|---|---|
| Inter 4.1 (bundled) | the only font of `neutral@1`, as alias `ExrayInter` | **yes, in the repository**: `public/fonts/inter/InterVariable.woff2` (sha256 693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3, 352240 bytes) from the official release zip (sha256 9883fdd4a49d4fb66bd8177ba6625ef9a64aa45899767dde3d36aa425756b11e); `LICENSE.txt` (OFL 1.1) and `fonts.lock.json` alongside | yes, all text in docs/evidence/m1-2 | SIL OFL 1.1, Copyright (c) 2016 The Inter Project Authors | registered from its bytes by `src/fonts.ts` and kept in use by `src/fonts.css`; the harness verifies the asset hash, the in-page FontFace, a canvas metrics signature before/after export and a 100 ms in-export trace; `stone-light@1` still lists `Inter` first by name, which is not the alias and is not installed |
| Helvetica Neue | second sans choice of `stone-light@1` only | yes (`/System/Library/Fonts/HelveticaNeue.ttc`) | **yes, all text in docs/evidence/m1** (M1 evidence only; not used by `neutral@1`) | Apple macOS Software License Agreement (system font) | NEEDS REVIEW: terms for commercial distribution of rendered video and for use on non-Apple render machines; the font file itself must not be redistributed |
| Arial | third sans choice | yes (`/System/Library/Fonts/Supplemental/Arial.ttf`, Monotype via Apple) | no | Monotype, bundled with macOS | fallback only |
| JetBrains Mono | first mono choice | not installed as a system font; loaded by the Motion Canvas editor's stylesheet from Google Fonts (`https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700`) | no (no monospaced text in M1 scenes) | SIL OFL 1.1 (JetBrains) | the editor's stylesheet references it; the capture harness waits for it to load |
| Roboto | not referenced by the style pack; editor UI font | not installed; fetched by the editor from Google Fonts (`https://fonts.googleapis.com/css2?family=Roboto`) | no (editor chrome only, outside the canvas) | Apache-2.0 (Google) | present in captures' browser session, never in frames |
| Menlo / Consolas | mono fallbacks | Menlo yes (Apple); Consolas no | no | Apple / Microsoft system fonts | fallback only |

Network note: the editor stylesheet references Google Fonts (JetBrains Mono, Roboto) and
unpkg.com (a highlight.js stylesheet). In `npm start` preview sessions those requests go out.
In the M1.2 harness every non-local request on the capture page is aborted before it leaves
the browser and the manifest records zero external responses; the rendered canvas uses only
the bundled alias.

## E. Icons, images, textures, audio

None are checked into this repository. The only binary files are the four PNG stills under
`docs/evidence/m1/`, which are renders of this project's own scenes (text in Helvetica Neue,
procedural shapes). The sibling kit's 21 glyphs, reference stills and kit gallery image were
read during inspection and were **not** copied. The Milestone 2-A texture (`stipple-field/1`) is
procedural: an explicit point list computed from the seeded rng and drawn with the Canvas 2D API.
No texture asset, image or font was added for it.

## F. Required notices, summarised

- **MIT** (Motion Canvas, Vite, esbuild, most transitive packages): keep the copyright and
  permission notice with any redistributed copy or substantial portion of the code. A built
  `dist/` bundle is such a copy; a rendered video is not.
- **Apache-2.0** (TypeScript, puppeteer-core, part of chroma-js): LICENSE and NOTICE
  accompany redistribution of those components; this project does not redistribute them.
- **SIL OFL 1.1** (Inter, JetBrains Mono, if bundled): ship the OFL text with the font
  files; do not sell the fonts alone; reserved font names apply to modified versions.
- **Apple system fonts** (Helvetica Neue, Menlo, Arial as bundled): do not redistribute font
  files; usage terms for rendered output NEEDS REVIEW.

## G. NEEDS REVIEW

1. Resolved in M1.2: esbuild 0.18.20 is a declared exact devDependency.
2. Optional `@esbuild/*` platform packages: licence not verifiable locally.
3. Partly resolved in M1.2: `neutral@1` renders with bundled Inter 4.1 only. `stone-light@1`
   keeps its original stack (Inter by name, then Helvetica Neue) and is preserved, not expanded;
   the Apple-font note applies to the M1 evidence only.
4. ffmpeg binaries in the sibling tools folder: build/licence unknown; must be resolved
   before any MP4 export path is adopted.
5. Google Chrome terms for automated headless use in a build pipeline: not reviewed.
6. Partly resolved in M1.2: the harness blocks all external requests on the capture page and
   records that none succeeded. `npm start` preview sessions still fetch the editor's own fonts
   and stylesheet from Google Fonts and unpkg.com.
