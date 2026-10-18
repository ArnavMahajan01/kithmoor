# 224 — Spawn and Anchor Points

Where actors stand in each zone.

## Implementation

1. Read `spawn:player-start` and the per-location anchors (`anchor:<locationId>:<n>`), with each anchor's position and facing.

2. Every anchor must be on the navmesh (snap to the closest walkable point and warn if it moved more than 0.5 m).

## Scope Limits

- no movement

## Check When Done

- anchors exist for every location
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
