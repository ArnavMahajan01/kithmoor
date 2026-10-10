import type { ObjectId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import type { ActorId } from "../actors";
import { isClosed, isContainer } from "../objects";
import { visibleObjectsAt } from "../perception";
import { contentsOf, type Placement } from "../placement";
import type { WorldState } from "../world";
import { ACTION_MINUTES, checkCanAct, emit, requireActor, startBusy, thingPhrase } from "./common";
import { reject, type Rejection } from "./rejection";
import type { ActionResult } from "./types";

/**
 * Can the actor put this down there? They must be holding it. With no `into` it goes on the ground here. With
 * `into`, that container must be here (visible, or held by the actor), be a container, be open, and have room.
 * On success returns where the object will end up.
 * Time O(P + V log V) for the visibility check.
 */
export function checkDrop(
  world: WorldState,
  actorId: ActorId,
  objectId: ObjectId,
  into?: ObjectId,
): Result<Placement, Rejection> {
  const actor = requireActor(world, actorId);
  const busy = checkCanAct(world, actor);
  if (busy) return err(busy);

  const placement = world.placements[objectId];
  if (!placement || !("heldBy" in placement) || placement.heldBy !== actorId) {
    return err(reject("not_holding", { thing: thingPhrase(world, objectId) }));
  }
  if (into === undefined) return ok({ at: actor.location });

  // An object can't go into itself.
  if (into === objectId) return err(reject("nothing_happens", {}));
  const thing = thingPhrase(world, into);
  const container = world.objects[into];
  const intoPlacement = world.placements[into];
  const withActor = intoPlacement && "heldBy" in intoPlacement && intoPlacement.heldBy === actorId;
  if (!container || !(withActor || visibleObjectsAt(world, actor.location).includes(into))) {
    return err(reject("not_here", { thing }));
  }
  if (!isContainer(container)) return err(reject("not_a_container", { thing }));
  if (isClosed(container)) return err(reject("closed", { thing }));
  if (container.capacity !== undefined && contentsOf(world, into).length >= container.capacity) {
    return err(reject("full", { thing }));
  }
  return ok({ inside: into });
}

/**
 * Puts the object down, on the ground here or inside the container, and emits a `dropped` event saying where it
 * went. Instant. Returns the rejection, with the world untouched, if they can't.
 */
export function execDrop(
  world: WorldState,
  actorId: ActorId,
  objectId: ObjectId,
  into?: ObjectId,
): ActionResult {
  const check = checkDrop(world, actorId, objectId, into);
  if (!check.ok) return check;

  const actor = requireActor(world, actorId);
  const to = check.value;
  const dropped: WorldState = {
    ...world,
    placements: { ...world.placements, [objectId]: to },
  };
  const busy = startBusy(dropped, actorId, ACTION_MINUTES.drop, "putting something down");
  return ok(
    emit(busy, {
      type: "dropped",
      time: world.time,
      actorId,
      locationId: actor.location,
      objectId,
      to,
    }),
  );
}
