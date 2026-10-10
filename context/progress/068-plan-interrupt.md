# 068 — Plan Interruption

- **Spec:** [068-plan-interrupt.md](../feature-specs/03-actions/068-plan-interrupt.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/interrupt.ts`: `shouldInterrupt(world, npcId, newEvents)` is true when someone else speaks to the villager directly where they are, hands them something, or someone on their `watchFor` list arrives where they are. Speech to everyone, speech elsewhere, and their own actions never interrupt.
- `NpcState.watchFor` (empty for now) holds that list.
- `interruptVillager` clears the plan and schedules an immediate think (new reason `interrupted`). A wait, or the minute after a pick up, is **cut short** so they can think now; a walk is not cancelled, so they think when they arrive.
- `applyInterruptions(world, newEvents)` does this for every villager the events call for. `performAction` calls it after every successful action, and `tick` calls it for the arrivals it produces.

## Verified

- `interrupt.test.ts`: being spoken to interrupts a long wait (the spec's check): Mara speaks to Tom, who was waiting two hours, and he is idle and due to think. Speech to everyone does not.
- Each rule has a test (spoken to, handed something, a watched arrival, and the cases that don't count). A watched arrival interrupts through the tick. A walk keeps going. A plain `execSay` (not through the executor) interrupts no one.
- `npm run check` passes.

## Notes

- No model involvement (per the spec's scope limits).
