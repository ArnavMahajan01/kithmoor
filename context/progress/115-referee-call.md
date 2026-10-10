# 115 — Referee Call

- **Spec:** [115-referee-call.md](../feature-specs/06-referee/115-referee-call.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- `src/minds/referee/referee.ts`: `referee(world, npcId, request, brain, { cast, priority, signal, perception })` returns the verdict or the brain's error. `REFEREE_PURPOSE = "referee"`, `REFEREE_MAX_TOKENS = 350`. The priority is the one passed in (the mind loop passes the decision's priority); default `far`.
- Changes nothing, including the call count. The spec's signature was `referee(world, npcId, intent, brain)`; the intent travels in `request` together with the step and the reason, since the prompt needs all three.

## Verified

- `referee.test.ts` (11 tests) with the mock brain: returns the verdict; asks with the verdict schema, `referee@1`, and the token limit; the prompt describes the villager's own situation; priority is passed and defaults to `far`; a given perception is used; the signal is passed on; one retry on invalid output and then an `invalid_output` error; an unknown property is invalid output; a brain failure is returned as an error; the world, including `refereeCalls`, is unchanged; an unknown villager throws.
- `npm run check` passes.
