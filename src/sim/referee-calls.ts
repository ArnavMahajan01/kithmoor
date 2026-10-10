import type { NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import type { WorldState } from "./world";

// How often the referee (a model that judges odd ideas, see src/minds/referee) has been asked, per day and per
// villager. Only counts live here: whether to call, and the call itself, are the minds' business. The counts are
// plain data in the world so they are saved with it, and a budget per villager per day can read them (spec 117).

/** Calls by day, then by villager. The day is the key as text, because JSON object keys are text. */
export type RefereeCalls = Readonly<Record<string, Readonly<Partial<Record<NpcId, number>>>>>;

const dayKey = (day: number): string => String(day);

/** How many times `npcId` has been judged on `day`. O(1). */
export function refereeCallsFor(world: WorldState, day: number, npcId: NpcId): number {
  return world.refereeCalls[dayKey(day)]?.[npcId] ?? 0;
}

/** How many referee calls were made for anyone on `day`. O(N) for N villagers. */
export function refereeCallsOn(world: WorldState, day: number): number {
  const byNpc = world.refereeCalls[dayKey(day)] ?? {};
  return sortedKeys(byNpc).reduce((sum, id) => sum + (byNpc[id] ?? 0), 0);
}

/**
 * Returns a new world with one more referee call counted for `npcId` on the world's current day. Pure.
 * Throws if the villager is not in the world, which is a bug in the caller. O(N) for N villagers (the day's counts
 * are copied).
 */
export function recordRefereeCall(world: WorldState, npcId: NpcId): WorldState {
  if (!world.npcs[npcId]) throw new RangeError(`Unknown villager ${npcId}`);
  const key = dayKey(world.time.day);
  const today = world.refereeCalls[key] ?? {};
  return {
    ...world,
    refereeCalls: {
      ...world.refereeCalls,
      [key]: { ...today, [npcId]: (today[npcId] ?? 0) + 1 },
    },
  };
}
