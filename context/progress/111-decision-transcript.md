# 111 — Decision Transcript Lines

- **Spec:** [111-decision-transcript.md](../feature-specs/05-npc-decisions/111-decision-transcript.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `describeEvent` shows a `thought` in full to the neutral narrator and to the villager themselves: the thought, then "Intent: …", then "Plan:" with each step marked ✓ or ✗ and the reason, on indented lines. Other villagers still see only "Mara seemed lost in thought.". A failed think shows just `thought: "…"`. `think_started` and `think_finished` have their own lines. No colours.

## Verified

- `event-text.test.ts`: the spec's snapshot test of a sample decision (a two-step ✓ plan and three ✗ steps with reasons), the viewpoints, a decision with no steps, a failed think, and the thinking events. The sample transcript in the guide is produced by a real run.
- `npm run check` passes.

## Notes

- `describeEvent` returned one sentence before; a decision thought is now several lines. The viewer's event list collapses the line breaks.
