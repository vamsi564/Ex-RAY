# M3-C3 evidence: deterministic reference-vs-observed divergence

**Technical evidence only, not customer-facing UI. All data is fictional (ILLUSTRATIVE).**
It comes from the prototype `fictionalAdapter` fixture, not from any real system.
The scenario mirrors the M3-C1/M3-C2 example for easy lineage inspection.

Two snapshots are produced through the real generic adapter executor and compared
by `divergeSnapshots(reference, observed)` in `src/exray/divergence/`, which
delegates structural comparison to `diffSnapshots` (schema `exray-canonical-divergence@1`).

| role | snapshot id | fingerprint |
|---|---|---|
| reference | `m3c3-reference` | `987d8cf7` |
| observed | `m3c3-observed` | `18f5e28e` |

Fingerprints are the 32-bit `snapshotFingerprint` change signal (not cryptographic).

Example divergence (`divergence-example.json`, sha256 `f1b77af38111a8dba3b466d408a6a35a167e169ca1f9c5c4c74777efb25a068b`):

- entity observedOnly: `N-400`
- entity modified: `N-100` (`name`, `attributes`)
- relationship absentFromObserved: `L-1`; relationship observedOnly: `L-3`

Mapping (mechanical): diff `added` -> `observedOnly`, `removed` -> `absentFromObserved`,
`modified` -> `modified` (unchanged M3-C1 payloads). Facts match by canonical id only;
an id change is absent + observedOnly. Source/provenance-only and snapshot metadata
differences create no divergence.

## Reproduce

```
npm run evidence:m3-c3
```

The script builds the example twice, fails if the bytes differ, and rewrites this
directory. A clean run must leave `git status` unchanged.
