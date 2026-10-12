import { toTotalMinutes, type GameTime } from "../clock";
import { MEMORY_CONFIG } from "./config";
import type { MemoryRecord } from "./types";

// Newer memories matter more. Recency falls off exponentially with game time: it is multiplied by `decayPerHour` for
// every game hour since the memory (fractions of an hour count too), so it is 1 for a memory from now, about 0.89 a
// day later and about 0.43 a week later with the default 0.995.

/**
 * Recency of a memory at `now`, from 1 (now) down towards 0. A memory stamped after `now` counts as now. Throws for a
 * decay outside (0, 1], which is a mistake in the config. O(1).
 */
export function recencyScore(
  memory: Pick<MemoryRecord, "time">,
  now: GameTime,
  decayPerHour: number = MEMORY_CONFIG.recencyDecayPerHour,
): number {
  if (!(decayPerHour > 0 && decayPerHour <= 1)) {
    throw new RangeError(`decayPerHour must be in (0, 1], got ${decayPerHour}`);
  }
  const hours = Math.max(0, toTotalMinutes(now) - toTotalMinutes(memory.time)) / 60;
  return decayPerHour ** hours;
}
