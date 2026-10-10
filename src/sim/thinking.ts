import type { NpcId } from "@shared/ids";
import { appendEvent } from "./event-log";
import type { WorldState } from "./world";

// A villager waiting on a model call is `thinking`: the scheduler leaves them out of `dueThinkers` so they are not
// asked twice, and the transcript shows when the call went out and came back.

/**
 * Marks a villager as thinking since now and adds a `think_started` event. Throws if the id is not a villager, or if
 * they are already thinking (asking twice is a bug in the caller). Time O(N + M) for N villagers and M kept events.
 */
export function startThinking(world: WorldState, npcId: NpcId): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  if (npc.thinking) throw new RangeError(`${npcId} is already thinking`);
  const marked: WorldState = {
    ...world,
    npcs: { ...world.npcs, [npcId]: { ...npc, thinking: true, thinkingSince: world.time } },
  };
  return appendEvent(marked, {
    type: "think_started",
    time: world.time,
    actorId: npcId,
    locationId: npc.location,
  });
}

/**
 * Clears the thinking mark and adds a `think_finished` event; `ok` says whether the model answered. Throws if the
 * id is not a villager, or if they were not thinking. Time O(N + M).
 */
export function finishThinking(world: WorldState, npcId: NpcId, ok: boolean): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  if (!npc.thinking) throw new RangeError(`${npcId} was not thinking`);
  const cleared: WorldState = {
    ...world,
    npcs: { ...world.npcs, [npcId]: { ...npc, thinking: false, thinkingSince: null } },
  };
  return appendEvent(cleared, {
    type: "think_finished",
    time: world.time,
    actorId: npcId,
    locationId: npc.location,
    ok,
  });
}
