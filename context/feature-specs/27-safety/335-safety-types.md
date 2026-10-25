# 335 — Safety Types

A shared shape for filter results.

## Implementation

1. Create `src/safety/types.ts`: `interface FilterVerdict { allowed: boolean; category?: string; replacement?: string }` and `interface ContentFilter { check(text, context): Promise<FilterVerdict> }`.

## Scope Limits

- no implementations

## Check When Done

- types compile
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
