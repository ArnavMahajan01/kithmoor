# 056b — Viewer: Walk To

- **Spec:** [056b-viewer-walk.md](../feature-specs/03-actions/056b-viewer-walk.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- The viewer's own `Action`/`ActionSchema` were renamed `ViewerAction`/`ViewerActionSchema`, now that the sim has an `Action`.
- New **Walk to** button: the selected villager walks to the chosen place with `execMoveTo`. A refusal shows the rejection's message with the villager's name (`Mara: You are already at Mara's Cottage.`); a success shows who set off, where, and when they arrive.
- The old hand edit "Move here" is now **Teleport here** (action type `move` became `teleport`), so the two are not confused.
- A walking villager stays drawn where they started until they arrive; the inspector's "Doing" row shows where they're heading and when the walk ends.
- `npm run demo` has a new section 10, "Walking": Mara sets off for the square, nothing changes for seven minutes, then she arrives; a repeat walk and a walk to an unknown place are refused in words.

## Verified

- `tools/viewer/state.test.ts`: Walk leaves Mara at her cottage until the minutes pass, then she is at the chapel; the moved and arrived events appear in the events panel; "already there", "busy", and "unknown place" show the right messages; the invariants stay clean on every step; a villager must be selected.
- `demo.test.ts`: the walk shows nothing moving early, arrival at the right minute, and both refusals; all ten sections appear in order.
- `npm run check` passes (425 tests); the dev server serves the viewer's modules (including the new action code) with no errors.

## Notes

- The viewer guide and demo guide were updated.
