# 222 — Location Zones

Areas of the village correspond to sim locations.

## Implementation

1. Read the `zone:<locationId>` nodes into `{ locationId, bounds }[]` (a box or a footprint polygon on the ground).

2. Validate each `locationId` exists in content (Zod).

3. `zoneAt(point)` tells which location a point is in, if any.

## Scope Limits

- no gameplay use yet

## Check When Done

- unknown ids fail loudly at load
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
