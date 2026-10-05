# Requirements

Owns durable requirements. Thesis: [PRODUCT.md](PRODUCT.md). Sequencing:
[ROADMAP.md](ROADMAP.md). Implementation details are deliberately not specified here.

## MVP requirements

| Id | Requirement |
|---|---|
| MVP-01 | Support one bounded enterprise platform/source initially, with limited discovery/ingestion scope. The first source for MVP 0.1 is ServiceNow ([D-11](DECISIONS.md)); the core stays vendor-neutral. |
| MVP-02 | Normalize ingested data into a canonical model independent of the source platform. |
| MVP-03 | Produce deterministic diff/divergence results over the canonical model. |
| MVP-04 | Every displayed claim carries evidence and provenance, classified as fact, fiction (marked ILLUSTRATIVE) or inference (labelled). |
| MVP-05 | The deterministic core (ingestion, model, diff, render) runs with no AI provider; identical inputs yield identical outputs. |
| MVP-06 | Provide a basic web application / product shell to view results. |
| MVP-07 | Render with Ex-RAY's own vendor-neutral visual grammar; no vendor assets or themes required. |
| MVP-08 | Provide an end-to-end visual narrative from evidence to rendered output through the existing pipeline. |
| MVP-09 | Where AI assistance is used, it goes through a provider-agnostic BYOAI gateway and is optional. |
| MVP-10 | Never invent undocumented platform internals or behaviour; unsupported relationships are stated as unsupported. |

## Later requirements (not MVP)

| Id | Requirement |
|---|---|
| LATER-01 | Additional platforms/sources beyond the first. |
| LATER-02 | Persona-specific views of the same underlying evidence. |
| LATER-03 | Vendor/customer presentation profiles (skins) over the core grammar. |
| LATER-04 | Upgrade-collision analysis at pilot depth. |
| LATER-05 | Hardening for pilot use (reliability, access control, data handling). |

## MVP non-goals

Broad multi-platform SaaS; autonomous production change; a universal CMDB; reliance on
AI for correctness.

## Standing constraints

Determinism, provenance and layer rules are owned by [CLAUDE.md](../../CLAUDE.md) and
apply to every requirement.
