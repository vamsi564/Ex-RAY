# Ex-RAY Visual Compiler

Two deterministic layers. The upstream data spine is implemented and accepted through
M3-D2 and is independent of any narrative or rendering code:

```
source adapter -> CanonicalSnapshot -> diff -> divergence -> provenance
```

It is not yet wired into the pipeline below (nothing translates a diff, divergence or
trace into an `EvidenceBundle`). Not implemented: live capture, web UI, AI, risk scoring,
rename detection, persistence, upgrade collision, production customer workflows.

The narrative/render pipeline, from evidence to a Motion Canvas render:

```
EvidenceBundle  ->  StorySpec  ->  SceneSpec  ->  RenderPlan  ->  Motion Canvas scene  ->  frames
 (business facts)  (narrative)   (visual intent)  (pixels, pure)   (mechanical emit)
```

The render side began as a vertical slice (Milestone 1): static fixtures, one scene type
(`architecture-change`), four primitives, a seeded decision engine, and tests.
No LLM, no ServiceNow API, no database, no agent framework. Diagnostic inspection
harnesses for the spine (M3-C2, M3-D2; not production UI) live in `scripts/diagnostics/`.

## Layout

| Path | Layer | May import |
|---|---|---|
| `src/exray/utils/` | deterministic seed engine, hashing, stable JSON | nothing |
| `src/exray/contracts/` | `EvidenceBundle`, `StorySpec`, `SceneSpec`, `RenderSpec` | utils |
| `src/exray/model/` | vendor-neutral `CanonicalSnapshot`, normalization, fingerprint (upstream of `EvidenceBundle`) | utils |
| `src/exray/adapters/` | pure source-adapter boundary: adapter contract, shared executor, one fictional adapter (capture/I/O is future and lives outside) | model, utils |
| `src/exray/adapters/servicenow/` | source-specific sublayer of adapters (M3-B1): offline, caller-supplied `sys_db_object` + `sys_dictionary` rows -> canonical graph draft; no transport; fixture is prototype fiction | model, adapters (parent types), utils |
| `src/exray/diff/` | vendor-neutral deterministic `CanonicalSnapshot` diff (M3-C1, `exray-canonical-diff@1`): added/removed/modified by canonical id; no rename detection | model, utils |
| `src/exray/divergence/` | reference-vs-observed divergence (M3-C3, `exray-canonical-divergence@1`), derived mechanically from `diffSnapshots` | model, diff |
| `src/exray/provenance/` | provenance trace (M3-D1, `exray-provenance-trace@1`): links a fact to the source refs it already carries; evidence linkage, not causality | model, diff, divergence |
| `src/exray/style/` | versioned style packs (`stone-light@1`) | contracts |
| `src/exray/primitives/` | `ArchitectureNode`, `Connector`, `Label`, `ChangeIndicator` (structured props only) | Motion Canvas |
| `src/exray/compiler/` | `sceneBuilder` (story -> scenes), `renderPlan` (scenes -> plans, pure), `sceneCompiler` (plans -> Motion Canvas) | all of the above |
| `src/exray/fixtures/` | sample evidence, story and render specs (prototype fiction) | contracts, model |
| `src/scenes/` | thin Motion Canvas bridges; no architecture data lives here | compiler, fixtures |

Rules that keep the layers honest:

- Fixtures decide **what** appears. The compiler decides **how**. Primitives only draw.
- `SceneSpec` carries no coordinates, colours or fonts (a test enforces this).
- Every variable visual decision draws from the seeded `Rng`; the rendering path never
  uses platform randomness (a test greps for it).
- The effective seed is derived from `customerId`, `storyId`, `snapshotId`,
  `styleVersion` and `variant`. `RenderSpec.seed` is always produced by
  `createRenderSpec()`; a hand-edited seed is rejected.
- A style pack lists its **variation envelope** (jitter, timing offsets, pulse count
  and scale). Changing `variant` can only move values inside that envelope; it cannot
  change topology, order, colours or durations (a test checks this).
- Each element's decisions come from `rng.fork(elementId)`, so adding an element does
  not reshuffle the others.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Motion Canvas editor on port 9000 (scenes `exray-sample-a`, `exray-sample-b`) |
