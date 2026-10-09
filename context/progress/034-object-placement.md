# 034 — Object Placement

- **Spec:** [034-object-placement.md](../feature-specs/02-world-model/034-object-placement.md)
- **Status:** ✅ Done
- **Date:** 2026-09-28

## What was done

- `src/sim/placement.ts`:
  - `Placement` = `{ at: LocationId } | { heldBy: NpcId | "player" } | { inside: ObjectId }`, with `PlacementSchema` for content validation.
  - `ActorId` (`NpcId | "player"`) and the `PLAYER` constant.
  - `Placements` = `Record<ObjectId, Placement>`.
- There is no `WorldState` until 042, so `locationOf` takes `PlacementWorld`, the part of world state it reads:
  - `placements`
  - `npcs: Record<NpcId, { location }>`
  - `player: { location }`

  042's `WorldState` should keep those field names so it fits without changes.
- `locationOf(world, objectId)` → `Result<LocationId, string>`:
  - follows `inside` chains to the outermost container;
  - resolves `heldBy` to the holder's location;
  - returns an error for an unplaced object, an unknown holder, or a cycle.
  - Time and space O(nesting depth).

## Verified

- `placement.test.ts`: a coin in a box in a cart at the square resolves to the square (**two levels of nesting**).
- Also covered:
  - Held items resolve to the NPC's or player's location.
  - A container held by an NPC resolves to that NPC's location.
  - Errors for an unplaced object, an unknown holder, and a loop.
  - `PlacementSchema` accepts the three shapes and rejects wrong id kinds and mixed shapes.
  - The data round-trips through JSON.
- `npm run check` passes.

## Notes

- `ActorId`, `ActorIdSchema`, and `PLAYER` moved to `src/sim/actors.ts` in 037; `placement.ts` imports them from there.
- No moving objects (per the spec's scope limits).
