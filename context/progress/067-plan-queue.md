# 067 — Plan Queue

- **Spec:** [067-plan-queue.md](../feature-specs/03-actions/067-plan-queue.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `NpcState.plan` (up to 5 actions). `setPlan(world, npcId, actions)` in `plan-state.ts` replaces the plan and keeps only the first 5 steps.
- `advancePlan(world, npcId)` in `plan.ts` performs the next step through the executor when the villager is free. Steps that take no time run one after another in the same call; a step that takes time leaves them busy and the rest wait. `advancePlans` does this for every villager in id order.
- If the world refuses a step, the rest of the plan is thrown away and the refusal is recorded. When the plan ends, either way, the villager is set to think again as soon as they are free (reason `plan_finished`).
- `tick` now advances plans (after finishing actions and applying interruptions), and `dueThinkers` leaves out a villager whose plan is still running.
- `plan-state.ts` is separate from `plan.ts` so that `interrupt.ts` can clear a plan without a circular import.

## Verified

- `plan.test.ts`: a 3-step plan (pick up, walk, drop) completes over several ticks, in order, with the right events (the spec's check). One step starts only after the previous has finished.
- Also covered: the villager is out of the due list until the plan is over and then due; instant steps chain; a refused step ends the plan and is recorded; a busy villager waits; the cap of 5; clearing; unknown villagers; determinism.
- `invariants.test.ts`: a plan longer than 5 is reported. `npm run check` passes.

## Notes

- Plan steps start at the tick that notices the previous step finished, so run the clock in small steps (the viewer's +1) if they must follow on at the exact minute.
