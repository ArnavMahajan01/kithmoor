import type { ObjectId } from "@shared/ids";
import { isBusy, PLAYER, type ActorId, type ActorState } from "../actors";
import { advanceTime } from "../clock";
import { appendEvent } from "../event-log";
import type { NewEvent } from "../events";
import type { WorldState } from "../world";
import { objectPhrase, reject, type Rejection } from "./rejection";
import type { ActionOutcome } from "./types";

// Small pieces every action shares.

/** The parts of an actor an action may change. */
export type ActorChanges = Partial<
  Pick<ActorState, "location" | "activity" | "busyUntil" | "pending">
>;

/** A copy of the world with one actor changed. Throws if there is no such actor: that is a bug in the caller. */
export function updateActor(world: WorldState, id: ActorId, changes: ActorChanges): WorldState {
  if (id === PLAYER) return { ...world, player: { ...world.player, ...changes } };
  const npc = world.npcs[id];
  if (!npc) throw new RangeError(`Unknown actor ${id}`);
  return { ...world, npcs: { ...world.npcs, [id]: { ...npc, ...changes } } };
}

/** The actor's current state. Throws if there is no such actor: that is a bug in the caller. */
export function requireActor(world: WorldState, id: ActorId): ActorState {
  const actor = id === PLAYER ? world.player : world.npcs[id];
  if (!actor) throw new RangeError(`Unknown actor ${id}`);
  return actor;
}

/**
 * Adds events to the log in order and returns the new world with the events that were added (with their ids).
 * Time O(E * M) for E events and a log of M events (see `appendEvent`).
 */
export function emit(world: WorldState, ...events: NewEvent[]): ActionOutcome {
  let next = world;
  for (const event of events) next = appendEvent(next, event);
  return { world: next, events: next.events.slice(next.events.length - events.length) };
}

/**
 * How long each action keeps the actor busy, in minutes. The effect of the action happens at once; this is how
 * long until they can act again. Walking and waiting take as long as their own arguments say. Drop and give are
 * instant. This is the one place to change those numbers.
 */
export const ACTION_MINUTES = { pick_up: 1, drop: 0, give: 0, say: 1 } as const;

/** A rejection if the actor can't start something new because they are still busy, else nothing. O(1). */
export function checkCanAct(world: WorldState, actor: ActorState): Rejection | undefined {
  if (actor.offMap) return reject("not_present", { who: "that person" });
  return isBusy(actor, world.time) || actor.pending !== null ? reject("busy", {}) : undefined;
}

/**
 * Makes the actor busy for `minutes` with a label for what they are doing. Zero minutes changes nothing. This is
 * for actions whose effect already happened; the tick frees the actor when the time is up. O(N) villagers.
 */
export function startBusy(
  world: WorldState,
  actorId: ActorId,
  minutes: number,
  activity: string,
): WorldState {
  if (minutes <= 0) return world;
  return updateActor(world, actorId, {
    busyUntil: advanceTime(world.time, minutes),
    activity,
    pending: null,
  });
}

/** "the candle" for an object, or "that" if there is no such object, for use in a rejection. O(1). */
export function thingPhrase(world: WorldState, objectId: ObjectId): string {
  const object = world.objects[objectId];
  return object ? objectPhrase(object.name) : "that";
}

/**
 * Trims text and cuts it to at most `max` characters (whole characters, never half of an emoji), then trims
 * the end again. O(length).
 */
export function clipText(text: string, max: number): string {
  const characters = Array.from(text.trim());
  return characters.length <= max
    ? characters.join("")
    : characters.slice(0, max).join("").trimEnd();
}
