# 203 — Render Snapshot View

Send only what rendering needs.

## Implementation

1. Define `RenderSnapshot`: time, actor positions/activities/thinking flags, visible objects with placements and visual properties, player state.

2. Build it in the worker from world state; send at 4 Hz.

## Scope Limits

- no memories or knowledge in snapshots

## Check When Done

- snapshot size stays small (< 20 KB) in the starter world
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
