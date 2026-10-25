import type { LocationId, NpcId } from "@shared/ids";
import { performAction } from "@sim/actions/executor";
import { WAIT_MINUTES } from "@sim/actions/wait";
import { timeOfDay } from "@sim/clock";
import { appendEvent } from "@sim/event-log";
import { addMemory } from "@sim/memory/store";
import type { NpcProfile } from "@sim/npc-profile";
import { currentRoutine } from "@sim/routine";
import type { WorldState } from "@sim/world";
import { npcPriority } from "./distance";
export interface RoutineModeConfig {
  readonly farQueueThreshold: number;
  readonly waitMinutes: number;
}
export const ROUTINE_MODE: RoutineModeConfig = { farQueueThreshold: 4, waitMinutes: 30 };
export function routineModeConfig(patch?: Partial<RoutineModeConfig>): RoutineModeConfig {
  const value = { ...ROUTINE_MODE, ...patch };
  if (
    !Number.isInteger(value.farQueueThreshold) ||
    value.farQueueThreshold < 0 ||
    !Number.isInteger(value.waitMinutes) ||
    value.waitMinutes < WAIT_MINUTES.min ||
    value.waitMinutes > WAIT_MINUTES.max
  )
    throw new RangeError("Invalid routine mode config");
  return value;
}
/** Pinned goals are conservatively protected, including seed/director mystery goals. O(1) with a nearby set. */
export function canFollowRoutine(
  world: WorldState,
  id: NpcId,
  nearby?: ReadonlySet<LocationId>,
): boolean {
  return (
    !!world.npcs[id] &&
    npcPriority(world, id, nearby) === "far" &&
    world.npcs[id].pinnedGoals.length === 0
  );
}
export function shouldFollowRoutine(
  world: WorldState,
  id: NpcId,
  farQueueDepth: number,
  config: RoutineModeConfig,
  nearby?: ReadonlySet<LocationId>,
): boolean {
  return farQueueDepth > config.farQueueThreshold && canFollowRoutine(world, id, nearby);
}
/**
 * Starts an ordinary checked wait, then records a short code-authored memory of starting that activity.
 * It does not claim an interrupted interval was completed. No model summary or knowledge is invented.
 * Time O(cost of action + memory pruning), space O(world records copied).
 */
export function followRoutine(
  world: WorldState,
  id: NpcId,
  profile: NpcProfile,
  config: RoutineModeConfig,
): WorldState {
  const npc = world.npcs[id];
  if (!npc) throw new RangeError(`Unknown villager ${id}`);
  const routine = currentRoutine(profile, timeOfDay(world.time));
  let activity = routine?.activity ?? "keeping to the usual work";
  if (activity === "sleeping" && npc.location !== profile.homeId) activity = "resting";
  const performed = performAction(world, id, {
    type: "wait",
    minutes: config.waitMinutes,
    activity,
  });
  if (performed.rejection) return performed.world;
  const started = performed.events.find((event) => event.type === "waited");
  if (!started) return performed.world;
  const thought = "A quiet stretch of my usual work.";
  const current = performed.world.npcs[id]!;
  const recorded = appendEvent(
    {
      ...performed.world,
      npcs: {
        ...performed.world.npcs,
        [id]: { ...current, lastThought: thought, currentIntent: "Follow my routine" },
      },
    },
    {
      type: "thought",
      time: world.time,
      actorId: id,
      locationId: npc.location,
      text: thought,
      intent: "Follow my routine",
    },
  );
  return addMemory(recorded, {
    npcId: id,
    time: world.time,
    kind: "observation",
    text: `Routine: settled into ${started.activity}.`,
    importance: 2,
    subjects: [id],
    sourceEventIds: [started.id],
  });
}
