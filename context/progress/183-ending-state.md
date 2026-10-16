# 183 — Ending State

- **Spec:** [183-ending-state.md](../feature-specs/11-mystery/183-ending-state.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `world.outcome`: null, `solved`, `wrong` or `abandoned`; set by a final accusation or by `abandonMystery`.
- `src/sim/mystery/ending.ts`: `endingSummary(world, names)` builds the ending in plain text from the world: title and outcome, premise, the accusation, the culprit, every clue fact marked held or missed (the needed ones labelled), the lies that came out, and where each villager stands with the player.
- `dueThinkers` returns nobody once there is an outcome, so the sim stops scheduling thinks.

## Verified

- `ending.test.ts`: snapshots of a solved run (with a lie found out) and an abandoned one; abandon doesn't override an outcome or apply without a mystery; nobody is due to think after an outcome.
- `npm run check` passes.
