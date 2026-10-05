# Ex-RAY project index

Entry point. This file navigates; it does not specify the product.

**Current baseline:** M2-A complete and accepted (`editorial-light@1`, deterministic
stipple variants, render harness, M2-A evidence). Governance milestone: EX-RAY-GOV-001. M3-A complete: canonical snapshot
contract, normalization and fingerprint (`src/exray/model/`). M3-B complete: pure
source-adapter boundary with a fictional adapter (`src/exray/adapters/`). M3-B1: bounded offline ServiceNow
schema adapter (`src/exray/adapters/servicenow/`, [D-15](DECISIONS.md)); live capture and broader discovery are still future.

## Who owns which truth

| Kind of truth | Owner document |
|---|---|
| Product thesis, problem, personas, what Ex-RAY is / is not | [PRODUCT.md](PRODUCT.md) |
| Durable requirements (MVP vs later) | [REQUIREMENTS.md](REQUIREMENTS.md) |
| Sequencing and milestones | [ROADMAP.md](ROADMAP.md) |
| Decided and open decisions | [DECISIONS.md](DECISIONS.md) |
| Uncommitted ideas (hypotheses only) | [IDEA_INBOX.md](IDEA_INBOX.md) |
| Active risks and the evidence that would retire them | [RISKS.md](RISKS.md) |
| Engineering-agent behaviour, layer boundaries, determinism, escalation | [CLAUDE.md](../../CLAUDE.md) |
| Repository structure and commands | [README.md](../../README.md) |
| Provenance inventory (not legal clearance) | [PROVENANCE.md](../PROVENANCE.md) |
| Dependencies, fonts, assets inventory | [THIRD_PARTY_INVENTORY.md](../THIRD_PARTY_INVENTORY.md) |
| Accepted render evidence | [docs/evidence/m2-a](../evidence/m2-a/README.md) |

## Rules

- If two documents disagree, the owner document in the table wins; fix the other.
- Ideas move from the inbox into requirements/roadmap only via a recorded decision.
- `docs/evidence/**` is preserved, never deleted.
