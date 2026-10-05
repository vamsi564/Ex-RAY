# M3-B2 evidence: source -> canonical visual inspection (2026-10-05)

**Diagnostic review evidence, not customer-facing UI.** All source rows are invented fixture data,
marked ILLUSTRATIVE / PROTOTYPE FICTION on the stills. FOUNDER REVIEW REQUIRED after technical review.

## What it proves

Given the fictional ServiceNow-shaped rows, the real M3-B1 adapter run through the shared executor
produces these vendor-neutral entities, relationships and provenance anchors. The canonical side of
the board is **not** a second authored graph: `scripts/diagnostics/m3b2/build.ts` calls
`executeAdapter(serviceNowSchemaAdapter, serviceNowSchemaFixture, serviceNowSchemaContextFixture)`,
`viewModel.ts` copies entities, relationships, anchors and the fingerprint out of that result, and
`render.ts` only lays them out. `tests/m3b2-inspection.test.ts` protects this: the view model equals the
snapshot, a changed input changes the board, the harness sources hold no fixture facts, and a
dangling anchor is shown as UNRESOLVED.

## Stills

| File | What | sha256 |
|---|---|---|
| `m3-b2-overview.png` | 1920x1080 board: source rows, adapter seam, CanonicalSnapshot graph, relationship ledger, fingerprint | `08f490b96ab1bf7748b252570fbb7337eab9eac7f912579dcb11b72c1dfefe55` |
| `m3-b2-detail.png` | 1920x1080 provenance trace: one table, one field and the `extends` relationship back to full native `sys_id`s | `ef6fb42732cc55ddd440464984af8512db27cb386e90cbcebdca13ad4f2ee20c` |
| `manifest.json` | fingerprint, hashes, Chrome version/flags, font lock, network-block count | n/a |

## Exact inputs

- Source fixture: `serviceNowSchemaFixture` and `serviceNowSchemaContextFixture` in
  `src/exray/adapters/servicenow/fixture.ts` (2 `sys_db_object` rows, 4 `sys_dictionary` rows, one of
  them with an empty `element` that yields no canonical fact; the board shows that row in orange).
- Snapshot id `snap-fictional-sn-001`, schema `exray-canonical-snapshot@1`.
- Snapshot fingerprint shown: **`28922661`** (5 entities, 4 relationships).

## Regenerate

```
npm ci
npm run inspect:m3-b2
```

Requires a system Chrome (`CHROME_PATH`, else `/usr/bin/google-chrome` or `/usr/bin/chromium` on
Linux). The script bundles the harness with esbuild, renders each page in headless Chrome with external
requests blocked and the bundled Inter font verified against its lock file, and writes the stills and
`manifest.json`.

## Determinism

- Each page is rendered twice in one run and the script fails unless the PNG bytes are identical.
- Two separate runs produced identical sha256 values (the table above).
- The HTML input hashes are in `manifest.json` (`htmlSha256`).
- Limitation: pixel identity is shown for the same machine, Chrome build (`Chrome/154.0.8037.57`,
  software rasterisation) and font. The snapshot/view-model/HTML level is deterministic independent of
  Chrome and is covered by the tests. Hashes recorded on a different Chrome build or OS may differ.

## Scope notes

Diagnostic harness under `scripts/diagnostics/`; no `src/` layer, dependency or version changed, and
M2-A evidence is untouched. No live capture, no network access, no EvidenceBundle translation.
