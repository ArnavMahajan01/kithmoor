# 164 — Player Commands

- **Spec:** [164-player-commands.md](../feature-specs/10-player-in-sim/164-player-commands.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/player/commands.ts`: `PlayerCommandSchema` (any action, `talk { to }`, `accuse { npc, factIds }`) and `applyPlayerCommand`, which routes actions through `performAction` for the player, starts conversations for `talk`, and records an `accused` event for `accuse` (new event type). Refusals are `action_rejected` events, as for villagers.

## Verified

- `player.test.ts`: the player picks up and gives a candle (spec check); the same rules refuse the player; accuse is recorded and refused for unknown facts.
- `npm run check` passes.

## Notes

- `accuse` only records an event; spec 181 judges it.
