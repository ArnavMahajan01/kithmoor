# 103 — Decide Call

- **Spec:** [103-decide-call.md](../feature-specs/05-npc-decisions/103-decide-call.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/decide/decide.ts`: `decide(world, npcId, brain, context)` builds the decision prompt (persona, goals, perception, habit, the repeat notice) and calls `brain.think` with `DecisionSchema`, purpose `decision`, the prompt version, 450 reply tokens, and a priority (default `far`). It returns the decision or the brain's error and changes nothing.
- `src/minds/cast.ts`: `Cast`, `createCast`, `profileOf`, `castList`. Profiles never change, so they are handed to the minds beside the world.

## Verified

- `decide.test.ts` (13 tests). The spec's check: it works end to end with the mock brain. Also what is asked (purpose, version, schema, tokens), the villager's own prompt, priority and signal, errors from the brain, the brain's retry, no change to the world, an unknown villager throwing, and using a passed-in perception.
- `npm run check` passes.

## Notes

- The spec writes `decide(world, npcId, brain, signal)`. Profiles are not in the world state, so the fourth argument is a context object with the cast, the priority, the signal, and the perception the mind loop already took.
