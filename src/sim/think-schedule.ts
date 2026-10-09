import type { NpcId } from "@shared/ids";
import { advanceTime } from "./clock";
import type { NpcState } from "./npc-state";
import type { WorldState } from "./world";

// When a villager thinks next. All the timing lives in THINK_SCHEDULE, so tuning it is a one-place change.

/** Why the villager's next think is being scheduled. */
export type ThinkReason =
  /** They just finished thinking: wait the normal gap. */
  | "thought"
  /** Their plan is done: think again right away. */
  | "plan_finished"
  /** Someone spoke to them: think again right away. */
  | "spoken_to";

export const THINK_SCHEDULE = {
  /** In-game minutes until the next think, by reason. */
  gapMinutes: {
    thought: 30,
    plan_finished: 0,
    spoken_to: 0,
  },
} as const satisfies { gapMinutes: Record<ThinkReason, number> };

/**
 * Sets when a villager is next due to think. After a `thought` it also records that they just thought, which
 * is what decides which speech they have not yet heard. Throws if the id is not a villager in this world.
 * Time O(N) for N villagers (the record is copied), space O(N).
 */
export function scheduleNextThink(
  world: WorldState,
  npcId: NpcId,
  reason: ThinkReason,
): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);

  const updated: NpcState = {
    ...npc,
    nextThinkAt: advanceTime(world.time, THINK_SCHEDULE.gapMinutes[reason]),
    lastThinkAt: reason === "thought" ? world.time : npc.lastThinkAt,
  };
  return { ...world, npcs: { ...world.npcs, [npcId]: updated } };
}
