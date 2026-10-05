# M3-C2 evidence: canonical diff visual inspection

**Diagnostic review evidence, not customer-facing UI. All data is fictional (ILLUSTRATIVE / PROTOTYPE FICTION).**
The input comes from the prototype `fictionalAdapter` fixture plus a bounded edit set,
not from any real system.

## What the stills prove

Two canonical snapshots are produced through the real generic executor
(`executeAdapter(fictionalAdapter, ...)`), compared by the real `diffSnapshots`
(`exray-canonical-diff@1`), and rendered in the accepted "Ex-RAY original, grounded" visual grammar
(D-16). A small view model derived from the two snapshots and the diff drives the pages; the
renderer holds no change facts of its own, and `EvidenceBundle` is not involved.

| | snapshot id | fingerprint |
|---|---|---|
| baseline | `m3c2-baseline` | `53a41bab` |
| target | `m3c2-target` | `17b01ad7` |

Entities: +1 / −0 / Δ1 / 2 unchanged. Relationships: +1 / −1 / Δ0 / 1 unchanged.

| File | sha256 |
|---|---|
| `m3-c2-overview.png` | `60097fb2a492caf602e8e44cdb9262606443666f4d60ab1e480a265987e5128d` |
| `m3-c2-detail.png` | `85f497faddc872f77ac57a17ece2cc17c2371076796cbe8abf971694476c3de0` |
| `diff.json` | `de7aaa02ae3aa7096ba788aca6b598c25dd30539c2fd6b9c9d9f1260d27c894b` |
| `view-model.json` | `740735ad3262178d7dffb7875e3f48860856c54f825b5d873d746ea149cc436b` |

- **Change overview** (`m3-c2-overview.png`): baseline/target ids and fingerprints, the canonical
  structure in context, added / removed / modified / unchanged facts, counts, and the source
  anchor of each entity (the beam from an entity to its source ref).
- **Change detail** (`m3-c2-detail.png`): the modified entity's semantic fields before/after
  (from `changedFields`; per-key breakdown for `attributes`), the relationships touching it, and
  the provenance anchors of both facts. It states that provenance-only differences are not
  structural changes in M3-C1.

## Visual encoding (deterministic)

State comes only from the diff collections; colour is never the only channel.

| State | Source | Glyph | Treatment |
|---|---|---|---|
| added | `diff.{entities,relationships}.added` | `+` teal | solid outline / solid line |
| removed | `diff.{entities,relationships}.removed` | `−` clay | dashed outline / dashed line |
| modified | `diff.entities.modified` (+ `changedFields`) | `Δ` violet | aperture corner brackets |
| unchanged | present in the target and in no collection | none | quiet outline |

No rename, impact, severity, confidence, collision or risk is inferred or shown.

## Reproduce

```
npm run evidence:m3-c2
```

The script builds the scenario twice, renders each still twice, and fails on any byte
mismatch. It requires Chrome (`CHROME_PATH`, or a standard Linux/macOS location).

## Limitations

- Byte-identical PNGs are verified for repeated renders on one machine with the recorded
  Chrome (Chrome/154.0.8037.57) and the bundled Inter font. Other Chrome versions, operating
  systems or rasterisers may produce different pixels for the same HTML.
- The HTML and view-model hashes are the machine-independent determinism evidence.
- Layout is sized for the small fictional graph; it is not a general graph layout.
- Provenance-only classification, rename detection and impact analysis are future work.
