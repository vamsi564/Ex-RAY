# Decisions

Owns durable and open decisions. Only already-approved decisions are listed as decided.
Sources: [CLAUDE.md](../../CLAUDE.md), issue EX-RAY-GOV-001 ("GOV-001"), and delegated PM continuity review in PR #5.

## Decided

| Id | Decision | Date | Source |
|---|---|---|---|
| D-01 | Pipeline is `EvidenceBundle -> StorySpec -> SceneSpec -> RenderPlan -> Motion Canvas`, with strict layer boundaries. | 2026-10-03 (M1) | CLAUDE.md |
| D-02 | Rendering is deterministic: seeded `Rng`, no platform randomness; style changes are new style-pack versions. | 2026-10-03 | CLAUDE.md |
| D-03 | `editorial-light@1`, stipple variants, render harness and M2-A evidence are accepted. | 2026-10-05 | GOV-001 |
| D-04 | Ex-RAY is vendor-neutral; vendor presentation is a profile/skin only. | 2026-10-05 | GOV-001 |
| D-05 | The deterministic core is AI-provider independent; AI is optional via a BYOAI layer. | 2026-10-05 | GOV-001 |
| D-06 | Initial intelligence sequence: release evolution, customer divergence, upgrade collision. | 2026-10-05 | GOV-001 |
| D-07 | The MVP stays narrow (see REQUIREMENTS.md); the old broad M2 wishlist is not reopened. | 2026-10-05 | GOV-001 |
| D-08 | This private repository is the product source of truth. | 2026-10-05 | GOV-001 |
| D-09 | Routine decisions are delegated to ChatGPT; founder escalation conditions are in CLAUDE.md. | 2026-10-05 | CLAUDE.md |
| D-10 | Provenance documents are engineering inventories, never legal clearance. | 2026-10-03 | CLAUDE.md |
| D-11 | ServiceNow is the first bounded implementation source/platform for MVP 0.1; the canonical model and Ex-RAY core remain vendor-neutral. | 2026-10-05 | Delegated PM continuity review (PR #5) |
| D-12 | M2-A is sufficient visual-narrative foundation; the next product milestone is the canonical enterprise model/graph. | 2026-10-05 | Delegated PM continuity review (PR #5) |
| D-13 | Canonical model is a vendor-neutral, versioned graph snapshot (`src/exray/model/`): open canonical `kind` slugs, native types/ids only in source references, deterministic normalization, non-cryptographic fingerprint. Source refs are an unordered set (sorted); attribute arrays keep caller order. Independent of `EvidenceBundle`. | 2026-10-05 | M3-A (#6) |

## Open

| Id | Question |
|---|---|
| O-02 | Canonical model storage/persistence (representation decided: D-13). |
| O-03 | Web application stack. |
| O-04 | BYOAI gateway scope and supported providers. |
| O-05 | Detailed personas and the first target customer. |
| O-06 | Licensing, IP ownership and publication posture (founder decision). |
