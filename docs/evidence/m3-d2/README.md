# M3-D2 evidence: provenance-aware change inspection

**Diagnostic review evidence, not customer-facing UI. All data is fictional (ILLUSTRATIVE / PROTOTYPE FICTION).**
The input comes from the prototype `fictionalAdapter` fixture plus a bounded edit set,
not from any real system.

## What the stills prove

Two canonical snapshots are produced through the real generic executor
(`executeAdapter(fictionalAdapter, ...)`), compared by the real `divergeSnapshots`
(`exray-canonical-divergence@1`), and each subject fact is traced by the real
`traceDivergenceFact` (`exray-provenance-trace@1`). A small view model derived from those
results drives the pages, in the accepted "Ex-RAY original, grounded" grammar (D-16). The view
model cross-checks the trace against the divergence payload and throws on any disagreement.
The renderer holds no change facts of its own.

| | snapshot id | fingerprint |
|---|---|---|
| reference | `m3d2-reference` | `4d0e4a33` |
| observed | `m3d2-observed` | `fa86e971` |

Fingerprints are the 32-bit `snapshotFingerprint` change signal (not cryptographic).

| Fact | Kind | Divergence state | changedFields | Evidence sides |
|---|---|---|---|---|
| `N-100` | entity | `modified` | `name`, `attributes` | reference + observed |
| `N-400` | entity | `observedOnly` | — | observed |
| `L-1` | relationship | `absentFromObserved` | — | reference |

| File | sha256 |
|---|---|
| `m3-d2-modified-entity.png` | `7a93d65fd34b40ae57856925af6b7a838a3b0ba3bba2965273875ee958c43675` |
| `m3-d2-observed-only-entity.png` | `deb45b164d2ef77a619dbd0bf3eb5cbc31cbb84915c9c4542ac38219e930640e` |
| `m3-d2-absent-relationship.png` | `a54e068327db6d4efbbf15d0f2a8340da56ad9ff29a7a6d6e7e5528269cec68a` |
| `m3-d2-comparison.png` | `f4ab1f053772e455d58e734ca947833e81100165718b902a51a68c2f60394fa3` |
| `divergence.json` | `8cc39ed02d83b650364f7d898fd8eefcdb4433689c7964968740e93108054603` |
| `view-model.json` | `9b81b5254c06d350d63e9151baf3cfca5804fd40e0bcff9cdec5eee6e75617ac` |

- **Modified entity** (`m3-d2-modified-entity.png`): reference and observed evidence side by
  side, the exact `changedFields`, and each changed field's reference and observed value.
- **Observed-only entity** (`m3-d2-observed-only-entity.png`): observed evidence only; the
  reference side is an explicit dashed "No evidence on this side" panel.
- **Absent relationship** (`m3-d2-absent-relationship.png`): reference evidence only; the
  observed side is an explicit dashed "No evidence on this side" panel.
- **Comparison sheet** (`m3-d2-comparison.png`): the three subjects as columns, built from the
  same view model.

## Visual encoding (deterministic)

State comes only from the divergence collections; colour is never the only channel.

| State | Source | Glyph | Treatment |
|---|---|---|---|
| observedOnly | `divergence.*.observedOnly` | `+` teal | solid outline / solid line |
| absentFromObserved | `divergence.*.absentFromObserved` | `−` clay | dashed outline / dashed line |
| modified | `divergence.*.modified` (+ `changedFields`) | `Δ` violet | aperture corner brackets |

Beams run from the subject only to the side(s) that carry evidence. Source refs are listed
exactly as carried by the trace (carried order; optional parts omitted when absent). They are
evidence linkage, not a causal claim. No rename, causality, impact, risk, severity, confidence
or ownership is inferred or shown, and no raw source row is fabricated.

## Reproduce

```
npm run evidence:m3-d2
```

The script builds the scenario twice, renders each still twice, and fails on any byte
mismatch. It requires Chrome (`CHROME_PATH`, or a standard Linux/macOS location). A clean
rerun must leave `git status` unchanged.

## Limitations

- Byte-identical PNGs are verified for repeated renders on one machine with the recorded
  Chrome (Chrome/154.0.8037.57) and the bundled Inter font. Other Chrome versions, operating
  systems or rasterisers may produce different pixels for the same HTML.
- The HTML and view-model hashes are the machine-independent determinism evidence.
- Layout is sized for the small fictional graph; it is not a general graph layout.
- Provenance-only differences create no divergence entry (D-17) and are not shown.
