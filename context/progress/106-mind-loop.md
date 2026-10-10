# 106 — Mind Loop

- **Spec:** [106-mind-loop.md](../feature-specs/05-npc-decisions/106-mind-loop.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/mind-loop.ts`: `runMindStep(world, brain, { cast, priority?, signal?, onThinking? })`. It takes `dueThinkers`, has each perceive (marking speech as heard) and start thinking, asks for all the decisions together (the brain's queue orders them), then applies the answers one at a time in villager id order, using the fallback for a failed call. Priority defaults to `far`.

## Verified

- `mind-loop.test.ts` (15 tests). The spec's check: results are applied in a deterministic order even when calls finish out of order (a brain whose answers arrive in three different orders gives three identical worlds, and thoughts land in id order).
- Also: only due villagers are asked, nothing due changes nothing, priority, no change to the input world, speech marked as heard, a partly failing round, and a night where every call fails.
- `mind-run.test.ts` (3 tests) runs a whole day (48 rounds) with the real minds against a scripted brain, checks the invariants after every round, and replays its call log to get the identical world.
- `npm run check` passes.

## Notes

- The loop is a function that returns the new world; nothing calls it from a command yet (the harness, phase 12, will).
