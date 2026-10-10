# 063 — Use Rule Matching

- **Spec:** [063-use-rule-match.md](../feature-specs/03-actions/063-use-rule-match.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/use-match.ts`: `matchUseRule(rules, object, target?)` returns the first rule in list order that fits, or nothing.
- Matching is exact: every listed tag must be present, and every listed property must have exactly the listed value (a property that isn't set equals nothing, and `true` is not `1`).
- A rule with conditions on the target, or an effect on it, needs a target; an effect on the target also needs one that can be changed (`UseTarget.changeable`, true only for objects). A rule that says nothing about a target fits any target or none.

## Verified

- `use-match.test.ts`: rule order is respected (the spec's check): the first of two matching rules wins, and swapping them swaps the winner.
- Also covered: skipping rules that don't fit, needing every tag, exact property values, target conditions, targets that can't be changed, rules that ignore the target, and inputs unchanged.
- `npm run check` passes.

## Notes

- No fuzzy matching (per the spec's scope limits).
