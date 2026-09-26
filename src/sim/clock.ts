// In-game time. Days start at 1; `minute` is the minute of that day (0–1439).
// Total minutes count from Day 1 00:00 = 0, so time math is plain integer arithmetic.

export const MINUTES_PER_DAY = 1440;

export interface GameTime {
  readonly day: number;
  readonly minute: number;
}

function assertTime(time: GameTime): void {
  const { day, minute } = time;
  if (!Number.isInteger(day) || day < 1) {
    throw new RangeError(`Invalid day ${day}: expected an integer >= 1`);
  }
  if (!Number.isInteger(minute) || minute < 0 || minute >= MINUTES_PER_DAY) {
    throw new RangeError(`Invalid minute ${minute}: expected an integer 0–${MINUTES_PER_DAY - 1}`);
  }
}

export function toTotalMinutes(time: GameTime): number {
  assertTime(time);
  return (time.day - 1) * MINUTES_PER_DAY + time.minute;
}

export function fromTotalMinutes(total: number): GameTime {
  if (!Number.isInteger(total) || total < 0) {
    throw new RangeError(`Invalid total minutes ${total}: expected an integer >= 0`);
  }
  return {
    day: Math.floor(total / MINUTES_PER_DAY) + 1,
    minute: total % MINUTES_PER_DAY,
  };
}

/** Negative if `a` is earlier, 0 if equal, positive if `a` is later. */
export function compareTime(a: GameTime, b: GameTime): number {
  return toTotalMinutes(a) - toTotalMinutes(b);
}

/** e.g. `Day 3, 07:40`. */
export function formatTime(time: GameTime): string {
  assertTime(time);
  const hh = String(Math.floor(time.minute / 60)).padStart(2, "0");
  const mm = String(time.minute % 60).padStart(2, "0");
  return `Day ${time.day}, ${hh}:${mm}`;
}
