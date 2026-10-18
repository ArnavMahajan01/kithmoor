# 229 — Player Model

Show the player.

## Implementation

1. Create `src/game/actors/player-actor.ts`: load the player's model (from the manifest, by a `modelKey`), placed at `spawn:player-start`, standing on the navmesh, casting a shadow.

## Scope Limits

- no animation

## Check When Done

- player appears at the start point
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
