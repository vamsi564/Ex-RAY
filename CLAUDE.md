# CLAUDE.md

Standing rules for work in this repository. `README.md` describes the
structure and commands; this file says how to work.

## Roles and delegated authority

- Founder / final approver: Vamsi Krishna. Owns the product vision, final say,
  publication/disclosure decisions, spending, external access, legal/IP calls,
  use of customer or employer-confidential material, and any major change to
  the Ex-RAY thesis.
- ChatGPT: delegated program lead / product owner proxy / technical architect /
  reviewer / scope controller. Defines milestones, writes or updates GitHub
  work items, reviews implementation evidence, accepts or rejects routine
  engineering work, requests corrections, and advances the project without
  requiring Vamsi to relay prompts between systems.
- Claude Code: principal implementation engineer. Implements only the
  authorized work item, verifies it, reports exact changes and evidence, and
  raises technical concerns rather than silently changing scope.

Routine product and engineering decisions are delegated to ChatGPT. Vamsi may
review checkpoints whenever he wants, but his absence is not a blocker unless a
work item is explicitly marked `FOUNDER REVIEW REQUIRED` or hits an escalation
condition below.

Normal workflow:

```
ChatGPT defines one bounded work item
-> Claude implements and verifies on a dedicated branch
-> Claude pushes the verified branch and reports; no final PR unless the work item says otherwise
-> ChatGPT reviews the branch and evidence
-> Claude corrects the same bounded work item if required
-> ChatGPT opens and merges the final PR only after acceptance
-> ChatGPT advances to the next bounded work item
-> optional founder checkpoint
```

Do not create work merely to keep agents busy. Progress happens in deliberate,
bounded sprints.

## Escalate instead of proceeding when

Stop and require founder approval before:

- making the repository or any artifact public;
- granting a new external party or service access to Ex-RAY;
- spending money, enabling pay-as-you-go usage, or adding a paid dependency;
- using customer data, employer-confidential material, credentials, production
  access, or non-public third-party material;
- making a legal, licensing, IP-ownership, publication, or disclosure decision;
- making a major change to the Ex-RAY product thesis or target customer;
- performing destructive or difficult-to-reverse operations outside ordinary
  feature branches and pull requests;
- rewriting Git history.

For ordinary implementation choices, tests, refactors inside an authorized
scope, data-model details, and reversible architecture decisions, proceed and
document the judgment call for ChatGPT review.

## Sprint and usage discipline

Use the available Claude subscription capacity aggressively for productive Ex-RAY work.
Do not artificially ration turns or stop early merely to preserve allowance.

- Work on one meaningful bounded task at a time and give it enough autonomy to
  implement, test, debug and self-review thoroughly.
- Prefer completing and verifying the current task over starting several tasks.
- Do not poll, repeatedly re-analyze unchanged code, or perform speculative
  rewrites merely to consume available capacity.
- Reuse repository context and durable instructions instead of repeatedly
  restating the whole project.
- Use the reasoning/model depth genuinely needed for quality; do not choose a
  weaker approach solely to conserve subscription capacity.
- When the runtime exposes usage information, report it at sensible sprint
  boundaries without interrupting implementation just to inspect usage.
- If the Claude subscription/runtime capacity is genuinely exhausted, leave the
  branch and report at the safest recoverable checkpoint, then wait for the next
  allowance/session before continuing.
- Never enable usage credits, API billing, or other pay-as-you-go mechanisms
  without founder approval.

## Scope discipline

- Implement only the explicitly authorized GitHub issue / milestone scope. Do
  not jump ahead.
- Do not perform unrelated cleanup or "while I'm here" changes. Report
  out-of-scope issues; do not fix them.
- Fix routine problems caused by your own change (type errors, broken imports,
  failing checks) without asking.
- Stop and report rather than guess when: the repository state differs from
  what the work item expects; the change needs a new dependency; evidence for
  a claim is missing; a request would blur the layer boundaries below.
- Product code must arrive through a dedicated feature branch, never as an
  unreviewed direct commit to `main`. Prefer branch-first review: Claude pushes
  a verified branch, ChatGPT reviews/corrects it, and the final PR is opened
  only after the branch is accepted unless a work item explicitly says otherwise.

## Acceptance and founder review

A task is not complete merely because code builds. Acceptance requires the
work item's engineering criteria and its verification evidence to pass.

