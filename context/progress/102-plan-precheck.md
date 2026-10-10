# 102 — Pre-Check the Mapped Plan

- **Spec:** [102-plan-precheck.md](../feature-specs/05-npc-decisions/102-plan-precheck.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/decide/precheck.ts`: `precheckPlan(world, npcId, actions)` tries the actions in order as the villager on a copy of the world and returns `{ valid, failure }`: the steps before the first refusal, and that step with its index and the world's rejection. The real world is never touched.
- After each step the villager's own action is finished on the copy (a walk ends where it was going, the copy's clock moves up to that moment), so later steps are judged with earlier ones done.

## Verified

- `precheck.test.ts` (9 tests). The spec's check: "pick up rope" from the cottage fails at step 1 with `not_here`. Also a plan that walks to the farm first passes, the valid prefix, tracking earlier steps (a thing dropped twice), `already_there`, speech and waiting, an empty plan, no change to the world, and finishing a villager's own busy walk first.
- `npm run check` passes.

## Notes

- The spec says "with the check functions only". Later steps depend on earlier ones, so the pre-check uses the real actions (`performAction`) on the throwaway copy, which run the same checks.
- A test found that completing a walk on the copy stamped an event in the future, so the next step's event "went back in time"; the copy's clock now moves up to the end of the villager's action.
