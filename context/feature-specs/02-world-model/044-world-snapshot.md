# 044 — World Snapshot

Copy the world safely for readers (renderer, harness, saves).

## Implementation

1. Add `snapshotWorld(world)` returning a deep-frozen clone in dev and a plain clone in production.

2. Use `structuredClone`.

## Scope Limits

- no diffing yet

## Check When Done

- mutating a snapshot in dev throws
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
