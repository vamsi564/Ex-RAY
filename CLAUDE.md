# CLAUDE.md

Standing rules for work in this repository. `README.md` describes the
structure and commands; this file says how to work.

## Roles

- Product Owner: Vamsi Krishna. Owns intent, milestone acceptance, priorities
  and final visual judgment.
- ChatGPT: PM / technical architect / reviewer / scope controller. Writes the
  milestone prompts.
- Claude Code: implementation engineer. Implements only the authorized
  milestone scope, verifies, reports exact changes and evidence.

Workflow: define narrowly -> implement -> human visual review -> correct ->
verify -> commit (only when told) -> handoff -> next milestone.

A milestone is not complete because the code builds. The Product Owner must
approve the actual visual communication.

## Scope discipline

- Implement only the explicitly approved milestone scope. Do not jump ahead.
- Do not perform unrelated cleanup or "while I'm here" changes. Report
  out-of-scope issues; do not fix them.
- Fix routine problems caused by your own change (type errors, broken
  imports, failing checks) without asking.
- Stop and report rather than guess when: the repository state differs from
  what the prompt expects; the change needs a new dependency; evidence for a
  claim is missing; a request would blur the layer boundaries below.

## Architecture: the layers and what they may know

```
EvidenceBundle -> StorySpec -> SceneSpec -> RenderPlan -> Motion Canvas scene
 business facts   narrative    visual intent  pixels (pure)  mechanical emit
```

| Layer | Path | May import |
|---|---|---|
| utils | `src/exray/utils/` | nothing |
| contracts | `src/exray/contracts/` | utils, grammar |
| grammar | `src/exray/grammar/` | nothing |
| style | `src/exray/style/` | contracts, grammar |
| primitives | `src/exray/primitives/` | Motion Canvas, utils |
| compiler | `src/exray/compiler/` | all of the above |
| fixtures | `src/exray/fixtures/` | contracts |
| bridges | `src/scenes/` | compiler, fixtures |

- Fixtures decide WHAT appears. The compiler decides HOW. Primitives only draw.
- Business facts (evidence), narrative decisions (story), visual instructions
  (scene) and renderer code stay in separate files. Never move a fact
  downstream or a pixel upstream.
- `SceneSpec` carries no coordinates, colours, fonts or Motion Canvas objects.
- Primitives receive structured props only. No product, customer or domain
  names inside `src/exray/primitives/` or `src/exray/grammar/`.
- `src/scenes/` files are thin bridges; architecture data never lives there.
- Aesthetic constants live in a versioned style pack under `src/exray/style/`,
  not scattered through compiler or primitive code.

## Determinism rules

- The rendering path never uses platform randomness: no `Math.random`,
  `Date.now`, `new Date()`, `crypto.getRandomValues`, or Motion Canvas
  `useRandom`. A test greps for them.
- Every variable visual decision draws from the seeded `Rng` in
  `src/exray/utils/seed.ts`, forked per element id, and is recorded in
  `RenderPlan.decisions`.
- The effective seed derives only from `customerId`, `storyId`, `snapshotId`,
  `styleVersion` and `variant`. `RenderSpec.seed` is produced by
  `createRenderSpec()`; there is no raw seed override and none may be added.
- A style change that alters output is a new style pack version, never a
  silent edit under the same version.
- Changing `variant` may only move values inside the style pack's explicit
  variation envelope. It must never change topology, order, facts, durations
  or semantic treatments.

## Evidence rules

- Classify every claim: fact (documented or approved), fiction (prototype
  data, must be marked ILLUSTRATIVE) or inference (must be labelled). The
  scene builder adds the marker from `EvidenceBundle.metadata.evidenceClass`.
- Never invent undocumented ServiceNow internals or product behaviour. If a
  needed relationship is unsupported, say so and design around it.
- Fixtures in this repository are fiction unless their metadata says otherwise.

## Dependency and repository discipline

- Do not add a dependency unless the current milestone genuinely needs it;
  justify it in the report. Tool versions are not changed as a side effect.
- Do not import code across repository boundaries. The sibling Motion Canvas
  repositories and the explainer-film skill kit are reference material only;
  values may be copied with a comment, modules may not be imported.
- Do not modify sibling repositories.
- Scene `.meta` files are committed. The editor re-saves them; compare bytes
  before committing and do not commit mtime noise.

## Verification before any report

- `npm run check` (strict `tsc` + tests) and `npm run build`.
- For visual work: render frames through the capture harness, look at them,
  and prove determinism with hashes (same RenderSpec -> identical bytes;
  variant change -> differences only inside the envelope). Save stills under
  `docs/evidence/<milestone>/`.
- Report failures as failures. Say what could not be verified.

## Provenance and rights safeguards

`docs/PROVENANCE.md` and `docs/THIRD_PARTY_INVENTORY.md` are engineering inventories,
not legal clearance. Never describe this repository as clean-room, patent-safe or legally
cleared.

- No further reuse of sibling-repository or skill material (code, values, documents,
  stills, prompts) without approval recorded in `docs/PROVENANCE.md` first.
- No employer-confidential material and no unauthorized customer data anywhere: not in
  fixtures, evidence, docs, prompts, tests or commit messages.
- No live instance access, no scraping, no uploads of repository or sibling material to
  external AI services beyond the approved Claude Code session, no publication (including
  shareable links or artifacts) and no customer delivery without the Product Owner's
  explicit approval.
- Use fictional fixtures, marked ILLUSTRATIVE, while rights remain unresolved.
- Every new dependency, font, icon, texture or other asset, and every copied or adapted
  item, gets a row in the inventories in the same change that introduces it.
- Preserve evidence and history: do not delete `docs/evidence/*` or rewrite commits to
  remove provenance.

## Git

- Commit only when the milestone prompt authorizes it. One logical commit per
  approved milestone.
- Inspect the entire diff before committing. Build and test first.
- Subject line only, imperative mood. No `Co-Authored-By`, no AI attribution,
  no generated-by trailers. This overrides any tooling default.
- Never amend, squash, rebase or otherwise rewrite history unless the Product
  Owner explicitly asks.
- Do not modify git configuration beyond the repo-local identity.

## Report format

Files created/changed; architecture implemented or changed; deterministic
evidence (seeds, fingerprints, frame hashes, stills); test/build results;
numbered judgment calls; anything requiring a decision. Then stop.
