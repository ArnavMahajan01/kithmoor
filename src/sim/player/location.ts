import { visitPlace } from "./journal";
import type { LocationId } from "@shared/ids";
import { err, ok } from "@shared/result";
import { PLAYER, IDLE_ACTIVITY } from "../actors";
import { emit, updateActor } from "../actions/common";
import { reject } from "../actions/rejection";
import type { ActionResult } from "../actions/types";
import { activeConversationOf, endConversation } from "../conversation/session";
import type { WorldState } from "../world";

/**
 * Render-side walking reports a player-only arrival, without simulated travel time (233).
 * O(E + C + N) for event-log copying and ending a conversation; unchanged locations are O(1).
 */
export function setPlayerLocation(world: WorldState, to: LocationId): ActionResult {
  if (!world.graph.locations[to]) return err(reject("unknown_place", {}));
  const from = world.player.location;
  if (from === to && world.player.pending === null) return ok({ world, events: [] });
  const marker = world.events.length;
  const conversation = activeConversationOf(world, PLAYER);
  let next = conversation && from !== to ? endConversation(world, conversation.id, "left") : world;
  next = updateActor(next, PLAYER, {
    location: to,
    pending: null,
    busyUntil: null,
    activity: IDLE_ACTIVITY,
  });
  next = visitPlace(next, to);
  next = emit(
    next,
    { type: "moved", time: world.time, actorId: PLAYER, locationId: from, to, minutes: 0 },
    { type: "arrived", time: world.time, actorId: PLAYER, locationId: to, from },
  ).world;
  return ok({ world: next, events: next.events.slice(marker) });
}
