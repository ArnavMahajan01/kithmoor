# 372 — Villager: Old Cass

Add Old Cass, the retired soldier and village gossip, to the cast.

## Implementation

1. Create `src/content/npcs/cass.ts` with profile, traits, speech style, routine hints, starting goals, `modelKey` (a model from the chosen packs, with its own material tint), and blip pitch.

2. Home: `loc:cottage-cass`. Proud, nosy, exaggerates.

3. Knowledge hook for the mystery: Cass knows nothing true about the theft but loves to speculate (a rumor source).

4. Add to `ALL_NPCS` (not `STARTER_NPCS`).

## Scope Limits

- no new systems
- don't change existing villagers

## Check When Done

- profile validates
- a 3-day harness run with this villager shows believable routine behavior
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
