# Product

Owns the product thesis. Requirements: [REQUIREMENTS.md](REQUIREMENTS.md).

## Problem

Enterprise platforms change constantly (vendor releases) and diverge from their
reference state (customer configuration). Few people can see what changed, what it
touches, or where vendor change and customer change collide. Explanations tend to be
text-heavy, persona-agnostic and hard to trust because the evidence is not visible.

## Target users (high level)

- Architects and platform owners who must decide on change and upgrade.
- Delivery and engineering leads who must plan and execute it.
- Business and executive stakeholders who need a trustworthy, plain explanation.

Detailed personas are not yet defined (open: [DECISIONS.md](DECISIONS.md) O-05).

## Thesis

Ex-RAY is a vendor-neutral enterprise visual intelligence / visual architecture product.
It helps people understand complex enterprise systems and change by combining:

1. deterministic ingestion/discovery;
2. a canonical enterprise system model / graph;
3. deterministic change and divergence analysis;
4. evidence and provenance;
5. persona-appropriate visual explanation;
6. optional AI reasoning/narrative assistance through a provider-agnostic BYOAI layer.

## First source

ServiceNow is the first bounded implementation source/platform for MVP 0.1
([D-11](DECISIONS.md)). It is a source adapter only: the canonical model and Ex-RAY core
remain vendor-neutral.

## Deterministic core + BYOAI

The deterministic core (items 1-4 and the render pipeline) is independent of any AI
provider: identical inputs give identical outputs. AI, where used, is optional,
user-supplied (bring your own AI), provider-agnostic and advisory. It may assist
reasoning or narrative but must not silently alter facts or evidence.

## Hypothesis layers

Proven in this order, each a hypothesis until evidence says otherwise:

1. Product/release evolution: version N -> N+1.
2. Customer divergence: out-of-box/reference vs customer state.
3. Upgrade collision: overlap between vendor change and customer change.

## Pipeline

`EvidenceBundle -> StorySpec -> SceneSpec -> RenderPlan -> Motion Canvas`
(layer rules are owned by [CLAUDE.md](../../CLAUDE.md)).

## Visual identity

The default product renders a recognisable Ex-RAY visual system with no vendor assets or
themes. Vendor/customer presentation is a profile/skin, never the core semantic grammar.

## Ex-RAY is / is not

Is: a deterministic, evidence-backed, vendor-neutral visual explanation system.

Is not: a broad multi-platform SaaS (in the MVP), an autonomous production-change tool,
a "perfect AI", a universal enterprise CMDB, or a vendor-branded product.
