# 241 — NPC Movement Sync

A villager walks when the sim says `moved`.

## Implementation

1. On `moved` events, path to the destination anchor and move along it, turning to face the way they walk.

2. Scale walk speed so arrival roughly matches the sim's travel minutes at the current game speed.

3. Snap to the anchor on `arrived` if still walking.

## Scope Limits

- sim stays authoritative

## Check When Done

- villagers arrive close to when the sim says
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
