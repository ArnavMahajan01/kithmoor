import { PLAYER } from "../actors";
import { knows } from "../knowledge/knowledge";
import type { WorldState } from "../world";
import type { DailyProgress } from "./types";

// How close the player is (spec 178): of the facts the solution needs, how many the player holds. The tick keeps a
// record per day (`recordProgress`), which is what the director watches for a stall (spec 179).

export interface MysteryProgress {
  readonly known: number;
  readonly total: number;
  /** known / total, from 0 to 1; 0 when there is no mystery. */
  readonly fraction: number;
}

/** The required facts the player holds, out of all of them. O(R) for R required facts. */
export function mysteryProgress(world: WorldState): MysteryProgress {
  const required = world.mystery?.solution.requiredFactIds ?? [];
  const known = required.filter((id) => knows(world, PLAYER, id)).length;
  return {
    known,
    total: required.length,
    fraction: required.length === 0 ? 0 : known / required.length,
  };
}

/**
 * Returns a new world whose progress record has today's entry up to date: replaced if today is already there, added
 * otherwise. Unchanged without a mystery, or when today's entry is already right. O(D + R) for D days recorded.
 */
export function recordProgress(world: WorldState): WorldState {
  const mystery = world.mystery;
  if (mystery === null) return world;
  const { known, total } = mysteryProgress(world);
  const entry: DailyProgress = { day: world.time.day, known, total };
  const last = mystery.progress.at(-1);
  if (last && last.day === entry.day && last.known === known && last.total === total) return world;
  const kept = last?.day === entry.day ? mystery.progress.slice(0, -1) : mystery.progress;
  return { ...world, mystery: { ...mystery, progress: [...kept, entry] } };
}

/** What the record says the player knew by the end of `day` (or now, for today); undefined if not recorded. O(D). */
export function progressOn(world: WorldState, day: number): DailyProgress | undefined {
  return world.mystery?.progress.find((entry) => entry.day === day);
}
