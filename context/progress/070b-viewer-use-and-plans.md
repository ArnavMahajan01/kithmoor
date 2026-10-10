# 070b — Viewer: Use, Plans, and Readable Events

- **Spec:** [070b-viewer-use-and-plans.md](../feature-specs/03-actions/070b-viewer-use-and-plans.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- New inspector controls: **Use** (an object, on nothing/the place, another object, someone here, or yourself), **Say** with a "to" picker, **Queue the button above as a plan step** (a checkbox) and **Clear plan**. The plan is shown as numbered steps.
- Every action button now goes through `performAction`, so a refusal is recorded as an `action_rejected` event and a line spoken to someone can interrupt them.
- The reliquary hand edits and `setObjectProperty` were removed. **Teleport** is the only hand edit left.
- The events panel shows sentences from `describeEvent` ("Mara picked up the candle."); the old key/value formatter was removed. `describeAction` writes plan steps as short phrases.
- `npm run demo` has sections 13 (using things), 14 (a plan, an interruption, and the story so far) and 15 (needs); section 6 now unlocks and opens the reliquary for real.

## Verified

- `state.test.ts`: Mara uses the key on the reliquary and then the reliquary, and the relic appears with no hand edit (spec check); a queued 3-step plan runs in order as the clock steps and Mara becomes due to think; a sixth step is refused ("plan is full"); Mara speaking to Tom cuts his two-hour wait short.
- `view.test.ts`, `render.test.ts`, and `demo.test.ts` cover the picker lists, the plan display, the sentences, and the new demo sections.
- The dev server serves the changed modules. `npm run check` passes (725 tests).

## Notes

- As before, I have not looked at the viewer in a browser.
