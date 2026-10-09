import type { ObjectId } from "@shared/ids";
import { compareStrings, entriesOf } from "@shared/records";
import type { ActorId } from "./actors";
import type { PlacementWorld } from "./placement";

// What an actor is carrying. Always derived from placements, never stored a second time on the actor,
// so the two can't disagree. Picking up and dropping come with the actions phase.

/** The most things an actor can hold at once. */
export const CARRY_LIMIT = 6;

type InventoryWorld = Pick<PlacementWorld, "placements">;

/**
 * Objects the actor is holding directly (not what is inside a held container), sorted by id.
 * Time O(P + K log K) for P placements and K held items, space O(K).
 */
export function inventoryOf(world: InventoryWorld, actorId: ActorId): ObjectId[] {
  const held: ObjectId[] = [];
  for (const [id, placement] of entriesOf(world.placements)) {
    if ("heldBy" in placement && placement.heldBy === actorId) held.push(id);
  }
  return held.sort(compareStrings);
}

/** O(1). */
export function isHolding(world: InventoryWorld, actorId: ActorId, objectId: ObjectId): boolean {
  const placement = world.placements[objectId];
  return placement !== undefined && "heldBy" in placement && placement.heldBy === actorId;
}

/** True if the actor holds fewer than `CARRY_LIMIT` items. Time O(P), space O(K). */
export function canCarryMore(world: InventoryWorld, actorId: ActorId): boolean {
  return inventoryOf(world, actorId).length < CARRY_LIMIT;
}
