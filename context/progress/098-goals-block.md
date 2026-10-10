# 098 — Goals Block

- **Spec:** [098-goals-block.md](../feature-specs/05-npc-decisions/098-goals-block.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `NpcState` gained `goals: string[]` (at most 5, `GOALS_MAX`), set from the profile's `startingGoals` by `createNpcState`. `startingGoals` itself is now limited to 5 in the profile schema, and the invariant checker reports more than 5.
- `src/minds/prompts/blocks/goals.ts`: `goalsBlock(state, habit?)` lists the goals, or says "No particular plans." when there are none, and adds the current habit (see 108).
- Goals change only through reflection (memory phase) or the mystery seed; nothing in this phase changes them.

## Verified

- `goals.test.ts` (5 tests): empty goals render as "No particular plans.", the list, the habit, and a snapshot for the three starters. `npc-state.test.ts` (goals copied, capped at 5, not shared with the profile), `npc-profile.test.ts` (the limit), `invariants.test.ts`.
- `npm run check` passes.

## Notes

- Two starter goals were reworded so they read in the second person ("Keep the village's trust", "Look after the regulars"), because they go straight into a prompt. A test now checks no starter goal says her / his / she / he.
