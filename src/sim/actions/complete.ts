import { assertNever } from "@shared/assert-never";
import { IDLE_ACTIVITY, type ActorId } from "../actors";
import type { WorldState } from "../world";
import { requireActor, updateActor } from "./common";
import { completeMoveTo } from "./move-to";

/**
 * Finishes whatever the actor was doing: runs the action's ending (a walk arrives and says so), or just frees
 * them if nothing was recorded. Does nothing for an actor who isn't busy. The tick calls this for each actor
 * whose time is up, in the order they finished.
 */
export function completeAction(world: WorldState, actorId: ActorId): WorldState {
  const actor = requireActor(world, actorId);
  if (actor.busyUntil === null) return world;
  if (actor.pending === null) {
    return updateActor(world, actorId, { busyUntil: null, activity: IDLE_ACTIVITY });
  }
  switch (actor.pending.type) {
    case "move_to":
      return completeMoveTo(world, actorId);
    default:
      return assertNever(actor.pending.type);
  }
}
