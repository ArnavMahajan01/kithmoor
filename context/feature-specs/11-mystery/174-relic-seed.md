# 174 — The Stolen Relic Seed

The first mystery as data.

## Implementation

1. Create `src/content/mysteries/stolen-relic.ts`. Premise: the chapel relic vanished the night before the player arrives. Include:
   - Mara took it (she believes the chapel will sell it to pay debts); she hid it under the old well's loose stone
   - Tom saw a lantern near the well at midnight but didn't see who
   - Elda knows Mara argued with the visiting bishop's agent last week
   - The chapel key is always on Mara's belt
   - A red herring: Tom owes money and was near the chapel that evening

2. Mark 4–6 facts as clues and list the required facts in `solution`.

## Scope Limits

- 3 NPCs only; the full cast comes later

## Notes

- Seed facts are protected once marked final in the tracker (see `ai-workflow-rules.md`).

## Check When Done

- seed validates; relic is `hidden` under the well
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
