# 155 — Conversation Session

State for an ongoing conversation.

## Implementation

1. Create `src/sim/conversation/types.ts`: `{ id; participants; locationId; startedAt; turns: { speaker; text; time }[]; status: 'active' | 'ended'; endReason? }`.

2. Add to world state.

## Scope Limits

- no turns yet

## Check When Done

- schema tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
