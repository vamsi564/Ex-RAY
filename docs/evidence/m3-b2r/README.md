# M3-B2R evidence: three visual-language concepts (2026-10-05)

**Exploration for founder review, not a decision.** FOUNDER REVIEW REQUIRED. Diagnostic review
artifacts, not customer-facing UI. All source rows are invented fixture data, marked
ILLUSTRATIVE / PROTOTYPE FICTION on every still.

The technical M3-B2 baseline (`2c7b61b`, evidence in `docs/evidence/m3-b2/`) is untouched; its two
stills regenerate byte-identically (hashes unchanged in `docs/evidence/m3-b2/manifest.json`).

## Same truth, three treatments

`scripts/diagnostics/m3b2/concepts.ts` renders the **same** `InspectionViewModel`, which is copied from
`executeAdapter(serviceNowSchemaAdapter, ...)` output (5 entities, 4 relationships, fingerprint
`28922661`). No fact is authored in the renderer; tests prove a changed input appears in all three.

| Still | Idea | sha256 |
|---|---|---|
| `m3-b2r-atlas.png` | **Canonical Atlas.** One plate. Tables are bodies; a table's fields sit on its boundary ring, so containment is geometry, not a line. `extends` is the one drawn axis. Anchors are marginalia beside each name. | `806f85d1433d49d838c23b9b5f5a78af0576b2ce7067ce480f35eb30711d01e5` |
| `m3-b2r-cartography.png` | **Evidence Cartography.** A cross-section: supplied rows form the bedrock, canonical facts sit in higher strata, and a vertical leader joins each fact to the row it came from. A row that yields nothing ends in a hollow tick with no leader. | `181111937d5f1a6db1b7c8461366d8457687039b9dd0ebc65ff5dcef8cf7681e` |
| `m3-b2r-exray.png` | **Ex-RAY (original, grounded).** Seen through: raw rows run quietly down the left; an aperture shows the canonical structure at the same height as its source row, the beam being the provenance. Containment is indentation; `extends` is a bracket. | `b7dfd470ee845473715c750d3ef243d16a0ed4448e1641cdef4a786eb69c7c82` |
| `m3-b2r-comparison.png` | Side-by-side review sheet (downscaled; full stills are the record). | `ab8343a64ccc7ceeab73c597a13e1c7e2b9064ed1fbbbb6828369530034ff350` |
| `manifest.json` | fingerprint, per-still sha256 and HTML sha256, Chrome version/flags | n/a |

All are 1920x1080 PNG. Fingerprint, snapshot id and the ILLUSTRATIVE marker appear on every still.

## Deliberately avoided

Three-column pipeline boards, card grids, drop shadows, gradients, glow/neon, 3D, and decoration
without meaning. Every strata band, ring, leader, indent and bracket encodes a relationship or a
provenance link. The only colour with a fixed meaning across all three is amber for "accepted but
yields no canonical fact" and for the ILLUSTRATIVE marker.

## Judgment calls (for ChatGPT review)

1. The baseline overview/detail renderer (`render.ts`) is kept, not replaced, so the M3-B2 evidence
   still reproduces; the concepts are added alongside in `concepts.ts`.
2. Concept palettes are new, restrained and local to this diagnostic file; no style-pack version was
   created because this is not production rendering. A chosen direction would need a proper style pack.
3. Display ordering (rows grouped under their table, tables parent-first) is a layout choice; it is
   derived from the relationships, not authored.
4. Only the fixture's two tables and four dictionary rows exist, so how each concept scales to dozens
   of entities is **not demonstrated** here. The Atlas and Cartography would need clustering rules;
   Ex-RAY would need paging or scrolling of rows. Flagged as the main open question per concept.
5. Fonts: bundled Inter only (already inventoried); no typography exploration beyond weight and size.

## Regenerate and determinism

```
npm ci
npm run inspect:m3-b2
```

Each still is rendered twice in one run and the script fails unless the bytes match; two separate runs
produced identical hashes (table above). Pixel identity holds for the same machine, Chrome build and
font; the HTML/view-model level is deterministic independent of Chrome and is covered by tests.
No live capture, no diff engine, no network access.
