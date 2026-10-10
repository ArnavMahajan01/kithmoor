# 075 — Mock Brain

A deterministic brain for tests.

## Implementation

1. Create `src/brain/adapters/mock.ts`.

2. Constructed with a map of `purpose` → queue of canned responses (objects), or a handler function.

3. Validates responses against the request schema like a real adapter.

## Scope Limits

- no network

## Check When Done

- tests can script a sequence of decisions
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