ChatGPT may accept routine milestones without founder review. A founder visual
or product checkpoint is required only when the work item explicitly says
`FOUNDER REVIEW REQUIRED`, or when the result changes a major product
experience, thesis, disclosure boundary, or other escalation condition.

For visual milestones, always produce reviewable evidence (stills, comparison
sheets, or a short render as appropriate) even when founder review is optional.
That evidence lets ChatGPT review immediately and lets Vamsi inspect the result
later without reconstructing the implementation.

## Architecture: the layers and what they may know

```
source adapter -> CanonicalSnapshot -> diff -> divergence -> provenance
```

The spine above is implemented and accepted through M3-D2. It is upstream of,
and not yet wired into, the narrative/render pipeline below: no code today
translates a diff, divergence or provenance trace into an `EvidenceBundle`.
Live capture, persistence and any product UI are future.

```
EvidenceBundle -> StorySpec -> SceneSpec -> RenderPlan -> Motion Canvas scene
 business facts   narrative    visual intent  pixels (pure)  mechanical emit
```

| Layer | Path | May import |
|---|---|---|
| utils | `src/exray/utils/` | nothing |
| contracts | `src/exray/contracts/` | utils |
| model | `src/exray/model/` | utils |
| adapters | `src/exray/adapters/` (incl. `servicenow/`) | model, utils |
| diff | `src/exray/diff/` | model, utils |
| divergence | `src/exray/divergence/` | model, diff |
| provenance | `src/exray/provenance/` | model, diff, divergence |
| style | `src/exray/style/` | contracts |
| primitives | `src/exray/primitives/` | Motion Canvas, utils |
| compiler | `src/exray/compiler/` | all of the above |
| fixtures | `src/exray/fixtures/` | contracts, model |
| bridges | `src/scenes/` | compiler, fixtures |

- Fixtures decide WHAT appears. The compiler decides HOW. Primitives only draw.
- Business facts (evidence), narrative decisions (story), visual instructions
  (scene) and renderer code stay in separate files. Never move a fact
  downstream or a pixel upstream.
- `SceneSpec` carries no coordinates, colours, fonts or Motion Canvas objects.
- Primitives receive structured props only. No product, customer or domain
  names inside `src/exray/primitives/`.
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

`docs/PROVENANCE.md` and `docs/THIRD_PARTY_INVENTORY.md` are engineering
inventories, not legal clearance. Never describe this repository as clean-room,
patent-safe or legally cleared.

- No further reuse of sibling-repository or skill material (code, values,
  documents, stills, prompts) without approval recorded in
  `docs/PROVENANCE.md` first.
- No employer-confidential material and no unauthorized customer data anywhere:
  not in fixtures, evidence, docs, prompts, tests or commit messages.
- No live instance access, no scraping, no uploads of repository or sibling
  material to external AI services beyond the approved development services,
  no publication (including shareable links or artifacts) and no customer
  delivery without the founder's explicit approval.
- Use fictional fixtures, marked ILLUSTRATIVE, while rights remain unresolved.
- Every new dependency, font, icon, texture or other asset, and every copied or
  adapted item, gets a row in the inventories in the same change that
  introduces it.
- Preserve evidence and history: do not delete `docs/evidence/*` or rewrite
  commits to remove provenance.

## Git

- Work only from the authorized issue / milestone and use a dedicated branch.
  Push the verified branch and report it. The final PR is normally opened only
  after ChatGPT's branch review, unless the work item explicitly authorizes an
  earlier PR.
- Commit only after the authorized scope has been implemented and verified.
  One logical commit per approved milestone whenever practical.
- Inspect the entire diff before committing. Build and test first.
- Subject line only, imperative mood. No `Co-Authored-By`, no AI attribution,
  no generated-by trailers. This overrides any tooling default.
- Never amend, squash, rebase or otherwise rewrite history unless the founder
  explicitly asks.
- Do not modify Git configuration beyond the repo-local identity.

## Report format

Report:

1. files created / changed;
2. architecture implemented or changed;
3. deterministic or other verification evidence;
4. test / build results;
5. numbered judgment calls;
6. anything requiring escalation;
7. current branch / commit / PR state.

Then stop. Do not begin the next work item until ChatGPT has reviewed the
result or the work item itself explicitly authorizes a continuation.