| `npm run typecheck` | `tsc` (strict) |
| `npm test` | determinism, variant, fixture-change, guard and no-randomness tests (Node test runner, bundled with esbuild from Vite's dependencies) |
| `npm run build` | `tsc && vite build` |
| `npm run check` | typecheck + tests |
| `npm run preflight` | can puppeteer-core drive the system Chrome and export PNG? Prints path, version, flags |
| `npm run render -- smoke-a` | render one registered scene headlessly into `output/harness/<run>/` with a manifest |
| `npm run verify:render` | preflight, two fresh renders, frame-by-frame comparison, negative tests (missing frame, missing font asset, missing font registration, network blocker) |
| `node scripts/harness/verify.mjs --scene editorial-1 --skip-negative --port 9320` | pair verification of another registered scene (negative tests stay with smoke-a) |
| `node scripts/harness/compareVariants.mjs --a editorial-1 --b editorial-2 --manifest-a ... --manifest-b ...` | semantic projection equality across variants, texture difference, frame-hash difference |
| `node scripts/harness/reviewBundle.mjs --out docs/evidence/<m> --a1 ... --a2 ... --b1 ... --b2 ...` | keyframes, labelled sheets, A/B comparison and pixel diff, manifests, summaries, README and review ZIP from finished run folders |

## Render verification harness (`scripts/harness/`)

Repository-local, written against the public puppeteer-core API and Motion Canvas's own exporter:

- Opens the Motion Canvas editor for the `src/smoke.ts` project in headless system Chrome
  (`--disable-gpu`, device scale 1, fresh profile) and clicks its render control
  (`button#render`, isolated in `editorAdapter.mjs`).
- Network: Chrome request interception on the capture page aborts every non-local request
  before it leaves the browser (cache off, service workers bypassed). Not an OS firewall.
- Fonts: `neutral@1` and `editorial-light@1` use only the alias `ExrayInter`, registered from the
  bundled Inter 4.1 bytes by `src/fonts.ts` (`public/fonts/inter`, OFL 1.1) and kept in use by
  `src/fonts.css`. The gate verifies the asset hash on disk, the loaded FontFace entries
  (400/600/700), a canvas text-metrics signature before and after the export, and a 100 ms
  in-export trace; a missing asset, a missing registration or any mid-render substitution is a
  hard error.
- Frames: native PNG image-sequence export. Expected IDs derive from the explicit range in
  `src/smoke.meta` and the exporter convention: `from = ceil(range[0]*fps)`,
  `to = min(duration*fps, ceil(range[1]*fps))` inclusive, files `<frame padded to 6>.png`.
  Every expected frame must exist, be a complete 1920x1080 PNG, and nothing extra may be present.
- Run verifications one at a time. The negative tests of `verify:render` temporarily rename the
  font asset and empty `src/fonts.ts`; a concurrent render would see a hot update and a missing
  font. A lock file (`output/harness/.font-mutation.lock`) makes `render.mjs` refuse to start
  while those tests run.
- Manifest per run: fixture and plan fingerprints, seed, git HEAD plus dirty flag, a source digest
  of the working tree (excluding output and evidence), lockfile hash, font hashes, browser and
  tool versions, OS, render settings, frame-ID range and every frame's SHA-256.

## Phased stories and the editorial treatment (M2-A)

- Beats that share a `scene` key become the phases of one scene: `establish`, `follow`
  (one traveller along a single directed chain of relationships), `reveal-change`
  (ring, MODIFIED badge and an attribute `before -> after` row) and `return-to-context`
  (unchanged elements settle to a context level; no closing fade). A beat without a key is
  a scene of its own, exactly as in Milestone 1.
- `editorial-light@1` (`src/exray/style/packs/editorialLight.ts`): warm near-white, near-black
  type at 34 px node titles, slate structure, one indigo change accent, fixed camera, no
  shadows, semantic jitter set to zero, and a `stipple-field/1` texture with two envelopes
  (`open`, `peripheral`) mapped explicitly from variants `1` and `2`.
- The texture is planned once per plan as an explicit point list in `RenderPlan.texture`
  (algorithm id, envelope, resolved parameters, decisions) from the `texture` rng fork; the
  `StippleField` primitive only draws that list and is cached by Motion Canvas.
- Registered scenes: `editorial-1`, `editorial-2` (projects `src/editorial-1.ts`,
  `src/editorial-2.ts`). Preview: `npm start`, then open `http://localhost:9000/editorial-1`.

## Changing the film

Edit `src/exray/fixtures/`:

- add entities, relationships and changes to the `EvidenceBundle`;
- list which of them a beat includes, and the beat statement, in the `StorySpec`;
- pick a style pack, version and variant in the `RenderSpec`.

Nothing under `src/exray/compiler`, `src/exray/primitives` or `src/scenes` needs to change.

## Known limits of this slice

- One scene type, one beat per fixture story, one bridge file per scene (Motion Canvas loads one scene per module).
- Single-row flow layout; the planner compresses the node gap to the style minimum and then reports overflow.
- Change indicators target nodes only; relationship changes are a later milestone.
- No author attribution overlay; add it as a screen-space label when wanted.
- `stone-light@1` still names system fonts; `neutral@1` and `editorial-light@1` use the bundled alias only.
- The `node.shadowColor/shadowBlur/shadowOffsetY` fields of the Milestone 1 packs are not forwarded to the node primitive (it keeps its built-in shadow); packs that need an explicit shadow use the optional `node.shadow`. Left as is so baseline renders stay byte-identical.
- Texture variants are judged at 1920x1080; at half size the stipple is faint by design.
- The harness renders one registered scene at a time (`scripts/harness/scenes.mjs`).

## Provenance

`docs/PROVENANCE.md` records where every piece of material came from and what is unresolved; `docs/THIRD_PARTY_INVENTORY.md` lists dependencies, fonts and tools with licences. Both are engineering inventories, not legal clearance.
