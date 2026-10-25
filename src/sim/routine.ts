import { TIME_OF_DAY_ORDER, type TimeOfDay } from "./clock";
import type { NpcProfile, RoutineEntry } from "./npc-profile";

// A villager's habits through the day. Normally hints for judgement. Under queue pressure, offscreen routine mode can use the activity directly.

/** O(1): the order is six phases long. */
const indexOf = (phase: TimeOfDay): number => TIME_OF_DAY_ORDER.indexOf(phase);

/**
 * The habit that applies in this part of the day: the entry whose `from` is the latest one not after it. Before the
 * villager's first entry of the day, the last entry still applies, because a day runs on from the night before.
 * Null if the villager has no routine. Time O(R) for R entries, space O(1).
 */
export function currentRoutine(
  profile: Pick<NpcProfile, "routine">,
  phase: TimeOfDay,
): RoutineEntry | null {
  let applying: RoutineEntry | null = null;
  let latest: RoutineEntry | null = null;
  for (const entry of profile.routine ?? []) {
    const index = indexOf(entry.from);
    if (index <= indexOf(phase) && (applying === null || index > indexOf(applying.from))) {
      applying = entry;
    }
    if (latest === null || index > indexOf(latest.from)) latest = entry;
  }
  return applying ?? latest;
}
