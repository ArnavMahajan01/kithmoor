# 367 — Villager: Pip

Add Pip, the child who lost the ring, to the cast.

## Implementation

1. Create `src/content/npcs/pip.ts` with profile, traits, speech style, routine hints, starting goals, `modelKey` (a model from the chosen packs, with its own material tint), and blip pitch.

2. Home: `loc:cottage-pip`. Curious, restless, believes in river spirits.

3. Knowledge hook for the mystery: Pip saw 'a lady with a lantern' near the well the night the relic vanished, but thinks it was a ghost.

4. Add to `ALL_NPCS` (not `STARTER_NPCS`).

## Scope Limits

- no new systems
- don't change existing villagers

## Check When Done

- profile validates
- a 3-day harness run with this villager shows believable routine behavior
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
