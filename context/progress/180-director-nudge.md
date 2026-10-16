# 180 — Director: Nudge

- **Spec:** [180-director-nudge.md](../feature-specs/11-mystery/180-director-nudge.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/sim/director/nudge.ts`: `nudge(world, rng)` picks (with the world's RNG) one required fact the player lacks that has a nudge that can be done now, does the first such nudge and logs it. At most one a day.
- Nudge types are data in the seed: `reveal` (a scene that changes a property and teaches the fact to anyone there; the relic's stone shifts after rain and it is no longer hidden), `approach` (a villager who knows the fact gets a pinned goal for today, first in their list: "Go and find the newcomer at <place> today"; taken back the next day by `expireDirectorPins`), `scene` (something witnessable at a place later today, through the timeline).
- `runDirector`, called by `tick`: expires old pins, and if stalled, after 07:00 and not yet nudged today, nudges and saves the RNG state.

## Verified

- `director.test.ts`: only possible nudges for missing facts are offered; the reveal brings the relic to light and teaches whoever is there; the approach pins a goal, says nothing, and is taken back next day; one a day; same RNG state same nudge; a stalled world gets a nudge on day 3 through the tick from 07:00 (spec check); approach only for villagers who know the fact.
- `npm run check` passes.

## Notes

- The spec's signature is `nudge(world, seed, rng)`; the seed's nudges are already in `world.mystery`, so it takes `(world, rng)`.
- The director never makes a villager say a line: `approach` only gives a goal about where to go.
