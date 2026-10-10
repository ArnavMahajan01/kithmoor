# 061b — Viewer: Handling, Speaking, and Waiting

- **Spec:** [061b-viewer-actions.md](../feature-specs/03-actions/061b-viewer-actions.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- The inspector has new controls that call the real actions: **Pick up** (from what is visible there), **Drop** (what is carried, into "the ground" or a container), **Give** (what is carried, to someone here), **Say** (now the real `say`), and **Wait** (minutes and an activity label).
- The pickers are filled from the villager's surroundings, so you can only choose what exists. A picker with nothing to choose says so and turns its button off. Containers show "(closed)" where they are.
- A refusal shows the world's message with the villager's name ("Mara: The reliquary is closed."); a success says what happened ("Mara gives Chapel Key to Tom").
- The viewer's old `speak` dev action was removed. The remaining dev edits are Teleport and the reliquary buttons.
- `npm run demo` has two new sections: 11 (pick up, drop, give, with refusals) and 12 (speaking, a long line cut to 280 characters, and waiting).

## Verified

- `state.test.ts`: picking up the candle puts it in Mara's inventory and the chapel's visible list loses it; dropping into the locked reliquary shows "The reliquary is closed."; giving to Tom works when he is here and is refused with "That person isn't here." when he is elsewhere; a line said by Tom is heard (spec checks).
- Waiting 30 minutes makes the villager busy until 06:30 and the inspector shows the label; a wait of 1 minute becomes 5.
- `render.test.ts`: pickers are filled from surroundings, buttons turn off when there is nothing to choose, and object names are HTML-escaped. `view.test.ts`: the inspector's lists. `demo.test.ts`: the new sections' key lines.
- The dev server serves the changed viewer and action modules. `npm run check` passes (532 tests).

## Notes

- Opening and unlocking containers stays a dev edit until `use` exists.
