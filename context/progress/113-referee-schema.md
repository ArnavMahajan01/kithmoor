# 113 — Referee Output Schema

- **Spec:** [113-referee-schema.md](../feature-specs/06-referee/113-referee-schema.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- `src/minds/referee/schema.ts`: `RefereeVerdictSchema` `{ possible, reason (≤160), steps (≤3, the same step shapes as a plan), propertyChanges (≤3 of { object, property, value }), narration (≤160, may be empty) }`, with `PropertyChangeSchema`.
- `property` is `PropertyNameSchema`, the enum built from the vocabulary, so a property the world does not have cannot be named. A refinement also requires the value to be the right kind (true/false for a flag, a number for a number).

## Verified

- `schema.test.ts` (12 tests): a possible and an impossible verdict parse; an unknown property name is rejected; every vocabulary property is accepted with a value of its kind; wrong-kind values are rejected; the limits (160 characters, 3 steps, 3 changes) hold; steps are checked by the plan's own step schema; a missing field or an unknown field fails; `toJsonSchema` converts it and lists exactly the vocabulary.
- `npm run check` passes.

## Notes

- Making the reply invalid when `possible` is false but steps or changes are present was considered and not done: small models would hit the retry for no benefit. Apply (116) ignores them instead.
