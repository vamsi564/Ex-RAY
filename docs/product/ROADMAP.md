# Roadmap

Owns sequencing. **Order may change as evidence arrives**; changes are recorded in
[DECISIONS.md](DECISIONS.md). Requirements: [REQUIREMENTS.md](REQUIREMENTS.md).

## Baseline

M2-A complete and accepted: `editorial-light@1`, deterministic stipple variants, render
harness, evidence in [docs/evidence/m2-a](../evidence/m2-a/README.md). This is the
completed/current visual narrative foundation and is sufficient to proceed
([D-12](DECISIONS.md)); not to be redesigned. EX-RAY-GOV-001 (this documentation layer)
precedes the next product milestone, which is the canonical enterprise model/graph.

M3-A (canonical snapshot contract, deterministic normalization and fingerprint in
`src/exray/model/`, [D-13](DECISIONS.md)) is the current completed slice. Ingestion,
diffing and persistence are still future work.

## Recommended sequence

Visual narrative foundation: complete (baseline above).

| # | Step | Intent |
|---|---|---|
| 1 | Canonical model (M3-A contract done; storage open) | Source-neutral enterprise system model/graph. |
| 2 | Bounded ingestion/discovery | ServiceNow first ([D-11](DECISIONS.md)), limited scope. |
| 3 | Diff/divergence engine | Deterministic N -> N+1 and reference-vs-customer. |
| 4 | Evidence/provenance experience | Make evidence visible to the viewer. |
| 5 | Basic web app | Product shell. |
| 6 | BYOAI gateway | Provider-agnostic, optional. |
| 7 | End-to-end narrative | Evidence to rendered story. |
| 8 | Hardening/pilot | Only after the above. |

Each step is split into bounded work items; none is authorized until ChatGPT defines it.
