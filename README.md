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

## Provenance

`docs/PROVENANCE.md` records where every piece of material came from and what is unresolved; `docs/THIRD_PARTY_INVENTORY.md` lists dependencies, fonts and tools with licences. Both are engineering inventories, not legal clearance.
