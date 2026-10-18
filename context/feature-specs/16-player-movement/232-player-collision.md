# 232 — Player Stays on Walkable Ground

Buildings and water stop the player.

## Implementation

1. Each frame, the player's next position is moved along the navmesh (closest walkable point to the wanted position), so they slide along walls and never leave walkable ground.

## Scope Limits

- no physics engine
- no pushing NPCs

## Check When Done

- can't walk through buildings, the well or the river
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
