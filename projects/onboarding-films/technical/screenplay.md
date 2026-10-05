# Film 2 — How Ex-RAY Works

**Target runtime:** 6:45–8:00  
**Audience:** technical leaders, architects, product leaders, trusted strategic advisors  
**Prerequisite:** ideally watched after “Why Ex-RAY Matters”  
**Objective:** show that the vision has an architectural backbone while separating what exists today from what is still product direction.

---

## TX-01 — The product contract
**Time:** 0:00–0:32

### Narration
The executive idea is simple: make complex enterprise systems easier to understand.

Underneath that idea, Ex-RAY needs a stricter contract.

It must separate what the enterprise actually tells us from what we infer, and what we eventually choose to explain.

So the architecture begins with truth before storytelling.

### Visual direction
Start with three horizontal zones:

**Evidence**  
**Deterministic understanding**  
**Explanation**

Do not reveal all downstream modules yet.

### Viewer takeaway
The product is intentionally layered to protect trust.

---

## TX-02 — Evidence enters through adapters
**Time:** 0:32–1:12

### Narration
Every enterprise platform speaks its own language.

ServiceNow has tables, metadata, configuration and platform-specific relationships. Salesforce, Dataverse, SAP or Databricks will expose different structures.

Ex-RAY should not force those source semantics into the rest of the product.

Instead, a source adapter translates bounded native evidence into a common model.

Today, the first bounded ServiceNow schema adapter is intentionally small. That is a proving step, not a claim that the entire platform has been captured.

### Visual direction
Show several future source shapes, but only ServiceNow’s adapter path is solid.

**Native source → Adapter boundary → Canonical model**

Future platform adapters are outlined/dashed and explicitly labeled “future”.

### Viewer takeaway
Platform-specific knowledge lives at the edge, not throughout the product.

---

## TX-03 — The canonical system model
**Time:** 1:12–1:53

### Narration
The canonical model is Ex-RAY’s shared language.

Instead of every downstream feature understanding every vendor’s schema, the core works with normalized entities, relationships and source references.

That matters for two reasons.

First, it creates deterministic behavior.

Second, it gives us a path to support many enterprise platforms without rebuilding the entire product for each one.

### Visual direction
Transform two or three differently shaped fictional source records into the same visual grammar of:
- entities;
- relationships;
- source references.

Use “canonical” as a conceptual term, not as a schema dump.

### Viewer takeaway
The canonical model is the platform-independence boundary.

---

## TX-04 — Deterministic change
**Time:** 1:53–2:32

### Narration
Once Ex-RAY can represent two valid system states, it can compare them.

The current diff engine is deliberately conservative.

Facts match by canonical identity. Added, removed and modified facts are deterministic. Provenance-only changes are not silently promoted into structural change. Rename inference, fuzzy matching and risk scoring are not smuggled into this layer.

This restraint matters.

A product that explains change must first be dependable about what changed.

### Visual direction
Show Snapshot A and Snapshot B occupying the same spatial coordinate system.

Reveal:
- one added fact;
- one removed fact;
- one modified fact.

Every state gets a non-color cue.

### Viewer takeaway
Ex-RAY’s change semantics are intentionally boring before they become intelligent.

---

## TX-05 — Reference versus observed
**Time:** 2:32–3:08

### Narration
A normal diff asks: what changed from A to B?

A divergence comparison gives those two states roles:

**reference** and **observed**.

Mechanically, the same deterministic comparison can now express what exists only in the observed state, what is absent from it, and what differs.

Later, a caller may use those roles for an out-of-box product and a customer implementation.

But that customer meaning does not belong inside the generic comparison engine.

### Visual direction
Rename the two comparison sides without changing the underlying geometry:

**Reference** ↔ **Observed**

Show:
- Observed only;
- Absent from observed;
- Modified.

Small footer: **No risk inference. No rename inference.**

### Viewer takeaway
Customer divergence is built from neutral primitives rather than hard-coded product assumptions.

---

## TX-06 — Provenance: why am I seeing this?
**Time:** 3:08–3:50

### Narration
Then comes one of the most important trust layers: provenance.

A viewer should be able to ask:

**Why am I seeing this fact or this change?**

The provenance contract links a canonical fact back to the source references carried by the evidence.

For a modification, it can preserve both sides. For a one-sided change, it preserves only the evidence that actually exists.

It does not fabricate causality, confidence, ownership or missing raw data.

### Visual direction
Focus one changed entity.

Reveal a restrained provenance path from the fact to its supporting source references.

For a modification:
**Before evidence → Changed fact ← After evidence**

Do not use a generic “AI explanation bubble.”

### Viewer takeaway
Explanation can remain anchored to evidence.

---

## TX-07 — Where the secret weapon begins
**Time:** 3:50–4:40

### Narration
Everything so far answers questions about truth.

The next layer answers a different question:

**How should a human understand that truth?**

That is where the screenplay system enters.

The screenplay should not own facts. It should consume verified system understanding and decide how to present it.

