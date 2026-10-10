# 070b — Viewer: Use, Plans, and Readable Events

Let the viewer use objects, queue plans, speak to someone, and read events as sentences, and show the rest of the phase in the demo. Continues 070; no later spec is renumbered.

## Implementation

1. In the inspector, add a **Use** control: choose an object (visible or carried) and what to use it on: nothing (the place), another object, someone here, or yourself. It calls the real `use` action.

2. Remove the reliquary hand-edit buttons, since the key and the reliquary can now be used for real. **Teleport** stays as the only hand edit.

3. Route every button through the action executor (`performAction`), so a refusal is recorded as an `action_rejected` event and a spoken line can interrupt a villager.

4. Give **Say** an optional addressee ("to everyone" or one person here), so speaking to someone can interrupt them.

5. Add plans: a **Queue as plan step** checkbox. With it ticked, the action buttons add a step to the selected villager's plan (up to 5) instead of doing it now. The inspector shows the plan, and a **Clear plan** button removes it. Stepping time runs the plan.

6. The events panel shows each event as a sentence (`describeEvent`, neutral narrator) instead of key and value text, and the old generic formatter is removed.

7. Add sections to `npm run demo` for using things, plans and interruption, and needs decay.

8. Add tests, and update the viewer and demo guides.

## Scope Limits

- no new rules; the viewer only calls what 062–070 built
- plans can be added to and cleared, not edited step by step

## Check When Done

- Mara uses the chapel key on the reliquary, then uses the reliquary, and the relic appears in the chapel's visible objects without any hand edit
- queueing three steps for Mara and stepping the clock runs them in order, and she is due to think when they are done
- Mara saying something to Tom while he waits two hours cuts his wait short
- the events panel reads like a story ("Mara picked up the candle.")
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
