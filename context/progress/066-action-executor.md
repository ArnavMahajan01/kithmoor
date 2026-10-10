# 066 — Action Executor

- **Spec:** [066-action-executor.md](../feature-specs/03-actions/066-action-executor.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/executor.ts`: `performAction(world, actorId, action)` routes any of the seven actions to its exec function with an exhaustive `switch` ending in `assertNever`.
- It returns `{ world, events, rejection }`. On a refusal it adds an `action_rejected` event (action type and the rejection's message) and returns the rejection too; the world is otherwise unchanged. An unknown actor throws.
- After a successful action it applies interruptions (see 068), so speaking to a villager or handing them something breaks into what they are doing.

## Verified

- `executor.test.ts`: every one of the seven action types is routed (a working example each, with the right first event) and refused (each with the right code and an `action_rejected` event). The tables are checked against `ACTION_TYPES`.
- Also covered: the world actually changes the way each action says; drop's container and say's addressee are passed through; the player works; a refusal changes nothing but the log; event numbering continues across calls.
- `npm run check` passes.

## Notes

- No plans here (per the spec's scope limits); 067 uses this.
