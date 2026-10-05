# M3-C1 evidence: deterministic CanonicalSnapshot diff

**Technical evidence only, not customer-facing UI. All data is fictional (ILLUSTRATIVE).**
It comes from the prototype `fictionalAdapter` fixture, not from any real system.

Two snapshots are produced through the real generic adapter executor and compared
by the vendor-neutral `diffSnapshots` engine in `src/exray/diff/`.

| | snapshot id | fingerprint |
|---|---|---|
| before | `m3c1-before` | `0f8b6d0f` |
| after | `m3c1-after` | `6d12416a` |

Fingerprints are the 32-bit `snapshotFingerprint` change signal (not cryptographic).

Example changes (`diff-example.json`, sha256 `5ab00b331fec9a36e3f2f10ef48695a1d2f81290f62123ec944562ec8239407c`):

- entity added: `N-400`
- entity modified: `N-100` (`name`, `attributes`)
- relationship removed: `L-1`; relationship added: `L-3`

Semantic rules: entities are modified on `kind | name | description | attributes`;
relationships on `kind | from | to | attributes`. Facts match by canonical id only.
Source refs are preserved on returned facts, but source/provenance-only changes and
snapshot metadata differences do not create graph changes (provenance-only
classification is future work).

## Reproduce

```
npm run evidence:m3-c1
```

The script builds the example twice, fails if the bytes differ, and rewrites this
directory. A clean run must leave `git status` unchanged.
