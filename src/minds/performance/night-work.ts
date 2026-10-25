import type { GameTime } from "@sim/clock";

/** Heavy memory work prefers [00:00, 05:00); an explicit sleep transition may run it sooner. O(1). */
export function isHeavyWorkWindow(time: GameTime, sleepTransition = false): boolean {
  return sleepTransition || time.minute < 5 * 60;
}
