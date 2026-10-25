import type { NpcId } from "@shared/ids";
import { toTotalMinutes } from "@sim/clock";
import { THINK_SCHEDULE } from "@sim/think-schedule";
import type { WorldState } from "@sim/world";
import { nearbyLocations, npcPriority, type DistancePriority } from "./distance";
/** Configuration only: no alternative brain or simulated routine is introduced. */
export const THINKING_LOD_MULTIPLIERS: Readonly<Record<DistancePriority, number>> = {
  near: 1,
  far: 3,
};
export function distanceThinkGap(
  priority: DistancePriority,
  baseMinutes: number = THINK_SCHEDULE.gapMinutes.thought,
): number {
  if (!Number.isFinite(baseMinutes) || baseMinutes < 0)
    throw new RangeError("Invalid thinking gap");
  return baseMinutes * THINKING_LOD_MULTIPLIERS[priority];
}
/**
 * Extra distance eligibility for this round. Near NPCs retain normal sim triggers; player replies do not use this.
 * Read recent think-start events once, not once per NPC. Runtime map: O(D + degree). Stateless tools: O(E + D). Space O(D), E capped by the world log.
 * Starts older than the far interval cannot defer anyone, including when older events have been pruned.
 */
export function distanceThinkEligibility(
  world: WorldState,
  due: readonly NpcId[],
  baseMinutes?: number,
  lastThinkStarted?: ReadonlyMap<NpcId, number>,
): ReadonlySet<NpcId> {
  const nearby = nearbyLocations(world),
    now = toTotalMinutes(world.time);
  const interval = distanceThinkGap("far", baseMinutes);
  const allowed = new Set(due),
    waiting = new Set(due.filter((id) => npcPriority(world, id, nearby) === "far"));
  if (lastThinkStarted) {
    for (const id of waiting) {
      const started = lastThinkStarted.get(id);
      if (started !== undefined && now - started < interval) allowed.delete(id);
    }
    return allowed;
  }
  for (let i = world.events.length - 1; i >= 0 && waiting.size; i--) {
    const event = world.events[i];
    if (!event || now - toTotalMinutes(event.time) >= interval) break;
    if (
      event.type === "think_started" &&
      event.actorId !== "player" &&
      waiting.delete(event.actorId)
    )
      allowed.delete(event.actorId);
  }
  return allowed;
}
