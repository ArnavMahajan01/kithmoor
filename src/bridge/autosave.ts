import { toTotalMinutes, type GameTime } from "@sim/clock";
export const AUTOSAVE_MINUTE = 6 * 60;
/** First tick crossing a dawn, including faster clocks that skip over the exact minute. O(1). */
export function crossedSaveDawn(before: GameTime, after: GameTime): boolean {
  const first = toTotalMinutes(before),
    last = toTotalMinutes(after);
  if (last <= first) return false;
  const latestDawn = (after.day - 1) * 1440 + AUTOSAVE_MINUTE;
  const crossed = latestDawn <= last ? latestDawn : latestDawn - 1440;
  return crossed > first && crossed <= last;
}
