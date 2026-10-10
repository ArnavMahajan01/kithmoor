# 056b — Viewer: Walk To

Let villagers walk in the dev viewer using the real `move_to` action, and show it in the demo. Continues 056; no later spec is renumbered.

## Implementation

1. In `tools/viewer/state.ts`, rename the viewer's own `Action` and `ActionSchema` to `ViewerAction` and `ViewerActionSchema`, because the sim now has an `Action` of its own.

2. Add a `walk` action: the selected villager walks to the chosen place using `execMoveTo`. A refused walk shows the rejection's message as the notice. A successful one shows who set off, where, and when they arrive.

3. In the inspector, add a **Walk to** button next to the place picker. Rename the existing hand edit "Move here" to **Teleport** so the two are not confused.

4. A walking villager stays drawn at the place they left until they arrive. The inspector's "Doing" row already shows what they are doing and when they are busy until.

5. Add a "Walking" section to `npm run demo`: a villager sets off, nothing changes until the minutes pass, then they arrive; a refused walk shows its message.

6. Add tests, and update the viewer and demo guides.

## Scope Limits

- only `move_to`; other actions get buttons as they are built
- no drawing of villagers part-way along a path

## Check When Done

- pressing Walk to for Mara with the chapel chosen leaves her at her cottage until the minutes pass, then she is at the chapel
- walking to the place she is already at shows "You are already at …"
- the invariant panel stays clean during and after a walk
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
