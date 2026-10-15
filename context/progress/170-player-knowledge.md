# 170 — Player Knowledge

- **Spec:** [170-player-knowledge.md](../feature-specs/10-player-in-sim/170-player-knowledge.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `listenersAt` adds the player when they are at the place and not the speaker. `transferFact` gives the player the fact as believed. Rumors list the player in `heardBy`.

## Verified

- `journal.test.ts`: the player learns a fact from Tom (spec check); a rumor heard by the player lists them and teaches nothing.
- `npm run check` passes.

## Notes

- The player always believes: trust is a villager's feeling, and what to make of a fact is the player's judgement.
