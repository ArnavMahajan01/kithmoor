# 070 — Needs Decay

- **Spec:** [070-need-decay.md](../feature-specs/03-actions/070-need-decay.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/needs.ts`: `NEEDS` holds the rates in one place: energy falls 5 an hour while awake, hunger rises 6 an hour, and sleeping restores 12 energy an hour.
- `tick` changes every villager's needs first, using their state from before anything finishes. A wait whose activity is `sleeping` (any case) restores energy until it ends, and the villager loses energy again for the rest of a tick that outlasts the sleep.
- The arithmetic uses whole points worked out from total minutes since the start of the game, so ticking in pieces gives exactly the same result as ticking once. Values stay within 0–100.
- Eating lowers hunger through the bread rule (065). The invariant checker now also reports energy or hunger outside 0–100.

## Verified

- `needs.test.ts`: a villager who never sleeps reaches 0 energy after exactly 16 hours (the spec's check): 5 after 15, 0 after 16, and it stays at 0.
- Hunger rises to 100 and stops. Many small ticks equal one big tick. Sleeping restores energy (and stops at 100), a sleep ending mid-tick restores only for the part it lasted, other activities don't restore, and the label's case and spaces don't matter.
- `npm run check` passes.

## Notes

- No death, sickness, or penalties (per the spec's scope limits). The 051 and 052 tests that compared a villager before and after a tick were adjusted, because their energy and hunger now change.
