# 233 — Player Location Sync

Tell the sim which location the player is in.

## Implementation

1. When the player enters a zone (`zoneAt`, spec 222), send a `setPlayerLocation` command (add it to the protocol and sim as a player-only teleport between adjacent/any location).

2. Debounce zone flicker at edges.

## Scope Limits

- travel time does not apply to the player (they walk in real time)

## Check When Done

- sim player location matches the zone
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
