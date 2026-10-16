# 174 — The Stolen Relic Seed

- **Spec:** [174-relic-seed.md](../feature-specs/11-mystery/174-relic-seed.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/content/mysteries/stolen-relic.ts` (`STOLEN_RELIC`) and `src/content/mysteries/index.ts` (`MYSTERIES`).
- 11 facts: Mara took the relic; it is under the well's loose stone; a lantern by the well at midnight (Tom saw it, not who); Mara argued with the bishop's agent (Elda knows); the key is always on Mara's belt (everyone knows); Mara fears the sale (her motive); the agent came to value it (taught by the day 3 timeline); the red herring that Tom owes the miller and was near the chapel; and two false facts, "Mara never touched the relic" and "Tom took the relic", both contradicting the truth so Mara saying either is a lie.
- 6 clue facts; the solution is Mara with 4 required facts (lantern, argument, key, relic under the well). The relic is placed `at` the well with `hidden: true`, the lantern at Mara's cottage. Pinned goals for all three villagers; secrets (Mara's two `will_lie`, her motive `guarded`, Tom's debt `shame`).
- The day 3 timeline (177) and the director's nudges (180) are in the seed too.

## Verified

- `stolen-relic.test.ts`: validates and is listed; 6 clues and 4 required facts; applies and passes every invariant; the relic is at the well, hidden, and not perceived there; the key on Mara's belt; Mara's `will_lie` secret and the lie facts; Tom knows the lantern but not who.
- `npm run check` passes.

## Notes

- A `scene` nudge where Mara kneels at the well at dusk was drafted and removed: it would have shown a villager doing something she never decided, which the timeline and director must never do. The spec's "Mara visits the well at dusk" example would need her own decision; the `scene` nudge type remains for events that don't involve a villager.
- Seed facts are protected once the mystery is marked final in the tracker; it isn't marked final yet, pending real-model runs.
