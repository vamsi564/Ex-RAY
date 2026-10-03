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
| esbuild | 0.18.20 | MIT | (evanw) | LICENSE.md | transitive via vite, **used directly** by `scripts/run-tests.mjs` | not declared in `package.json`; see NEEDS REVIEW |

## B. Every package in `package-lock.json`

Generated from the lockfile and the installed packages. "optional" packages are platform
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
| @types/chroma-js | 2.4.4 | MIT | runtime | LICENSE |  |
| @types/hast | 2.3.10 | MIT | runtime | LICENSE |  |
| @types/unist | 2.0.11 | MIT | runtime | LICENSE |  |
| @wooorm/starry-night | 1.7.0 | MIT | runtime | license, notice | Titus Wormer  (https://wooorm.com) |
| @xmldom/xmldom | 0.9.10 | MIT | runtime | LICENSE |  |
| braces | 3.0.3 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| chroma-js | 2.4.2 | (BSD-3-Clause AND Apache-2.0) | runtime | LICENSE | Gregor Aisch |
| code-fns | 0.8.2 | MIT | runtime | LICENSE |  |
| commander | 13.1.0 | MIT | runtime | LICENSE | TJ Holowaychuk |
| crelt | 1.0.7 | MIT | runtime | LICENSE | Marijn Haverbeke |
| esbuild | 0.18.20 | MIT | dev | LICENSE.md |  |
| esm | 3.2.25 | MIT | runtime | LICENSE | John-David Dalton |
| fast-glob | 3.3.3 | MIT | dev | LICENSE | Denis Malinochkin |
| fastq | 1.20.3 | ISC | dev | LICENSE | Matteo Collina |
| fill-range | 7.1.1 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| follow-redirects | 1.16.1 | MIT | dev | LICENSE | Ruben Verborgh  (https://ruben.verborgh.org/) |
| fsevents | 2.3.3 | NEEDS REVIEW (not installed locally; optional platform package) | dev | n/a |  |
| glob-parent | 5.1.2 | ISC | dev | LICENSE | Gulp Team  (https://gulpjs.com/) |
| import-meta-resolve | 2.2.2 | MIT | runtime | license | Titus Wormer  (https://wooorm.com) |
| is-extglob | 2.1.1 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| is-glob | 4.0.3 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| is-number | 7.0.0 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| mathjax-full | 3.2.2 | Apache-2.0 | runtime | LICENSE |  |
| merge2 | 1.4.1 | MIT | dev | LICENSE |  |
| mhchemparser | 4.2.1 | Apache-2.0 | runtime | LICENSE.txt | Martin Hensel |
| micromatch | 4.0.8 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| mime-db | 1.52.0 | MIT | dev | LICENSE |  |
| mime-types | 2.1.35 | MIT | dev | LICENSE |  |
| mj-context-menu | 0.6.1 | Apache-2.0 | runtime | none in package |  |
| nanoid | 3.3.19 | MIT | dev | LICENSE | Andrey Sitnik |
| parse-svg-path | 0.1.2 | MIT | runtime | License | Jake Rosoman |
| picocolors | 1.1.1 | ISC | dev | LICENSE | Alexey Raspopov |
| picomatch | 2.3.2 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| postcss | 8.5.28 | MIT | dev | LICENSE | Andrey Sitnik |
| preact | 10.29.8 | MIT | dev | LICENSE |  |
| queue-microtask | 1.2.3 | MIT | dev | LICENSE | Feross Aboukhadijeh |
| reusify | 1.1.0 | MIT | dev | LICENSE | Matteo Collina |
| rollup | 3.30.0 | MIT | dev | LICENSE.md | Rich Harris |
| run-parallel | 1.2.0 | MIT | dev | LICENSE | Feross Aboukhadijeh |
| source-map | 0.6.1 | BSD-3-Clause | dev | LICENSE | Nick Fitzgerald |
| source-map-js | 1.2.2 | BSD-3-Clause | dev | LICENSE | Valentin 7rulnik Semirulnik |
| speech-rule-engine | 4.1.4 | Apache-2.0 | runtime | LICENSE |  |
| style-mod | 4.1.4 | MIT | runtime | LICENSE | Marijn Haverbeke |
| to-regex-range | 5.0.1 | MIT | dev | LICENSE | Jon Schlinkert (https://github.com/jonschlinkert) |
| typescript | 5.9.3 | Apache-2.0 | dev | LICENSE.txt, ThirdPartyNoticeText.txt | Microsoft Corp. |
| vite | 4.5.14 | MIT | dev | LICENSE.md | Evan You |
| vscode-oniguruma | 1.7.0 | MIT | runtime | LICENSE.txt, NOTICES.txt | Microsoft Corporation |
| vscode-textmate | 9.3.2 | MIT | runtime | LICENSE.md | Microsoft Corporation |
| w3c-keyname | 2.2.8 | MIT | runtime | LICENSE | Marijn Haverbeke |
| wicked-good-xpath | 1.3.0 | MIT | runtime | LICENSE | Google Inc. |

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
- npm reported two deprecation warnings at install (`@xmldom/xmldom@0.9.10`,
  `mathjax-full@3.2.2`). These are maintenance notes, not licence issues.

## C. Runtime and tooling outside the repository

| Tool | Version observed | Licence | Where | Used for | Notes |
|---|---|---|---|---|---|
| Node.js | 22.23.2 | MIT plus licences of bundled components (see `nodejs.org/LICENSE`) | system | runs tests, scripts, Vite | not redistributed |
| npm | 10.9.8 | Artistic-2.0 | system | installs | not redistributed |
| Google Chrome | 154.0.8037.97 | proprietary (Google Chrome Terms of Service) | /Applications | headless rendering of evidence frames via puppeteer | rendering only; no Chrome code or assets in outputs |
| puppeteer-core | 23.11.1 | Apache-2.0 | ~/.cache/servicenow-explainer-film (installed by the skill's setup.sh, package name "servicenow-explainer-film", licence field "ISC", author empty) | drives the editor for frame capture | lives outside this repository; see PROVENANCE.md item 18 |
| Python | 3.9.6 | PSF-2.0 | system | `hashruns.py` (frame hashing) | not redistributed |
| macOS `md5` | system | BSD | system | hash tables in docs/evidence | n/a |
| ffmpeg / ffprobe binaries | present at "Visual Story Telling/tools/ffmpeg" | **NEEDS REVIEW** (LGPL or GPL depending on the build; not inspected) | sibling folder | **not used by EX-RAY**; the skill's export path would use them | inventoried so no one assumes an export is cleared |

## D. Fonts

The style pack references two font stacks: sans `Inter, Helvetica Neue, Arial, sans-serif`
and mono `JetBrains Mono, Menlo, Consolas, monospace`. Which font actually renders depends
on the rendering machine, which also affects pixel reproducibility.

| Font | Referenced as | Present on this machine | Rendered in M1 evidence | Licence | Notes |
|---|---|---|---|---|---|
| Inter | first sans choice | **no** (not found in system or user font folders) | no | SIL OFL 1.1 (Rasmus Andersson) if installed/bundled later | NEEDS REVIEW: decide whether to bundle Inter (OFL permits bundling with its licence text) so renders stop depending on the host's fonts |
| Helvetica Neue | second sans choice | yes (`/System/Library/Fonts/HelveticaNeue.ttc`) | **yes, all text in docs/evidence/m1** | Apple macOS Software License Agreement (system font) | NEEDS REVIEW: terms for commercial distribution of rendered video and for use on non-Apple render machines; the font file itself must not be redistributed |
| Arial | third sans choice | yes (`/System/Library/Fonts/Supplemental/Arial.ttf`, Monotype via Apple) | no | Monotype, bundled with macOS | fallback only |
| JetBrains Mono | first mono choice | not installed as a system font; loaded by the Motion Canvas editor's stylesheet from Google Fonts (`https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700`) | no (no monospaced text in M1 scenes) | SIL OFL 1.1 (JetBrains) | the editor's stylesheet references it; the capture harness waits for it to load |
| Roboto | not referenced by the style pack; editor UI font | not installed; fetched by the editor from Google Fonts (`https://fonts.googleapis.com/css2?family=Roboto`) | no (editor chrome only, outside the canvas) | Apache-2.0 (Google) | present in captures' browser session, never in frames |
| Menlo / Consolas | mono fallbacks | Menlo yes (Apple); Consolas no | no | Apple / Microsoft system fonts | fallback only |

Network note: because the editor stylesheet references Google Fonts, every preview and headless
capture session performs outbound requests to `fonts.googleapis.com` / `fonts.gstatic.com`.
The rendered canvas does not use those fonts in Milestone 1, but the requests happen. Marked
NEEDS REVIEW under section G (offline rendering and data-egress policy).

## E. Icons, images, textures, audio

None are checked into this repository. The only binary files are the four PNG stills under
`docs/evidence/m1/`, which are renders of this project's own scenes (text in Helvetica Neue,
procedural shapes). The sibling kit's 21 glyphs, reference stills and kit gallery image were
read during inspection and were **not** copied. Milestone 2 textures, if built, must be
procedural (seeded) or be added to this inventory with source and licence.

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

1. esbuild is used directly by `scripts/run-tests.mjs` but is only a transitive dependency.
   Either declare it as a devDependency (same licence, same version) or accept the implicit
   reliance; decision for the Product Owner.
2. Optional `@esbuild/*` platform packages: licence not verifiable locally.
3. Font strategy: Helvetica Neue rendered the evidence; Inter is referenced but absent.
   Choose between bundling Inter (OFL) and documenting the Apple-font dependency.
4. ffmpeg binaries in the sibling tools folder: build/licence unknown; must be resolved
   before any MP4 export path is adopted.
5. Google Chrome terms for automated headless use in a build pipeline: not reviewed.
6. Preview and capture sessions fetch fonts from Google Fonts (editor stylesheet). Decide whether
   renders must run offline and, if so, how the editor's font references are handled.
