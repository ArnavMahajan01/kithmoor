# 369 — Villager: Hollis

Add Hollis, the farmer, to the cast.

## Implementation

1. Create `src/content/npcs/hollis.ts` with profile, traits, speech style, routine hints, starting goals, `modelKey` (a model from the chosen packs, with its own material tint), and blip pitch.

2. Home: `loc:farmhouse`. Practical, worried about the harvest.

3. Knowledge hook for the mystery: Hollis lent Tom money (supports the red herring).

4. Add to `ALL_NPCS` (not `STARTER_NPCS`).

## Scope Limits

- no new systems
- don't change existing villagers

## Check When Done

- profile validates
- a 3-day harness run with this villager shows believable routine behavior
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
