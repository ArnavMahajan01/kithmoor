# 183 — Ending State

The run ends cleanly.

## Implementation

1. Add `outcome: null | 'solved' | 'wrong' | 'abandoned'` to world state.

2. Build an ending summary from facts, lies discovered, and relationships (code-built text).

3. The sim stops scheduling thinks once an outcome is set.

## Scope Limits

- no ending art

## Check When Done

- summary text snapshot
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
