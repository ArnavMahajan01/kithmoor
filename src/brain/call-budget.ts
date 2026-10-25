import type { QueueAdmission } from "./queue";
import type { Priority } from "./types";

export const DEFAULT_MAX_CALLS_PER_GAME_HOUR = 60;
export interface CallBudgetConfig {
  readonly maxCallsPerGameHour: number;
}
export interface CallBudgetStats {
  readonly hour: number;
  readonly calls: number;
  readonly limit: number;
}
export interface CallBudget extends QueueAdmission {
  stats(): CallBudgetStats;
  /** Runtime counters reset when a saved world replaces the current session. */
  reset(): void;
}

/** Admission budget in game-clock hour buckets. No sim dependency, wall-clock timers or saved state. O(1). */
export function createCallBudget(
  gameMinute: () => number,
  config: CallBudgetConfig = { maxCallsPerGameHour: DEFAULT_MAX_CALLS_PER_GAME_HOUR },
): CallBudget {
  const limit = config.maxCallsPerGameHour;
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError("maxCallsPerGameHour must be a positive safe integer");
  let hour = -1,
    calls = 0;
  const current = () => {
    const minute = gameMinute();
    if (!Number.isFinite(minute) || minute < 0)
      throw new RangeError("game minute must be finite and nonnegative");
    const next = Math.floor(minute / 60);
    if (next !== hour) {
      hour = next;
      calls = 0;
    }
  };
  return {
    canStart(priority: Priority) {
      current();
      return priority === "player" || priority === "near" || calls < limit;
    },
    started() {
      current();
      calls++;
    },
    stats() {
      current();
      return { hour, calls, limit };
    },
    reset() {
      hour = -1;
      calls = 0;
    },
  };
}
