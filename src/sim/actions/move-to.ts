import { visitPlace } from "../player/journal";
import type { LocationId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import { IDLE_ACTIVITY, type ActorId } from "../actors";
import { advanceTime } from "../clock";
import { findRoute, type Route } from "../pathing";
import type { WorldState } from "../world";
import { checkCanAct, emit, requireActor, updateActor } from "./common";
import { reject, type Rejection } from "./rejection";
import type { ActionResult } from "./types";

// Walking: set off now, arrive when the route's minutes have passed. The actor stays where they started until
// they arrive; the tick finishes the walk (`completeMoveTo`) at the minute it ends.

/**
 * Can the actor go there? On success returns the route to take. Throws only if the actor doesn't exist.
 * Time O((L + E) log E) for the route search.
 */
export function checkMoveTo(
  world: WorldState,
  actorId: ActorId,
  to: LocationId,
): Result<Route, Rejection> {
  const actor = requireActor(world, actorId);
  const busy = checkCanAct(world, actor);
  if (busy) return err(busy);

  const destination = world.graph.locations[to];
  if (!destination) return err(reject("unknown_place", {}));
  if (actor.location === to) return err(reject("already_there", { place: destination.name }));

  const route = findRoute(world.graph, actor.location, to);
  if (!route.ok) return err(reject("unreachable", { place: destination.name }));
  return ok(route.value);
}

/**
 * Sets the actor off along the shortest route: they become busy until now plus the route's minutes, and a
 * `moved` event is added. Their location does not change until they arrive. A route that takes no time
 * finishes at once. Returns the rejection, with the world untouched, if they can't go.
 */
export function execMoveTo(world: WorldState, actorId: ActorId, to: LocationId): ActionResult {
  const check = checkMoveTo(world, actorId, to);
  if (!check.ok) return check;
  const { minutes } = check.value;

  const actor = requireActor(world, actorId);
  const from = actor.location;
  const destination = world.graph.locations[to];
  const walking = updateActor(world, actorId, {
    activity: `walking to ${destination?.name ?? to}`,
    busyUntil: advanceTime(world.time, minutes),
    pending: { type: "move_to", from, to },
  });
  const moved = emit(walking, {
    type: "moved",
    time: world.time,
    actorId,
    locationId: from,
    to,
    minutes,
  });
  if (minutes > 0) return ok(moved);

  const arrived = completeMoveTo(moved.world, actorId);
  return ok({ world: arrived, events: arrived.events.slice(arrived.events.length - 2) });
}

/**
 * Finishes a walk: the actor is now at the destination, free and idle, and an `arrived` event is added at the
 * minute the walk ended (which can be earlier than the world's time if a tick jumped past it).
 * Does nothing if the actor isn't mid-walk.
 */
export function completeMoveTo(world: WorldState, actorId: ActorId): WorldState {
  const actor = requireActor(world, actorId);
  const pending = actor.pending;
  if (pending?.type !== "move_to") return world;

  const finished = updateActor(world, actorId, {
    location: pending.to,
    activity: IDLE_ACTIVITY,
    busyUntil: null,
    pending: null,
  });
  const arrived = emit(finished, {
    type: "arrived",
    time: actor.busyUntil ?? world.time,
    actorId,
    locationId: pending.to,
    from: pending.from,
  }).world;
  return actorId === "player" ? visitPlace(arrived, pending.to) : arrived;
}
