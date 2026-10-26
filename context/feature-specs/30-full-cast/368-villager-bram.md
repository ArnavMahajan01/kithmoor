# 368 — Villager: Bram

Add Bram, the blacksmith, to the cast.

## Implementation

1. Create `src/content/npcs/bram.ts` with profile, traits, speech style, routine hints, starting goals, `modelKey` (a model from the chosen packs, with its own material tint), and blip pitch.

2. Home: `loc:smithy`. Gruff, fair, dislikes gossip.

3. Knowledge hook for the mystery: Bram repaired the reliquary lock a month ago and noticed recent scratches.

4. Add to `ALL_NPCS` (not `STARTER_NPCS`).

## Scope Limits

- no new systems
- don't change existing villagers

## Check When Done

- profile validates
- a 3-day harness run with this villager shows believable routine behavior
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
