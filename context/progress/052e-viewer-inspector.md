# 052e — Dev Viewer: Inspector and Controls

- **Spec:** [052e-viewer-inspector.md](../feature-specs/02-world-model/052e-viewer-inspector.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- Clicking a villager (on the map or in the picker) shows their role, place, activity (and busy time), energy and hunger, mood, next think time (and whether they are due), what they carry, and what they would see and hear right now as prompt text.
- Side panels: who is due to think, the last 20 events (newest first), and the invariant check. Events are drawn from whatever fields they have, with ids inside them shown as names, so a new event type needs no viewer change.
- Controls: Look (`perceive` then `markPerceived`), Schedule think (`thought`, `plan_finished`, `spoken_to`), Say (a real `said` event), and the hand edits Move here, Open reliquary, and Lock reliquary, labelled "Dev edit".
- `tools/viewer/dev-actions.ts`: `moveVillager`, `speak`, `setObjectProperty` (checks the name and kind against the property vocabulary), and `look`, each returning a `Result`. `tools/viewer/state.ts`: `ActionSchema` (Zod, for what the page sends as strings) and `applyAction`, which turns any failure into a one-line notice instead of throwing.

## Verified

- `state.test.ts`: select Mara and Look shows what she hears; Look again shows `You heard: nothing`.
- Tom saying a line at the chapel is heard by Mara and not by Elda; scheduling `spoken_to` puts only that villager in the due list; a normal think makes them due again 30 minutes later.
- Opening the reliquary shows the relic to Mara and locking hides it; moving to an unknown place is refused and leaves the world valid.
- `ActionSchema` accepts the page's string input and rejects bad ids, zero or fractional minutes, unknown types, and empty input; every action that needs a selected villager says so instead of doing anything.
- `view.test.ts`: the event formatter handles all 11 event types plus an invented one, and shows no raw ids (a test caught nested ids in `picked_up` leaking, now fixed). The inspector view returns null for a non-villager and does not mark speech as heard.
- `npm run check` passes (369 tests).

## Notes

- Changed in 070b: the generic `formatEvent` was replaced by sentences from `describeEvent`, and the reliquary hand edits and `setObjectProperty` were removed now that `use` exists.
- Changed in 061b: **Say** now uses the real `say` action (so it takes a minute and can be refused), and the `speak` dev action was removed.
- Renamed in 056b: the viewer's `ActionSchema`/`Action` are now `ViewerActionSchema`/`ViewerAction`, and the "Move here" hand edit is now "Teleport here" (alongside a real "Walk to").
- The spec's "break the world with a dev edit" check is covered with a hand-broken world instead, because the dev edits refuse input that would break it. The spec text was changed to say so.
- The hand edits (move, reliquary) stand in for actions and should be removed when the actions phase adds the real ones.
