# 062 — Use Rule Type

- **Spec:** [062-use-rule-type.md](../feature-specs/03-actions/062-use-rule-type.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/use-rules.ts`: `UseRuleSchema` (Zod) for `{ id, when, effects, minutes, message }`, and the derived `UseRule` and `PropertyEffect` types.
- `when` has `objectTags`, `objectProps`, `targetTags`, and `targetProps`. An effect is `{ on, set, value }`: a property from the closed vocabulary set to a value of the right kind.
- Validation: unknown property names are rejected in effects and in conditions; a flag needs true/false and a number needs a number; a message can only use `{object}` and `{target}`; ids are lowercase words joined by dashes.
- Extensions the later specs need, all optional: `on` can also be `here` (every object lying at the user's place that has that property set), `needs` (changes to the user's hunger and energy), and `consumes` (the used object is used up).
- `propertyValueFits(name, value)` was added to `properties.ts` for the value-kind checks.

## Verified

- `use-rules.test.ts`: a rule using an unknown property fails validation (the spec's check), in an effect or in a condition.
- Also covered: wrong value kinds, a bad `on`, unknown placeholders, bad ids and blank messages, negative or fractional minutes, empty or out-of-range needs, and unknown keys.
- `npm run check` passes.

## Notes

- No matching here (per the spec's scope limits); that is 063.
