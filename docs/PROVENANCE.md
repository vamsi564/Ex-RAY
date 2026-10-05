# Provenance inventory

**Status: engineering inventory, not legal clearance.** Compiled 2026-10-03 for the
repository at commit `0043239` (Milestone 1 baseline) plus the Milestone 1.1 documents.
It records where every piece of material in EX-RAY came from, who is known to have
authored or to hold it, what permission is known, and what is not known. It does not
decide ownership. In particular, material authored by the Product Owner, or by AI tools
under the Product Owner's direction, is recorded as "authorship known; ownership NEEDS
REVIEW", because authorship does not settle ownership (employment context, tool terms and
the subject matter of the source material all bear on it).

Companion document: `THIRD_PARTY_INVENTORY.md` (dependencies, fonts, tools, assets).

## 1. Categories and conventions

| Category | Meaning |
|---|---|
| COPIED | taken verbatim or near-verbatim |
| ADAPTED | rewritten from an identifiable source; values, structure or wording recognisably carried over |
| REFERENCED | read for understanding, or used as a tool at build time; no text, values or code carried into the repository |
| NEW | written in this repository's sessions (Claude Code under the Product Owner's direction) |

"Known owner / author" names who authored or holds the files on this machine. "Licence /
permission" states what is written down; where nothing is written down it says so.

## 2. Sources this repository draws on

| Id | Source | Location on this machine | Authorship as observed | Written licence or permission |
|---|---|---|---|---|
| S1 | servicenow-explainer-film skill (template kit, scripts, references) | `~/.claude/skills/servicenow-explainer-film/` (files dated 2026-09-19) | authored with Claude Code for the Product Owner; header of `template/src/kit/theme.ts` says its values "are taken from the finished AI Agent Studio film" | none (no LICENSE file); same user, same machine |
| S2 | "AI Agent Studio" Motion Canvas repository and film | `Visual Story Telling/AI Agent Studio/` (git 2026-09-18 to 2026-10-03, author "vamc") | authored with Claude Code for the Product Owner; concerns a ServiceNow product; author credit in the film reads "Vamsi Krishna, Sr Tech Consultant, ServiceNow" | none (no LICENSE file) |
| S3 | Pilot1 and lux-visual-lab repositories (CLAUDE.md, README, BASELINE, docs) | `Visual Story Telling/Pilot1/` (CLAUDE.md 2026-09-11), `Visual Story Telling/LUX/lux-visual-lab/` (CLAUDE.md 2026-10-01) | as S2 | none |
| S4 | Handoff documents ("Claude Handoffs AI Agent Studio", incl. PROJECT_HANDOFF_VISUAL_CHANGE_INTELLIGENCE.md of 2026-09-20, M13/M14 handoffs; LUX handover files) | `Visual Story Telling/Claude Handoffs AI Agent Studio/`, `Visual Story Telling/LUX/LUX MD Handover Files/` | written with ChatGPT by the Product Owner (the documents describe that operating model); contain ServiceNow product descriptions and release-note claims | none; OpenAI usage terms apply to ChatGPT output (not reviewed here) |
| S5 | Milestone prompts M1, M2, M1.1 | pasted into Claude Code sessions on 2026-10-03; not stored in the repository | Product Owner with ChatGPT | none; as S4 |
| S6 | Motion Canvas project scaffold (`npm init @motion-canvas` layout: package.json, tsconfig, vite config, `motion-canvas.d.ts`, `.meta` format) | via S1/S2/S3 and `node_modules/@motion-canvas/*` | motion-canvas project | MIT (c) 2022 motion-canvas |
| S7 | Public algorithms: FNV-1a (Fowler, Noll, Vo), MurmurHash3 fmix32 finaliser (Austin Appleby), mulberry32 (Tommy Ettinger) | general knowledge; no specific repository consulted | public algorithms; reference implementations are public domain or permissively licensed | not applicable to the algorithms; the implementations here are NEW |

## 3. Item-by-item inventory

