import type { ObjectId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import type { ActorId } from "../actors";
import { canCarryMore } from "../inventory";
import type { WorldObject } from "../objects";
import { visibleObjectsAt } from "../perception";
import type { WorldState } from "../world";
import { ACTION_MINUTES, checkCanAct, emit, requireActor, startBusy, thingPhrase } from "./common";
import { reject, type Rejection } from "./rejection";
import type { ActionResult } from "./types";

// Taking an object that is here. There are no ownership rules: whose it is is a social matter for the
// villagers, not the world.

/**
 * Can the actor pick this up? An object can be taken if it is visible where the actor is: lying here, or inside
 * an open container here, and not hidden. Anything else "isn't here" from the actor's point of view, including
 * things in another place, in a closed container, or in someone else's hands. On success returns the object.
 * Time O(P + V log V) for the visibility check.
 */
export function checkPickUp(
  world: WorldState,
  actorId: ActorId,
  objectId: ObjectId,
): Result<WorldObject, Rejection> {
  const actor = requireActor(world, actorId);
  const busy = checkCanAct(world, actor);
  if (busy) return err(busy);

  const thing = thingPhrase(world, objectId);
  const placement = world.placements[objectId];
  if (placement && "heldBy" in placement && placement.heldBy === actorId) {
    return err(reject("already_holding", { thing }));
  }
  const object = world.objects[objectId];
  if (!object || !visibleObjectsAt(world, actor.location).includes(objectId)) {
    return err(reject("not_here", { thing }));
  }
  if (object.properties.heavy === true) return err(reject("too_heavy", { thing }));
  if (!canCarryMore(world, actorId)) return err(reject("hands_full", {}));
  return ok(object);
}

/**
 * Picks the object up: it is now held by the actor, a `picked_up` event records where it came from, and the
 * actor is busy for a minute. Returns the rejection, with the world untouched, if they can't.
 */
export function execPickUp(world: WorldState, actorId: ActorId, objectId: ObjectId): ActionResult {
  const check = checkPickUp(world, actorId, objectId);
  if (!check.ok) return check;

  const from = world.placements[objectId];
  if (!from) return err(reject("not_here", { thing: thingPhrase(world, objectId) }));
  const actor = requireActor(world, actorId);
  const held: WorldState = {
    ...world,
    placements: { ...world.placements, [objectId]: { heldBy: actorId } },
  };
  const busy = startBusy(
    held,
    actorId,
    ACTION_MINUTES.pick_up,
    `picking up ${thingPhrase(world, objectId)}`,
  );
  return ok(
    emit(busy, {
      type: "picked_up",
      time: world.time,
      actorId,
      locationId: actor.location,
      objectId,
      from,
    }),
  );
}
