# Ex-RAY Visual Compiler

Deterministic pipeline from evidence to a Motion Canvas render:

```
EvidenceBundle  ->  StorySpec  ->  SceneSpec  ->  RenderPlan  ->  Motion Canvas scene  ->  frames
 (business facts)  (narrative)   (visual intent)  (pixels, pure)   (mechanical emit)
```

Milestone 1 is a vertical slice: static fixtures, one scene type
(`architecture-change`), four primitives, a seeded decision engine, and tests.
No LLM, no ServiceNow API, no database, no agent framework.

## Layout

| Path | Layer | May import |
|---|---|---|
| `src/exray/utils/` | deterministic seed engine, hashing, stable JSON | nothing |
| `src/exray/contracts/` | `EvidenceBundle`, `StorySpec`, `SceneSpec`, `RenderSpec` | utils |
| `src/exray/style/` | versioned style packs (`stone-light@1`) | contracts |
| `src/exray/primitives/` | `ArchitectureNode`, `Connector`, `Label`, `ChangeIndicator` (structured props only) | Motion Canvas |
| `src/exray/compiler/` | `sceneBuilder` (story -> scenes), `renderPlan` (scenes -> plans, pure), `sceneCompiler` (plans -> Motion Canvas) | all of the above |
| `src/exray/fixtures/` | sample evidence, story and render specs (prototype fiction) | contracts |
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

## Render verification harness (`scripts/harness/`)

Repository-local, written against the public puppeteer-core API and Motion Canvas's own exporter:

- Opens the Motion Canvas editor for the `src/smoke.ts` project in headless system Chrome
  (`--disable-gpu`, device scale 1, fresh profile) and clicks its render control
  (`button#render`, isolated in `editorAdapter.mjs`).
- Network: Chrome request interception on the capture page aborts every non-local request
  before it leaves the browser (cache off, service workers bypassed). Not an OS firewall.
- Fonts: `neutral@1` uses only the alias `ExrayInter`, registered by `src/fonts.css` from the
  bundled Inter 4.1 (`public/fonts/inter`, OFL 1.1). The gate verifies the asset hash on disk and
  the loaded FontFace entries (400/600/700) in the page before export; a missing asset or a
  missing registration is a hard error.
- Frames: native PNG image-sequence export. Expected IDs derive from the explicit range in
  `src/smoke.meta` and the exporter convention: `from = ceil(range[0]*fps)`,
  `to = min(duration*fps, ceil(range[1]*fps))` inclusive, files `<frame padded to 6>.png`.
  Every expected frame must exist, be a complete 1920x1080 PNG, and nothing extra may be present.
- Manifest per run: fixture and plan fingerprints, seed, git HEAD plus dirty flag, a source digest
  of the working tree (excluding output and evidence), lockfile hash, font hashes, browser and
  tool versions, OS, render settings, frame-ID range and every frame's SHA-256.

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
- `stone-light@1` still names system fonts; only `neutral@1` is gated for reproducible rendering.
- The harness renders one registered scene at a time (`scripts/harness/scenes.mjs`).

## Provenance

`docs/PROVENANCE.md` records where every piece of material came from and what is unresolved; `docs/THIRD_PARTY_INVENTORY.md` lists dependencies, fonts and tools with licences. Both are engineering inventories, not legal clearance.
