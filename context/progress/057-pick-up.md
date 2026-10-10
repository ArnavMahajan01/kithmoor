# 057 — Pick Up

- **Spec:** [057-pick-up.md](../feature-specs/03-actions/057-pick-up.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/pick-up.ts`: `checkPickUp(world, actorId, objectId)` returns the object or a rejection; `execPickUp` does it.
- An object can be taken if it is **visible where the actor is** (the same rule perception uses, `visibleObjectsAt`): lying here, or inside an open container here, and not hidden. So hidden things, things in a closed or locked container, things in another place, and things in someone else's hands are all `not_here`.
- Other refusals: `already_holding`, `too_heavy` (the `heavy` property), `hands_full` (the carry limit of 6), and `busy`. The order of checks is busy, already holding, not here, too heavy, hands full.
- On success the placement becomes `heldBy` the actor, a `picked_up` event records where it came from (e.g. `{ inside: obj:basket }`), and the actor is busy for **1 minute** ("picking up the candle"). The effect is immediate; the minute is how long until they can act again.
- A container is picked up with its contents (contents are derived from placements, so nothing else changes).

## Verified

- `pick-up.test.ts`: picking up moves the placement to `heldBy` (the spec's check).
- Each rejection has its own test: not here (other place, unknown object, in someone's hands), hidden (the child's ring), inside a locked reliquary and, once it is opened, allowed; inside a hidden container; too heavy (the reliquary); hands full; already holding; busy (walking or mid pick up).
- Also covered: the event's fields, busy for 1 minute then freed by the tick, items from an open container, whole containers, the player, nothing else changed, the world not mutated, and a refusal leaves the log empty.
- `npm run check` passes (532 tests).

## Notes

- No stealing rules (per the spec's scope limits): the world never asks whose something is.
