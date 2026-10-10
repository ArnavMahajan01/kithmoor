# 062 — Use Rule Type

Data-driven outcomes for `use(object, target)`.

## Implementation

1. Create `src/sim/actions/use-rules.ts` with `interface UseRule { id; when: { objectTags?; objectProps?; targetTags?; targetProps? }; effects: PropertyEffect[]; minutes; message }`.

2. `PropertyEffect = { on: 'object' | 'target'; set: PropertyName; value }`.

3. Validate effects against the property vocabulary.

## Scope Limits

- no matching yet

## Check When Done

- a rule using an unknown property fails validation
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
