# 093 — Decision Output Schema

- **Spec:** [093-decision-schema.md](../feature-specs/05-npc-decisions/093-decision-schema.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/decide/schema.ts`: `DecisionSchema` with `thought` (1–200 characters), `intent` (1–200), `say` (text up to 280 or `null`, always present), and `plan` (at most 5 steps). The inferred types `Decision` and `ProposedStep` are exported.
- `ProposedStepSchema` has one shape per action primitive, written with **names**: `move_to {place}`, `pick_up {object}`, `drop {object, into?}`, `give {object, to}`, `say {text, to?}`, `use {object, on?}`, `wait {minutes 1–240, activity?}`. Unknown fields and types are rejected.

## Verified

- `schema.test.ts` (12 tests): valid decisions, every length limit at and over the edge, the five-step cap, a missing `say`, every step shape, and bad steps (ids instead of names, missing fields, unknown types, bad minutes).
- The spec's check: `toJsonSchema(DecisionSchema)` converts without errors, has no `$ref`, keeps the limits, and describes all seven step types.
- `npm run check` passes.

## Notes

- The step is a union of seven shapes, as the spec's "mirrors the action primitives" suggests. The `structured-output` skill advises flat schemas for small models; if a real model struggles, flattening is a contained change because only `map-plan.ts` reads steps.