| Item in EX-RAY | Category | From | Known owner / author | Licence / permission known | Uncertainties |
|---|---|---|---|---|---|
| `src/exray/style/packs/stoneLight.ts` (colour values, font stacks, 1920x1080 frame, caption y = -470, node proportions) | ADAPTED | S1 `template/src/kit/theme.ts`, which took its values from S2 | Product Owner with Claude Code; ownership NEEDS REVIEW | none written; implicit (same user) | the look was developed for a ServiceNow product film while the Product Owner is a ServiceNow employee; whether the palette and layout rules are personal or employer work product is unresolved. Hex values alone are generally not protectable; the ensemble may be viewed as employer-related. The kit's object-kind names (agent, workflow, tool...) were not carried over; EX-RAY uses generic architecture roles. |
| `src/project.meta` | COPIED | S1 `template/src/project.meta` (Motion Canvas editor settings: 1920x1080, 30 fps, PNG sequence) | file format: motion-canvas (MIT); content: configuration values | MIT format; configuration has no meaningful authorship | none significant |
| `src/motion-canvas.d.ts` | COPIED (one line) | S6 generator scaffold, identical in every sibling repo | motion-canvas | MIT | none |
| `package.json`, `tsconfig.json`, `vite.config.ts` | ADAPTED | S6 scaffold as used in S1/S3; EX-RAY adds `test`/`check` scripts and `strict` | motion-canvas (pattern); Product Owner (edits) | MIT (pattern) | none significant |
| `.gitignore` | ADAPTED | S1 template `.gitignore` and S3 Pilot1 `.gitignore` (generator default plus `exports`, `*.log`) | generator default | trivial content | none |
| `CLAUDE.md` | ADAPTED | rules synthesised from S3 (Pilot1 and lux-visual-lab CLAUDE.md), S4 (Visual Change Intelligence handoff: roles, evidence classes, stop conditions, git rules) and S1 `references/verification.md` (report format) | Product Owner with ChatGPT and Claude Code; ownership NEEDS REVIEW | none written | only process rules were carried over; no ServiceNow content. Wording is new but the rule set is recognisably the sibling projects' rule set. |
| `README.md` | NEW | structure loosely follows sibling READMEs | this repository | n/a | none |
| `src/exray/utils/hash.ts` | NEW implementation of S7 | FNV-1a constants (0x811c9dc5, 0x01000193), fmix32 constants (0x85ebca6b, 0xc2b2ae35), golden-ratio constant 0x9e3779b1 | public algorithms | public domain / permissive reference implementations; code here written fresh | none significant |
| `src/exray/utils/seed.ts` | NEW implementation of S7 (mulberry32 core) plus NEW identity/fork scheme | mulberry32's four-line generator (constants 0x6d2b79f5, 61, 1) | public algorithm (Ettinger) | commonly published as public domain; code here written fresh | none significant |
| `src/exray/utils/stableJson.ts` | NEW | | this repository | n/a | none |
| `src/exray/contracts/*` (EvidenceBundle, StorySpec, SceneSpec, RenderSpec) | NEW code; ADAPTED concepts | type names and field lists from S5 (M1 prompt); evidence classes fact/fiction/inference mirror S4's A/B/C model; the pipeline idea "Evidence -> Interpreter -> Manifest -> Narrative Planner -> Motion Canvas" appears in S4 section 12 | concept: Product Owner with ChatGPT; code: this repository | none written for the concepts | concept authorship is AI-assisted; the project name "Ex-RAY" and the family names EXPLAIN / EVOLVE / COMPARE / "Visual Change Intelligence" have had no trademark or naming search |
| `src/exray/compiler/*` | NEW | Motion Canvas idioms (world node as camera, reveal-then-trace staging, `delay`/`all`) as described in S1 `references/motion-canvas.md` and in Motion Canvas's own documentation | this repository | n/a | the idioms are general; no code copied |
| `src/exray/primitives/ArchitectureNode.tsx`, `Connector.tsx`, `Label.tsx` | NEW; visual ideas ADAPTED | component style (function components spreading props over Rect/Txt/Line) is the standard Motion Canvas pattern also used by S1's kit; the Label pill (white rounded pill with soft shadow) resembles S1's `Caption` | this repository; visual idea from S1/S2 (ownership NEEDS REVIEW) | none written | no code copied; the pill look is simple but originates in S2 |
| `src/exray/primitives/ChangeIndicator.tsx` (ring + MODIFIED badge) | NEW; idea ADAPTED | the ring-and-badge delta treatment echoes the M13 "MODIFIED" scenes in S2 | this repository; idea from S2 (ownership NEEDS REVIEW) | none written | the M13 treatment was designed for the ServiceNow film |
| `src/exray/fixtures/*` ("Acme" order path: API Gateway, Order Runtime, Orders Database; retry policy 3 to 5) | NEW fiction | invented in session | this repository | n/a | "Acme" is a generic placeholder; no real company, customer, employer system or ServiceNow table is described. Marked `evidenceClass: 'fiction'` and rendered with the ILLUSTRATIVE marker. |
| `src/scenes/*.tsx`, `src/scenes/*.meta` | NEW (`.meta` in Motion Canvas's format) | | this repository | MIT format | none |
| `tests/*`, `scripts/run-tests.mjs` | NEW | | this repository | n/a | none |
| `docs/evidence/m1/*.png`, `docs/evidence/m1/README.md` | NEW outputs | rendered by this project through headless Google Chrome using the S1 capture harness; text rendered in Apple's Helvetica Neue because Inter is not installed | this repository (render); font: Apple | see THIRD_PARTY_INVENTORY.md section D | Apple font terms for distributed renders NEEDS REVIEW; the harness that produced them is S1 (not in repo) |
| Capture harness used at build time: `serve.sh`, `run.sh`, `stop.sh`, `harness/capture.js`, `harness/diff.js`, `harness/hashruns.py`, plus puppeteer-core in `~/.cache/servicenow-explainer-film` | REFERENCED (used, not copied) | S1 | Product Owner with Claude Code; ownership NEEDS REVIEW | none written | EX-RAY's verification currently depends on tooling that lives outside the repository and carries the ServiceNow-film name; if EX-RAY later ships its own harness it must be written fresh or S1's terms documented |
| Milestone prompts and the M1 report | REFERENCED | S5 | Product Owner with ChatGPT | none written | not stored in the repository; README and CLAUDE.md paraphrase their requirements |
| Sibling repositories, handoffs, reference stills, kit gallery | REFERENCED (inspection only) | S2, S3, S4, S1 assets | as above | none written | they contain ServiceNow product material (table names, release-note claims, product panels); none of it entered EX-RAY. See the verification in section 4. |
| Author credit "Vamsi Krishna / Sr Tech Consultant, ServiceNow" | NOT USED | S1/S2 default | Product Owner | n/a | deliberately omitted from EX-RAY; any future use implies a ServiceNow affiliation on output and NEEDS REVIEW |
| Claude Code session memory notes | NEW, outside the repository | `~/.claude/projects/-Users-vamc-Documents-EX-RAY/memory/` | this session | n/a | contain operating-model and project-state notes only; no customer, employer or third-party data |

## 4. Verification that excluded material stayed out

Run on 2026-10-03 against the working tree. Output is embedded verbatim.

Cross-repository imports (any import path leaving the project, or pointing at the sibling
folder or the skill):

```
(no matches)
```

Product, employer and customer vocabulary in source, tests and scripts (case-insensitive;
`acme` is the fictional placeholder and is expected):

```
src/exray/fixtures/sampleStory.ts:12:  evidenceBundleId: 'bundle-acme-order-path-001',
src/exray/fixtures/sampleRender.ts:6:  customerId: 'acme-fictional',
src/exray/fixtures/sampleEvidence.ts:9:    bundleId: 'bundle-acme-order-path-001',
src/exray/fixtures/sampleEvidence.ts:10:    customerId: 'acme-fictional',
tests/seed.test.ts:7:  customerId: 'acme-fictional',
tests/seed.test.ts:29:  assert.equal(text, `${SEED_SCHEME}|acme-fictional|story-order-path-change|snap-2026-10-03|1|A`);
```

Binary and asset files tracked by git:

```
docs/evidence/m1/diff-A-vs-B-f0150.png
docs/evidence/m1/variant-A-f0060-structure.png
docs/evidence/m1/variant-A-f0150-change.png
docs/evidence/m1/variant-B-f0150-change.png
```

## 5. AI tool usage (recorded as fact)

- Claude Code (Anthropic) produced the code and documents in this repository under the
  Product Owner's direction. During the Milestone 1 and 1.1 sessions it read files from
  the sibling repositories, the handoff documents and the skill to inspect them; file
  contents read in a session are transmitted to Anthropic's API under the account's terms.
- ChatGPT (OpenAI) produced the handoff documents and milestone prompts with the Product
  Owner, outside this repository.
- Neither tool's terms were reviewed for this inventory. Ownership of AI-assisted output
  and any employer policy on AI tool use are open items (section 6).

## 6. Unresolved items (NEEDS REVIEW)

1. **Employer context of the source look-and-feel.** The stone-light palette, type scale
   and layout conventions were developed in S2 (a ServiceNow product film) and reached
   EX-RAY through S1. Whether that visual language is personal or employer work product is
   unresolved. Options: obtain a documented position; or replace the adapted values with
   a freshly designed style pack (the compiler consumes a versioned pack, so this is a
   contained change).
2. **AI-assisted authorship.** All code and documents here are Claude Code output; the
   concept documents are ChatGPT output. Ownership and employer policy on AI-assisted work
   are not established.
3. **Names.** "Ex-RAY", EXPLAIN / EVOLVE / COMPARE and "Visual Change Intelligence" have
   had no trademark or naming search.
4. **Build-time dependence on S1 tooling.** Determinism evidence is produced with the
   skill's harness, which is outside the repository, unlicensed and ServiceNow-film named.
5. **Fonts.** Evidence stills render in Apple's Helvetica Neue; Inter is referenced but
   absent (see THIRD_PARTY_INVENTORY.md D).
6. **Tool terms.** Anthropic and OpenAI terms, and any employer policy on sending
   repository or sibling material to external AI services, were not reviewed.
7. **Memory notes outside the repository** summarise the operating model; they are not
   part of the repository's provenance control and should be reviewed if the repository
   is ever transferred.

## 7. Proposed next steps (for the Product Owner to decide)

1. Decide the status of the adapted stone-light values (keep with a documented position,
   or commission a fresh style pack as `stone-light@2` or a new name).
2. Decide whether EX-RAY should own a minimal capture harness of its own (new code, no
   ServiceNow naming), removing the build-time dependence on S1.
3. Decide the font strategy (bundle Inter under OFL, or document the Apple-font dependency).
4. Record a naming decision for "Ex-RAY" after whatever search the Product Owner wants.
5. Keep this file and THIRD_PARTY_INVENTORY.md current: every future copied or adapted
   item, dependency, font or asset gets a row in the same change (rule now in CLAUDE.md).
6. Continue to use fictional, ILLUSTRATIVE-marked fixtures until items 1 to 4 are settled.

## 8. Milestone 1.2 additions (2026-10-03)

Rows for material introduced by the render verification harness. Earlier sections are unchanged.

| Item in EX-RAY | Category | From | Known owner / author | Licence / permission known | Uncertainties |
|---|---|---|---|---|---|
| `scripts/harness/*.mjs` (preflight, browser policy, server, network policy, font gate, PNG reader, frame rules, editor adapter, render, compare, verify, manifest) | NEW | written against the public puppeteer-core API and the Motion Canvas documentation, plus inspection of this project's own installed `@motion-canvas/core` and `@motion-canvas/vite-plugin` sources (MIT) to document the exporter convention | this repository | n/a | the sibling skill's harness was not consulted or copied in M1.2. For completeness: parts of it were read during Milestone 1 to operate it, as recorded in section 3. The editor selector `button#render` was observed in the running editor UI. |
| `public/fonts/inter/InterVariable.woff2`, `LICENSE.txt`, `fonts.lock.json` | COPIED third-party asset | official Inter 4.1 release zip (`https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip`, sha256 9883fdd4a49d4fb66bd8177ba6625ef9a64aa45899767dde3d36aa425756b11e); woff2 sha256 693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3 | The Inter Project Authors (Rasmus Andersson) | SIL OFL 1.1, licence text bundled | none significant; reserved font name rules apply if the font is modified |
| `src/fonts.css` | NEW | standard `@font-face` declaration in M1.2; since M2-A it only keeps the alias in use by the document (off-screen pseudo-elements), registration moved to `src/fonts.ts` | this repository | n/a | none |
| `src/exray/style/packs/neutral.ts` (`neutral@1`) | NEW | values chosen fresh for this pack; not derived from stone-light or sibling material | this repository | n/a | none |
| `src/exray/fixtures/smoke*.ts`, `src/scenes/smoke-a.tsx`, `src/smoke.ts`, `src/smoke.meta` | NEW fiction | invented in session | this repository | n/a | fictional "Intake Service" / "Ledger Store"; marked ILLUSTRATIVE |
| `docs/evidence/m1-2/*` (manifests, summary, two stills) | NEW outputs | rendered by this repository's harness with bundled Inter | this repository | see THIRD_PARTY_INVENTORY.md D | none beyond the open items in section 6 |
| `esbuild` 0.18.20, `puppeteer-core` 23.11.1 | third-party dependencies | npm registry | esbuild (evanw); The Chromium Authors | MIT; Apache-2.0 | see THIRD_PARTY_INVENTORY.md |

Status of section 6 items after M1.2: item 4 (build-time dependence on the sibling harness) is
resolved for the render path; item 5 (fonts) is resolved for `neutral@1` and preserved as-is for
`stone-light@1`. Items 1, 2, 3, 6 and 7 are unchanged.

## 9. Milestone 2-A additions (2026-10-03)

Rows for material introduced by the editorial treatment and the texture system. No third-party
code, asset or dependency was added; the texture is procedural. Earlier sections are unchanged.

| Item in EX-RAY | Category | From | Known owner / author | Licence / permission known | Uncertainties |
|---|---|---|---|---|---|
| `src/exray/style/packs/editorialLight.ts` (`editorial-light@1`) | NEW | values chosen fresh for this pack (palette, type scale, spacing, motion, texture envelopes); no sibling artwork consulted | this repository | n/a | none |
| `src/exray/compiler/texture.ts`, `src/exray/primitives/StippleField.ts` | NEW | rejection-sampled stipple from the seeded rng; drawn with the Canvas 2D API | this repository | n/a | none |
| `src/exray/primitives/TextRow.tsx`, `src/exray/primitives/Traveller.tsx` | NEW | standard Motion Canvas component pattern | this repository | n/a | none |
| phase support in `src/exray/contracts/*`, `src/exray/compiler/sceneBuilder.ts`, `renderPlan.ts`, `sceneCompiler.tsx` | NEW | | this repository | n/a | none |
| `src/exray/fixtures/editorial*.ts`, `src/scenes/editorial-*.tsx`, `src/editorial-*.ts`, `src/editorial-*.meta` | NEW fiction | invented in session: Intake Service, Validation Runtime, Ledger Store, `validationMode` basic -> schema | this repository | n/a | fictional values; marked ILLUSTRATIVE; no claim about outcomes |
| `src/fonts.ts` | NEW | registers the bundled alias from the woff2 bytes (`FontFace` constructor, CSS Font Loading API) so the face can be neither unloaded nor re-fetched mid-render | this repository | n/a | none |
| `scripts/harness/compareVariants.mjs`, `reviewSheet.mjs`, `reviewBundle.mjs`; in `render.mjs`/`fontGate.mjs`/`verify.mjs`: canvas text-metrics signature, 100 ms in-export font trace, font-mutation lock, `--skip-negative`, `--port` | NEW | public puppeteer-core, Canvas 2D and CSS Font Loading APIs | this repository | n/a | none |
| `docs/evidence/m2-a/*` | NEW outputs | rendered by this repository's harness; sheets composed by headless Chrome from the native frames | this repository | see THIRD_PARTY_INVENTORY.md D | none beyond the open items in section 6 |

## 10. Milestone 3-B2 additions (2026-10-05)

Rows for the source-to-canonical inspection harness. No dependency, font or other asset was added;
the bundled Inter 4.1 (already inventoried in THIRD_PARTY_INVENTORY.md D) is embedded in the page
only to render the stills. Earlier sections are unchanged.

| Item in EX-RAY | Category | From | Known owner / author | Licence / permission known | Uncertainties |
|---|---|---|---|---|---|
| `scripts/diagnostics/m3b2/*`, `tests/m3b2-inspection.test.ts`, `inspect:m3-b2` script | NEW | written against this repository's M3-B1 adapter, the existing harness modules (`browser.mjs`, `fontGate.mjs`) and public puppeteer-core / esbuild APIs; palette values copied from `editorial-light@1` (this repository) | this repository | n/a | none |
| `docs/evidence/m3-b2/*` (two stills, manifest, README) | NEW outputs | rendered by `npm run inspect:m3-b2` with bundled Inter | this repository | see THIRD_PARTY_INVENTORY.md D | all content is fictional fixture data |
| `scripts/diagnostics/m3b2/concepts.ts` (M3-B2R), `docs/evidence/m3-b2r/*` (three concept stills, comparison sheet, manifest, README) | NEW | original layouts written in this repository over the existing M3-B1 adapter output; bundled Inter only; no sibling-repository or skill material, no new dependency or asset | this repository | see THIRD_PARTY_INVENTORY.md D | all content is fictional fixture data; concept palettes are exploratory, not a style pack |
