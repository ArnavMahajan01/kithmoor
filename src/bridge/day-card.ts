import { TIME_OF_DAY_STARTS, toTotalMinutes, type GameTime } from "@sim/clock";
const DAWN_MINUTE = TIME_OF_DAY_STARTS.find(({ phase }) => phase === "dawn")!.start;
/** A forward crossing, including a tick that skips the precise dawn minute. Pure, O(1). */
export function crossedDawn(before: GameTime, after: GameTime): boolean {
  const first = toTotalMinutes(before),
    last = toTotalMinutes(after);
  if (last <= first) return false;
  const latest = (after.day - 1) * 1440 + DAWN_MINUTE;
  const dawn = latest <= last ? latest : latest - 1440;
  return dawn > first && dawn <= last;
}
