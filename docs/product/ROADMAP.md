# Roadmap

Owns sequencing. **Order may change as evidence arrives**; changes are recorded in
[DECISIONS.md](DECISIONS.md). Requirements: [REQUIREMENTS.md](REQUIREMENTS.md).

## Baseline

M2-A complete and accepted: `editorial-light@1`, deterministic stipple variants, render
harness, evidence in [docs/evidence/m2-a](../evidence/m2-a/README.md). This is the
completed/current visual narrative foundation and is sufficient to proceed
([D-12](DECISIONS.md)); not to be redesigned. EX-RAY-GOV-001 (this documentation layer)
precedes the next product milestone.

M3-A complete: canonical model contract, deterministic normalization and
fingerprint in `src/exray/model/` ([D-13](DECISIONS.md)).

M3-B complete: pure source-adapter boundary, shared executor and one
fictional adapter in `src/exray/adapters/` ([D-14](DECISIONS.md)).

M3-B1 complete: first bounded ServiceNow schema ingestion slice in
`src/exray/adapters/servicenow/` ([D-15](DECISIONS.md)): offline, caller-supplied
`sys_db_object` + `sys_dictionary` rows via the shared executor. Live transport/API/
authentication, reference-field semantics, broader discovery, cross-source identity
matching and storage are still future.

M3-B2 / M3-B2R complete and accepted: source-to-canonical visual inspection and three
visual-language concepts; direction "Ex-RAY original, grounded" as a starting grammar
([D-16](DECISIONS.md)).

M3-C1 complete: deterministic `CanonicalSnapshot` diff contract + engine in
`src/exray/diff/` ([D-17](DECISIONS.md)); technical evidence in
[docs/evidence/m3-c1](../evidence/m3-c1/README.md).

M3-C2 complete and accepted: diagnostic change inspection driven by the real
`diffSnapshots` output, rendered in the "Ex-RAY original, grounded" grammar
([D-18](DECISIONS.md)); evidence in [docs/evidence/m3-c2](../evidence/m3-c2/README.md).

M3-C3 complete and accepted: deterministic reference-vs-observed divergence
contract `exray-canonical-divergence@1` in `src/exray/divergence/`, derived mechanically
from `diffSnapshots` ([D-19](DECISIONS.md)); evidence in
[docs/evidence/m3-c3](../evidence/m3-c3/README.md). Provenance-only classification,
rename/identity resolution, impact/risk, customer divergence UX and any
production/customer-facing change visualization are future.

M3-D1 complete and accepted: deterministic provenance trace contract
`exray-provenance-trace@1` in `src/exray/provenance/` ([D-20](DECISIONS.md)), linking a
canonical entity/relationship, or a diff/divergence fact, to the source refs it already
carries; evidence in [docs/evidence/m3-d1](../evidence/m3-d1/README.md). Provenance-only
change classification, identity resolution, raw source rows and impact/risk are future.

M3-D2 complete and accepted: diagnostic provenance-aware change inspection
driven by the real `divergeSnapshots` and `traceDivergenceFact` output, in the "Ex-RAY
original, grounded" grammar ([D-21](DECISIONS.md)); evidence in
[docs/evidence/m3-d2](../evidence/m3-d2/README.md). Production/customer-facing
provenance UI and raw source-row retrieval are future.

GOV-002 complete: README.md and CLAUDE.md architecture maps synchronized with the
accepted code through M3-D2 (docs only).

**Next recommended product step: basic web application / product shell** (sequence
step 5). Still future and not implemented; not authorized until ChatGPT defines the
work item.

## Recommended sequence

Visual narrative foundation: complete (baseline above).

| # | Step | Intent |
|---|---|---|
| 1 | Canonical model (M3-A contract/normalization done) | Source-neutral enterprise system model/graph. |
| 2 | Bounded ingestion/discovery (M3-B adapter boundary done; capture/discovery next) | ServiceNow first ([D-11](DECISIONS.md)), limited scope. |
| 3 | Diff/divergence engine (M3-C1/C3 done) | Deterministic N -> N+1 and reference-vs-customer. |
| 4 | Evidence/provenance experience (M3-D1 trace, M3-D2 diagnostic inspection done) | Make evidence visible to the viewer. |
| 5 | Basic web app (next recommended; not started) | Product shell. |
| 6 | BYOAI gateway | Provider-agnostic, optional. |
| 7 | End-to-end narrative | Evidence to rendered story. |
| 8 | Hardening/pilot | Only after the above. |

Each step is split into bounded work items; none is authorized until ChatGPT defines it.
