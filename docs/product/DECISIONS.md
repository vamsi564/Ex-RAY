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
| D-13 | Canonical model is a vendor-neutral, versioned `CanonicalSnapshot` (entities, relationships, source refs; open string kinds; native types only as data) with pure deterministic normalization and fingerprint in `src/exray/model/`, independent of `EvidenceBundle`. Arrays keep caller order, including `sources`. | 2026-10-05 | M3-A (issue #6) |
| D-14 | Source capture/I/O is separate from pure deterministic adapter mapping. Adapters map already-captured input to a canonical graph draft only; the shared executor in `src/exray/adapters/` owns the canonical envelope (schema, snapshot id, scope id, capture time, source id), then normalizes and fingerprints. Native types/ids appear only as `SourceRef` data. | 2026-10-05 | M3-B (issue #17) |
| D-15 | Concrete offline ServiceNow schema adapter (`serviceNowSchemaAdapter`, sourceId `servicenow`, run via the shared executor). Input is already-captured `sys_db_object` + `sys_dictionary` rows only. Maps `table`/`field` entities and `contains-field`/`extends` relationships; ids are `servicenow:<kind>:<native names>` (MVP 0.1); cross-source entity resolution/identity matching is FUTURE and not claimed. Empty/blank `element` rows are validated for their owning table, then skipped. Unresolved owner tables, unresolved non-empty `super_class`, duplicates and id collisions fail explicitly. Evidence boundary: public ServiceNow docs support `sys_db_object` as one record per table, `sys_dictionary` defining tables/fields ([doc](https://www.servicenow.com/docs/r/platform-administration/table-administration-and-data-management/c_DataDictionaryTables.html)), table inheritance via Extends table / `super_class` ([doc](https://www.servicenow.com/docs/r/yokohama/application-development/servicenow-studio-classic/tips-production-deployment.html)), and Table API reference values carrying a sys_id ([doc](https://www.servicenow.com/docs/r/xanadu/api-reference/rest-apis/c_TableAPI.html)). The exact raw `name` / `element` input shapes and the empty-element treatment are adapter assumptions, not live-verified; revalidate before live capture. Live transport/API/auth, reference-field semantics and broader discovery remain future. | 2026-10-05 | M3-B1 (issue #14) |
| D-16 | M3-B2 (source-to-canonical inspection) and M3-B2R (three visual-language concepts) are accepted. The founder-selected visual direction is **Ex-RAY original, grounded**, adopted as a starting visual grammar, not a fixed template. No generalized theme engine yet; persona-specific views, commercial entitlements, BYOAI/JEV and theme/profile implementation stay future/product-strategy concerns until earned. | 2026-10-05 | M3-B2/M3-B2R, founder selection |
| D-17 | Deterministic canonical diff (`diffSnapshots` in `src/exray/diff/`, schema `exray-canonical-diff@1`; depends on model/utils only, vendor-neutral). Both snapshots pass the canonical normalization boundary; inputs are not mutated. Facts match by canonical `id` only (no rename/fuzzy/cross-source matching; an id change is remove + add). Entity modified only on `kind`, `name`, `description`, `attributes`; relationship modified only on `kind`, `from`, `to`, `attributes`; `changedFields` follow that order. Added/removed/modified are ordered by id; modifications carry full normalized `before`/`after`. Source refs are preserved on returned facts, but **source/provenance-only changes are NOT structural modifications**; provenance-only delta classification is FUTURE work. Snapshot metadata differences create no graph changes; before/after snapshot id + fingerprint identify the compared snapshots. Callers own id compatibility (scope/source need not match). No impact/risk/severity concepts. | 2026-10-05 | M3-C1 (issue #22) |
| D-18 | M3-C2 canonical-diff inspection is a diagnostic harness (`scripts/diagnostics/m3c2/`), not an `EvidenceBundle` translation and not production UI. A view model derives only from two `CanonicalSnapshot` values and the real `diffSnapshots` result. Change state comes solely from diff collection membership: `added`/`removed` from the added/removed collections, `modified` from the modified collections with the real `changedFields`; everything else in the target snapshot is quiet `unchanged` context. Encoding is deterministic and never colour-only: added = `+` teal solid, removed = `−` clay dashed, modified = `Δ` violet aperture brackets, unchanged = quiet outline. Provenance anchors are read from the canonical facts; the detail view states that provenance-only differences are not structural changes (D-17). Nothing infers rename, impact, severity, confidence, collision or risk. | 2026-10-05 | M3-C2 (issue #24) |

## Open

| Id | Question |
|---|---|
| O-02 | Canonical model storage/persistence (representation decided in D-13). |
| O-03 | Web application stack. |
| O-04 | BYOAI gateway scope and supported providers. |
| O-05 | Detailed personas and the first target customer. |
| O-06 | Licensing, IP ownership and publication posture (founder decision). |
