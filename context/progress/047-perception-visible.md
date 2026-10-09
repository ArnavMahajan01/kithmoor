# 047 — Perception: What an Actor Sees

- **Spec:** [047-perception-visible.md](../feature-specs/02-world-model/047-perception-visible.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/perception.ts`: `perceive(world, npcId)` returns `{ time, timeOfDay, location, objectsHere, actorsHere, carrying, heard, self }` (`heard` is 048). It holds ids and plain data; text is made in 049.
- `visibleObjectsAt(world, locationId)` finds what is in a room, sorted by id. It skips `hidden` objects and everything inside them, and everything inside a closed container (`isClosed`). Objects inside an open container, such as the tavern basket, are visible.
- Held objects are not listed as lying in the room. `actorsHere` lists everyone else with what they are doing, including the player. `carrying` comes from `inventoryOf`.
- An unknown villager id throws `RangeError`; it would be a bug in the caller.

## Verified

- `perception.test.ts`: hidden objects never appear (the ring at the river is invisible until `hidden` is cleared).
- The locked reliquary hides the relic; unlocking and opening it shows the relic, but locked-and-open or unlocked-but-shut still hides it. Nested containers need every container on the way open.
- Also covered: sorted output, held items, what the villager carries, other actors with activities, an empty room, the player, the world isn't changed.
- `npm run check` passes.
