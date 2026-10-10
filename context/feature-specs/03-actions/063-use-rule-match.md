# 063 — Use Rule Matching

Find which rule applies.

## Implementation

1. Add `matchUseRule(rules, object, target)` returning the first matching rule or none.

2. Matching is exact on tags and property values.

3. Add tests.

## Scope Limits

- no fuzzy matching

## Check When Done

- rule order is respected
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
