# 239 — Paths on the Navmesh

Villagers walk around buildings.

## Implementation

1. `src/game/map/paths.ts`: a path between two points on the navmesh (from spec 221), smoothed into a short list of corners.

## Scope Limits

- no caching yet
- no crowd avoidance

## Check When Done

- the path from the river to the chapel goes around buildings and the well (debug line)
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