What should appear first?

What context can remain quiet?

Which dependency should the audience follow?

When should a change be revealed?

How long does a viewer need before the next idea arrives?

And how should the same evidence be explained differently to an engineer, an architect or an executive?

The long-term goal is a reusable grammar for technical explanation — not a collection of animated templates.

### Visual direction
Build the conceptual architecture:

**Evidence → Canonical Model → Change / Divergence → Provenance → Story Planner → Screenplay**

At “screenplay,” branch into three audience paths without changing the truth layer beneath.

Do not expose proprietary grammar primitives or scoring.

### Viewer takeaway
The storytelling layer is downstream of truth, not a replacement for it.

---

## TX-08 — Screenplay and renderer are separate
**Time:** 4:40–5:13

### Narration
This separation also protects Ex-RAY from becoming a Motion Canvas product.

Motion Canvas is a powerful renderer for what we are building today.

But the screenplay should eventually be independent of the rendering surface.

The same story could become a video, an interactive web explanation, an architecture walkthrough, an IDE experience, or another format we have not chosen yet.

### Visual direction
Show:

**Screenplay**
→ Motion Canvas video
→ Interactive web
→ Presentation
→ IDE / future surface

Only Motion Canvas is labeled **current rendering prototype**.

### Viewer takeaway
Rendering technology is replaceable; storytelling intelligence is the durable layer.

---

## TX-09 — AI is optional and provider-agnostic
**Time:** 5:13–5:48

### Narration
AI can make the explanatory layer much more powerful, but it should not become the foundation of truth.

The deterministic core — ingestion, normalization, graph structure, diff, divergence and provenance — should continue to work without an LLM.

Above that boundary, Ex-RAY can support a provider-agnostic AI gateway so enterprises can use approved commercial providers or private models.

AI can help interpret and communicate.

Evidence remains authoritative.

### Visual direction
Keep deterministic modules below a strong boundary.

Above it, show a generic AI gateway connected to several unlabeled/provider-neutral model shapes.

On screen:

**AI assists explanation. It does not define truth.**

### Viewer takeaway
BYOAI is an architectural principle, not a model-brand dependency.

---

## TX-10 — From ServiceNow to an enterprise understanding engine
**Time:** 5:48–6:25

### Narration
ServiceNow is where the product is being proved first.

If the canonical boundary works correctly, new platforms become adapters into the same understanding engine.

That opens a much larger possibility.

A future Ex-RAY story may not stop at one platform. It could follow a business process from a CRM, through an integration layer, into ServiceNow, through a data platform, and into an engineering workflow.

At that point the canvas is no longer one application.

It is the enterprise.

### Visual direction
Begin with the solid ServiceNow path.

Introduce future platform silhouettes as adapters feeding the same canonical truth layer.

End with one fictional cross-platform transaction path.

Clearly mark this cross-platform view as **long-term product direction**.

### Viewer takeaway
The architecture is being designed for a larger category than a ServiceNow visualizer.

---

## TX-11 — Commercial architecture
**Time:** 6:25–6:52

### Narration
The product boundary also needs to support a business.

Not every capability needs to be available to every customer.

A future commercial model may package core understanding, enterprise governance and advanced intelligence differently, while keeping strategically sensitive capabilities under founder control until there is a reason to expose them.

The exact tiers and pricing are hypotheses.

The architectural requirement is optionality.

### Visual direction
Use conceptual bands:
- Foundation;
- Enterprise;
- Intelligence.

A separate small internal band:
**Founder Reserved / Labs**

Do not show prices.

### Viewer takeaway
Packaging flexibility is intentionally preserved.

---

## TX-12 — What exists today
**Time:** 6:52–7:28

### Narration
The important thing is to separate the destination from today’s implementation.

Today, the deterministic foundation includes the canonical model, adapter boundary, a bounded ServiceNow schema slice, change comparison, reference-versus-observed divergence, provenance tracing, and diagnostic visual experiments.

The web product, live capture breadth, advanced screenplay engine, BYOAI gateway, cross-platform adapters and commercial hardening are still ahead.

That is exactly why I am sharing it now.

The architecture is becoming concrete while the product is still early enough to challenge.

### Visual direction
Two columns:

**Verified foundation**  
vs  
**Next / future**

Populate from the repository state at final render time. Never hard-code stale status.

### Viewer takeaway
Credibility through explicit maturity boundaries.

---

## TX-13 — End state
**Time:** 7:28–7:48

### Narration
The long-term idea can be summarized in one line:

**Ex-RAY should understand the system, preserve why it knows what it knows, and explain that understanding exceptionally well.**

If we can do those three things together, we are building something more valuable than another architecture tool.

We are building a better way to consume complex technical knowledge.

### Visual direction
Collapse the entire architecture into three large words:

**UNDERSTAND**  
**PROVE**  
**EXPLAIN**

Then:

**Ex-RAY**

Small line:

**Complex systems. Clear understanding.**

### Viewer takeaway
Memorable product architecture and category thesis.
