# 012 — Stable ID Helpers

Typed string IDs so actors, objects, and locations never get mixed up.

## Implementation

1. Create `src/shared/ids.ts` with branded types `NpcId`, `ObjectId`, `LocationId`, `FactId`, `MemoryId`, `EventId`, `ConversationId`.

2. Add constructors that enforce prefixes: `npc:`, `obj:`, `loc:`, `fact:`, `mem:`, `evt:`, `conv:`.

3. Add a counter-based `nextId(prefix, counterState)` for runtime IDs (no randomness, no time).

4. Add tests for prefix validation.

## Scope Limits

- no UUIDs (they break determinism)

## Check When Done

- passing an `ObjectId` where an `NpcId` is expected fails type-checking
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
