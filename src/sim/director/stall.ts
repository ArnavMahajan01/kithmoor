import type { WorldState } from "../world";
import { mysteryProgress, progressOn } from "../mystery/progress";
import { DIRECTOR_CONFIG } from "./config";

// Noticing when nothing is moving (spec 179): the player's progress hasn't changed for `stallDays` days, and the first
// days are over. Pure observation; what to do about it is nudge.ts.

/**
 * True if there is a mystery still being played, it is after `quietUntilDay`, and the player knows no more required
 * facts now than at the end of the day `stallDays` ago. False if that day wasn't recorded. O(D + R).
 */
export function isStalled(world: WorldState, config = DIRECTOR_CONFIG): boolean {
  if (world.mystery === null || world.outcome !== null) return false;
  const today = world.time.day;
  if (today <= config.quietUntilDay) return false;
  const then = progressOn(world, today - config.stallDays);
  return then !== undefined && mysteryProgress(world).known <= then.known;
}
