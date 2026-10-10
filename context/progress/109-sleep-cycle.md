# 109 — Night and Sleep

- **Spec:** [109-sleep-cycle.md](../feature-specs/05-npc-decisions/109-sleep-cycle.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- At night, a villager with energy below 40 gets the line "It is late; you are tired." in their perception block (see 097).
- When a decision fails at night and the villager is at home, the fallback is a plan of `wait` steps labelled "sleeping" until 05:00 (`minutesUntilDawn`; each wait at most 240 minutes). No forced teleport home.

## Verified

- `fallback.test.ts`: the sleep plan totals 480, 360, 300, 120, and 60 minutes at 21:00, 23:00, 00:00, 03:00, and 04:00; energy really rises while they sleep; no sleeping away from home or by day. `perception.test.ts`: the late line.
- `mind-loop.test.ts`: with a brain that never answers, all three villagers are sleeping within five minutes of 21:30.
- `npm run check` passes.

## Notes

- The spec's check, "in a harness run most NPCs sleep most of the night", needs the harness (phase 12) and a real model. What is verified is the mechanism.
