# 040 — NPC Runtime State

- **Spec:** [040-npc-runtime-state.md](../feature-specs/02-world-model/040-npc-runtime-state.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/npc-state.ts`: `NpcState extends ActorState` with `energy`, `hunger`, `mood`, `currentIntent`, `lastThought`, and `nextThinkAt`.
- Added `heardUpTo: number`, which the spec doesn't list: the number of the last event the villager's perception covered, so perception (048) knows which speech is new. It first appeared as `lastThinkAt` and was replaced in 052b.
- `clampStat` keeps a stat in 0–100 (infinity clamps; NaN throws). `withEnergy` and `withHunger` return a copy with the value clamped.
- Direction of the stats: energy 100 is fully rested; hunger 0 is full and 100 is starving.
- `createNpcState(profile, time)` and `NPC_START` build a villager at home, idle, due to think now (used by `createWorld` in 043).

## Verified

- `npc-state.test.ts`: clamping at both ends, just inside and outside, infinities, and NaN; originals are not changed.
- State is plain serializable data: a JSON round trip is unchanged, and the type check `ContainsNonPlain<NpcState>` is `false`.
- `npm run check` passes.

## Notes

- No need decay yet (per the spec's scope limits).
