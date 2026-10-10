# 058 — Drop

Put down something you carry.

## Implementation

1. Add `checkDrop` and `execDrop`.

2. Optional `into` container that must be here and `open`.

3. Emit `dropped`.

## Scope Limits

- no throwing

## Check When Done

- dropping into a closed container is rejected
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
