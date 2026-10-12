import type { ObjectId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import { getActor, PLAYER, type ActorId } from "../actors";
import { canCarryMore } from "../inventory";
import { applyRelationshipRule } from "../relationships";
import type { WorldState } from "../world";
import { ACTION_MINUTES, checkCanAct, emit, requireActor, startBusy, thingPhrase } from "./common";
import { reject, type Rejection } from "./rejection";
import type { ActionResult } from "./types";

// Handing something to someone here. The recipient always accepts for now; refusing a gift is an open question.
// A villager who is given something likes the giver a little more (the `gift` rule in relationships.ts).

/**
 * Can the actor give this to that person? They must be holding it, the recipient must be someone else who is
 * here, and the recipient must have a free hand. Time O(P) to count what the recipient carries.
 */
export function checkGive(
  world: WorldState,
  actorId: ActorId,
  objectId: ObjectId,
  recipientId: ActorId,
): Result<undefined, Rejection> {
  const actor = requireActor(world, actorId);
  const busy = checkCanAct(world, actor);
  if (busy) return err(busy);

  const placement = world.placements[objectId];
  if (!placement || !("heldBy" in placement) || placement.heldBy !== actorId) {
    return err(reject("not_holding", { thing: thingPhrase(world, objectId) }));
  }
  if (recipientId === actorId) return err(reject("nothing_happens", {}));
  const recipient = getActor(world, recipientId);
  if (!recipient || recipient.location !== actor.location) {
    return err(reject("not_present", { who: "that person" }));
  }
  if (!canCarryMore(world, recipientId)) return err(reject("recipient_hands_full", {}));
  return ok(undefined);
}

/**
 * Moves the object from the giver's hands to the recipient's and emits a `gave` event. Instant. A villager who receives
 * it gains affection for the giver (`RELATIONSHIP_RULES.gift`). Returns the rejection, with the world untouched, if it
 * can't be done.
 */
export function execGive(
  world: WorldState,
  actorId: ActorId,
  objectId: ObjectId,
  recipientId: ActorId,
): ActionResult {
  const check = checkGive(world, actorId, objectId, recipientId);
  if (!check.ok) return check;

  const actor = requireActor(world, actorId);
  const given: WorldState = {
    ...world,
    placements: { ...world.placements, [objectId]: { heldBy: recipientId } },
  };
  const busy = startBusy(given, actorId, ACTION_MINUTES.give, "handing something over");
  const grateful =
    recipientId !== PLAYER ? applyRelationshipRule(busy, recipientId, actorId, "gift") : busy;
  return ok(
    emit(grateful, {
      type: "gave",
      time: world.time,
      actorId,
      locationId: actor.location,
      objectId,
      recipientId,
    }),
  );
}
