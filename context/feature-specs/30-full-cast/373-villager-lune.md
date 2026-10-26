# 373 — Villager: Lune

Add Lune, the travelling peddler, to the cast.

## Implementation

1. Create `src/content/npcs/lune.ts` with profile, traits, speech style, routine hints, starting goals, `modelKey` (a model from the chosen packs, with its own material tint), and blip pitch.

2. Home: `loc:market-stall`. Charming, transactional, arrives on Day 2.

3. Knowledge hook for the mystery: Lune was offered the relic to sell and refused; will trade that fact for something valuable.

4. Add to `ALL_NPCS` (not `STARTER_NPCS`).

## Scope Limits

- no new systems
- don't change existing villagers

## Check When Done

- profile validates
- a 3-day harness run with this villager shows believable routine behavior
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
