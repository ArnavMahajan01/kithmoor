# 335 — Safety Types

Spec: [335](../feature-specs/27-safety/335-safety-types.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added FilterVerdict, FilterContext and ContentFilter types without filter implementations. Context carries direction, kind, optional NPC and cancellation, not world state or credentials. Added the safety guide, story, executable quoting/contract walkthrough and type examples.

## Verified

Typecheck, lint and full suite pass: 284 files, 2,325 tests. New guide coverage executes the existing player quote helper and checks exported type examples. No sim, prompt or model behavior changed.
