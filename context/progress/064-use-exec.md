# 064 — Use Execution

- **Spec:** [064-use-exec.md](../feature-specs/03-actions/064-use-exec.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/use.ts`: `checkUse(world, actorId, objectId, targetId?)` and `execUse`.
- The object must be held by the actor or visible where they are. The target is, depending on what is given: nothing (the **place** the actor is in, matched on its tags, e.g. "water" or "work"), another object held or here, the actor themselves (tags `self` and `person`), or someone else who is here (tag `person`).
- No matching rule gives `nothing_happens` (the referee may handle that later). Other refusals: `busy`, `not_here`, `not_present`.
- Applying a rule emits, in order: `used` (with the rule's message filled in), one `property_changed` per property that actually changed (a no-op change emits nothing), and `consumed` if the rule uses the object up. Then the user's hunger and energy change (villagers only) and they are busy for the rule's minutes.
- Rules are part of the world so the executor needs no extra argument: `WorldState.useRules`, and `createWorld({ ..., useRules })` (default none; duplicate rule ids are an error).
- New supporting pieces: the `used` event gained `result` (the narration), a new `consumed` event type was added, and a new placement `{ gone: true }` means used up. `locationOf` reports a gone object as gone, `validatePlacements` accepts it, and nothing sees or counts it.

## Verified

- `use.test.ts` (with small rules written in the test): effects change properties and emit the events (the spec's check). The target's property changes when the rule says so.
- `here` effects reveal hidden objects at the user's place only. Messages name the place, an object, yourself, and other people. Consuming removes the object from sight, inventory, and location. Hunger drops and is clamped at 0. Time: busy for the rule's minutes, and not at all for a rule that takes none.
- Each refusal has a test (not here, not present, nothing happens, busy), and the world is unchanged on a refusal. `placement.test.ts` covers the `gone` placement.
- `npm run check` passes.

## Notes

- No referee call here (per the spec's scope limits). Don't write a rule that consumes a container that has things inside it: they would be left inside something that is gone.
