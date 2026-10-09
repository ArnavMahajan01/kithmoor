# 052e — Dev Viewer: Inspector and Controls

Panels and controls on the viewer for looking inside a villager and poking the world. Continues 052d; no later spec is renumbered.

## Implementation

1. Clicking a villager (or a name in a list) selects them. A panel shows their state (place, activity, energy, hunger, mood, next think time, whether they are due), what they see and hear as the prompt text from `renderPerception`, and what they carry.

2. Show the "due to think" list from `dueThinkers`, the last 20 events, and the invariant check result (`checkInvariants`), updated after every change.

3. Events are drawn generically: time, type, actor, place, and the remaining fields as short `key: value` text. A new event type added later appears without changing the viewer.

4. Add controls that use the real sim functions wherever one exists:
   - step time (from 052d)
   - the selected villager "looks": `perceive` followed by `markPerceived`
   - schedule a think with a chosen reason (`thought`, `plan_finished`, `spoken_to`)
   - make the selected villager say a line (`appendEvent` with a `said` event)
   - move the selected villager to a chosen place, and open or lock the reliquary: edits made by hand, labelled "dev edit" in the page, because the actions phase doesn't exist yet

5. Put the world edits in `tools/viewer/dev-actions.ts` as pure functions that return a result, and the button logic in `tools/viewer/state.ts` (`ActionSchema` for what the page sends, `applyAction` for what each button does, never throwing). The page only calls these and redraws.

6. Add tests for the inspector view, the generic event drawing, and the dev actions.

## Scope Limits

- viewing and poking only: no saving, no replay, no model calls
- hand edits exist only until the actions phase; they are removed as real actions replace them

## Check When Done

- selecting Mara and pressing "look" shows what she hears, and pressing it again shows nothing new
- saying a line as Tom at the chapel is heard by Mara and not by Elda
- scheduling `spoken_to` for a villager puts only them in the due list
- the invariant panel lists a violation for a world that has one (tested with a hand-broken world); the dev edits themselves refuse input that would break the world, such as an unknown place
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
