# 371 — Villager: Jory

Add Jory, the tavern helper and Elda's nephew, to the cast.

## Implementation

1. Create `src/content/npcs/jory.ts` with profile, traits, speech style, routine hints, starting goals, `modelKey` (a model from the chosen packs, with its own material tint), and blip pitch.

2. Home: `loc:tavern`. Eager to please, bad at keeping secrets.

3. Knowledge hook for the mystery: Jory overheard part of Mara's argument with the bishop's agent.

4. Add to `ALL_NPCS` (not `STARTER_NPCS`).

## Scope Limits

- no new systems
- don't change existing villagers

## Check When Done

- profile validates
- a 3-day harness run with this villager shows believable routine behavior
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
