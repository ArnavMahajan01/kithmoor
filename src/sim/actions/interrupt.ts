import type { NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { IDLE_ACTIVITY } from "../actors";
import type { WorldEvent } from "../events";
import { scheduleNextThink } from "../think-schedule";
import type { WorldState } from "../world";
import { updateActor } from "./common";
import { setPlan } from "./plan-state";

// Stopping what a villager is doing when something important happens. No model is involved: these are plain rules.

/**
 * True if any of these new events should break into what the villager is doing:
 * - someone else spoke to them directly, where they are;
 * - someone handed them something;
 * - someone on their `watchFor` list arrived where they are (the list is empty for now).
 * Their own actions never interrupt them. Time O(E * W) for E events and W watched people.
 */
export function shouldInterrupt(
  world: WorldState,
  npcId: NpcId,
  newEvents: readonly WorldEvent[],
): boolean {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  return newEvents.some((event) => {
    if (event.actorId === npcId) return false;
    switch (event.type) {
      case "said":
        return event.toId === npcId && event.locationId === npc.location;
      case "gave":
        return event.recipientId === npcId;
      case "arrived":
        return event.locationId === npc.location && npc.watchFor.includes(event.actorId);
      default:
        return false;
    }
  });
}

/**
 * Interrupts a villager: their plan is cleared and they are due to think straight away. If they are in the middle
 * of something with no ending to run (waiting, or finishing a pick up), that is cut short so they can think now.
 * A walk is not cancelled; they think when they arrive.
 */
export function interruptVillager(world: WorldState, npcId: NpcId): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  let next = setPlan(world, npcId, []);
  if (npc.busyUntil !== null && npc.pending === null) {
    next = updateActor(next, npcId, { busyUntil: null, activity: IDLE_ACTIVITY });
  }
  return scheduleNextThink(next, npcId, "interrupted");
}

/** Interrupts every villager the new events should interrupt, in id order. Time O(N * E) for N villagers. */
export function applyInterruptions(
  world: WorldState,
  newEvents: readonly WorldEvent[],
): WorldState {
  if (newEvents.length === 0) return world;
  let next = world;
  for (const id of sortedKeys(world.npcs)) {
    if (shouldInterrupt(next, id, newEvents)) next = interruptVillager(next, id);
  }
  return next;
}
