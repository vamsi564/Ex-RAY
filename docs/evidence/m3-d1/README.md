# M3-D1 evidence: deterministic provenance trace contract

**Technical evidence only, not customer-facing UI. All data is fictional (ILLUSTRATIVE).**
It comes from the prototype `fictionalAdapter` fixture, not from any real system.
The scenario mirrors the M3-C3 example for easy lineage inspection.

Two snapshots are produced through the real generic adapter executor, compared by
`divergeSnapshots` / `diffSnapshots`, and traced by `src/exray/provenance/`
(schema `exray-provenance-trace@1`).

| role | snapshot id | fingerprint |
|---|---|---|
| reference | `m3d1-reference` | `eb7e28f7` |
| observed | `m3d1-observed` | `e4c8e50e` |

Fingerprints are the 32-bit `snapshotFingerprint` change signal (not cryptographic).

Example traces (`provenance-example.json`, sha256 `556ec20ca964d6dd7e3e9fd3fb4a7be2e2a7aab1edb22acfc1e9aa1dfcfd8f94`):

- `snapshotEntity` (`N-200`) and `snapshotRelationship` (`L-2`): plain snapshot traces, source refs exactly as carried
- `divergenceModifiedEntity` (`N-100`): before/after (reference/observed) source refs plus the real `changedFields`
- `divergenceObservedOnlyEntity` (`N-400`): observed evidence only
- `divergenceAbsentRelationship` (`L-1`): reference evidence only
- `diffAddedRelationship` (`L-3`): after evidence only

Semantics: a trace is evidence linkage, not a claim of causality. It contains only
what the canonical fact, diff or divergence already carries (fact id and kind,
comparison state, `changedFields`, snapshot ids and fingerprints, and source refs
copied verbatim). It adds no raw source rows, confidence, ownership, risk, impact or
explanation, performs no identity/rename resolution, and does not classify
provenance-only changes (those create no diff/divergence entry, so such a fact is
traceable only as a plain snapshot fact).

## Reproduce

```
npm run evidence:m3-d1
```

The script builds the example twice, fails if the bytes differ, and rewrites this
directory. A clean run must leave `git status` unchanged.
