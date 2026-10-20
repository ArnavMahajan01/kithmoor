# 240 — Path Cache

Don't ask the navmesh the same question twice.

## Implementation

1. Cache paths between anchors by `(from, to)`; a villager starting away from an anchor paths from the closest walkable point.

## Scope Limits

- no crowd avoidance

## Check When Done

- a repeated walk between the same anchors reuses the cached path (test)
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
