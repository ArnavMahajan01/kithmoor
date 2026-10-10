# 065 — Starter Use Rules

A first set of physical outcomes.

## Implementation

1. Create `src/content/use-rules.ts` with about 12 rules, e.g.:
   - lantern + nothing → `lit`
   - bucket + river → bucket `wet`
   - rope + tieable target → a `used` event describing the knot, no property change
   - shovel + ground at farm/forest-edge → reveal `hidden` objects there
   - key + locked container → `locked: false`
   - bread (edible) + self → consumed, hunger down

2. Add a test per rule.

## Scope Limits

- only rules the phase 0 world can use

## Notes

- If a rule needs a property that is not in the vocabulary, add it to the vocabulary in the same spec and note it in the tracker.

## Check When Done

- every rule references existing tags and properties
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
