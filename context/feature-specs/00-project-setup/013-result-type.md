# 013 — Result Type

A small `Result` helper for expected failures.

## Implementation

1. Create `src/shared/result.ts` with `Result<T, E> = { ok: true; value: T } | { ok: false; error: E }`.

2. Add `ok()`, `err()`, `isOk()`, and `mapResult()` helpers.

3. Add tests.

## Scope Limits

- no exceptions-as-control-flow utilities

## Check When Done

- helpers are fully typed with no `any`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
