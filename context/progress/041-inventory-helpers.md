# 041 — Inventory Helpers

- **Spec:** [041-inventory-helpers.md](../feature-specs/02-world-model/041-inventory-helpers.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/inventory.ts`: `inventoryOf(world, actorId)` (objects held directly, sorted by id), `isHolding(world, actorId, objectId)` (O(1)), `canCarryMore(world, actorId)`, and `CARRY_LIMIT = 6`.
- Inventory is derived from placements every time; there is no inventory field anywhere else.
- Items inside a held container don't count, only what is held directly.

## Verified

- `inventory.test.ts`: lists held items sorted; leaves out items inside a held basket and items lying around; works for the player; changing a placement changes the inventory.
- `canCarryMore` is true at 5 items and false at 6 and 7, and counts only the asking actor's items.
- `world.test.ts` checks `WorldState` has no `inventory` field. `npm run check` passes.

## Notes

- No pick up or drop yet (per the spec's scope limits).
