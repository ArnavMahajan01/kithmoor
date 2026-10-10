# 107 — Thinking State

- **Spec:** [107-thinking-state.md](../feature-specs/05-npc-decisions/107-thinking-state.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `NpcState` gained `thinking: boolean` and `thinkingSince: GameTime | null`. The event union gained `think_started` and `think_finished` (with `ok`). `src/sim/thinking.ts` has `startThinking` and `finishThinking`; asking twice, or finishing someone who was not thinking, throws.
- `dueThinkers` leaves out villagers who are thinking, so they are not scheduled twice. The invariant checker reports `thinking` and `thinkingSince` disagreeing. `describeEvent` describes both events.

## Verified

- `thinking.test.ts` (8 tests), `scheduler.test.ts`, `events.test.ts`, `event-text.test.ts`, and the mind-loop tests. The spec's check: the events appear in the transcript (see the sample in `guides/05-npc-decisions/05-the-mind-loop.md`, produced by a real run).
- `npm run check` passes.

## Notes

- A world saved mid-thought would show the villager still thinking; the save system must clear that on load (noted in the tracker).
