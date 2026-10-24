# 320 — Load into the Worker

Restore a world.

## Implementation

1. Main thread reads the save, sends `load`; worker validates, replaces world, restores RNG and caches, posts a fresh snapshot; the world state resyncs villager and object models.

## Scope Limits

- no partial loads

## Check When Done

- loading restores positions and time
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
