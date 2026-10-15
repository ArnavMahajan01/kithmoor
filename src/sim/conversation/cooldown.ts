import type { NpcId } from "@shared/ids";
import { compareStrings } from "@shared/records";
import { compareTime, toTotalMinutes, type GameTime } from "../clock";
import type { WorldState } from "../world";
import { CONVERSATION_CONFIG } from "./config";

// The same two villagers shouldn't talk nonstop (spec 154). When a conversation ends, the time is kept for every pair
// of villagers in it; the pair can't start another until `cooldownMinutes` later. Only pairs of villagers have a
// cooldown: there is no limit per villager, and none on the player.

/** When each pair last finished a conversation, by `pairKey`. */
export type ConversationCooldowns = Readonly<Record<string, GameTime>>;

/** The key of a pair, the same whichever order they are given in: "npc:mara|npc:tom". O(1). */
export function pairKey(a: NpcId, b: NpcId): string {
  return [a, b].sort(compareStrings).join("|");
}

/** When the pair last finished talking, or null if they never have. O(1). */
export function lastTalked(
  world: Pick<WorldState, "conversationCooldowns">,
  a: NpcId,
  b: NpcId,
): GameTime | null {
  return world.conversationCooldowns[pairKey(a, b)] ?? null;
}

/** True if the pair may start a conversation now: never talked, or the cooldown has passed. O(1). */
export function cooledDown(
  world: Pick<WorldState, "conversationCooldowns" | "time">,
  a: NpcId,
  b: NpcId,
  cooldownMinutes: number = CONVERSATION_CONFIG.cooldownMinutes,
): boolean {
  const last = lastTalked(world, a, b);
  return last === null || toTotalMinutes(world.time) - toTotalMinutes(last) >= cooldownMinutes;
}

/** Returns a new world where every pair among `npcs` last talked now. Time O(P²) for P villagers (a handful). */
export function recordTalked(world: WorldState, npcs: readonly NpcId[]): WorldState {
  const cooldowns: Record<string, GameTime> = { ...world.conversationCooldowns };
  for (const [index, a] of npcs.entries()) {
    for (const b of npcs.slice(index + 1)) {
      if (a === b) continue;
      const key = pairKey(a, b);
      const before = cooldowns[key];
      if (before === undefined || compareTime(before, world.time) < 0) cooldowns[key] = world.time;
    }
  }
  return { ...world, conversationCooldowns: cooldowns };
}
