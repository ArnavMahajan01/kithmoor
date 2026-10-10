# 061b — Viewer: Handling, Speaking, and Waiting

Let the viewer perform the new actions through the real action functions, and show them in the demo. Continues 061; no later spec is renumbered.

## Implementation

1. In the inspector, add controls for the selected villager:
   - **Pick up**: choose from the objects visible where they are.
   - **Drop**: choose from what they carry, and optionally an open container to drop it into (otherwise it goes on the ground).
   - **Give**: choose what they carry and who is here.
   - **Say**: replace the old direct event with the real `say` action.
   - **Wait**: minutes and an activity label.

2. Each control calls the real action (`execPickUp`, `execDrop`, `execGive`, `execSay`, `execWait`). A refusal shows the world's message with the villager's name. A success shows what happened.

3. Extend the inspector view with the lists the pickers need: visible objects, carried objects, containers the villager can drop into, and who is here.

4. Remove the viewer's old `speak` dev action, now that `say` is real. The remaining dev edits are Teleport and the reliquary buttons.

5. Add sections to `npm run demo` showing a pick up, a drop into a container, a give, a spoken line heard by everyone here, and a wait, each with a refused case.

6. Add tests, and update the viewer and demo guides.

## Scope Limits

- no new rules; the viewer only calls what 057–061 built
- opening and unlocking containers stays a dev edit until `use` exists

## Check When Done

- picking up the candle as Mara moves it into her inventory and the map's "N visible" count for the chapel drops by one
- dropping something into the locked reliquary shows "The reliquary is closed."
- giving the rope to Tom while he is elsewhere shows "That person isn't here."
- a line said by Tom at the chapel is heard by Mara on her next Look and not by Elda
- waiting 30 minutes makes the villager busy for 30 minutes, and the inspector shows the activity label
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
