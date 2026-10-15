# 163 — Player Actor

- **Spec:** [163-player-actor.md](../feature-specs/10-player-in-sim/163-player-actor.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- Already in place from the world model: `WorldState.player` (an `ActorState` with id `player`), `PLAYER_DISPLAY_NAME` "the newcomer", and `actorsAt` including the player, so villagers' perception lists them.
- This spec added the test that proves it.

## Verified

- `player.test.ts`: the player's id and name, and Tom's perception block reads "People here: the newcomer" (spec check).
- `npm run check` passes.
