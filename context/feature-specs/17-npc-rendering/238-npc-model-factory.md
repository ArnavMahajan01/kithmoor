# 238 — Villager Model Factory

One model per villager.

## Implementation

1. Create `src/game/actors/npc-actor.ts`; map each villager to a model by a `modelKey` on their profile in content (with an optional material tint so shared models look different).

2. Instantiate from the loaded container (`instantiateModelsToScene`) so villagers sharing a model share its geometry; each gets its own animation groups.

3. Spawn at an anchor of the sim location, facing the anchor's direction.

## Scope Limits

- no movement

## Check When Done

- 3 villagers appear in the right places
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
