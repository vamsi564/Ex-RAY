# Motion Canvas Implementation Boundary

This directory is reserved for the onboarding-film implementation.

## Isolation

Film code must not be imported by production Ex-RAY modules.

Production code under `src/exray/` must not depend on this project.

If the films need real product data:
1. consume accepted public/internal module contracts from the product;
2. build fictional fixtures through those contracts;
3. never add film-only semantics to production modules.

## Intended structure

When implementation begins:

```
motion-canvas/
  package or project config (only if isolation requires it)
  src/
    executive/
    technical/
    shared/
  fixtures/
  audio/
  captions/
  renders/
```

Avoid introducing duplicate dependencies if the existing repository Motion Canvas toolchain can support an isolated project cleanly.

## Reuse

It is acceptable to reuse:
- accepted Ex-RAY visual primitives;
- typography;
- deterministic textures;
- render harness concepts;
- fictional product fixtures;
- provenance/diff/divergence outputs.

It is not acceptable to copy production truth into hard-coded animation constants merely for convenience.

## Production phases

1. screenplay acceptance;
2. grayscale/blocking animatic;
3. truth/evidence verification;
4. visual refinement;
5. narration timing;
6. sound design;
7. captions/accessibility;
8. final render;
9. external-use disclosure review.

Do not start with polish.
