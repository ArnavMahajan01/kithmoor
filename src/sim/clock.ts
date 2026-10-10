// In-game time. Days start at 1; `minute` is the minute of that day (0–1439).
// Total minutes count from Day 1 00:00 = 0, so time math is plain integer arithmetic.

import { z } from "zod";

export const MINUTES_PER_DAY = 1440;

export interface GameTime {
  readonly day: number;
  readonly minute: number;
}

/** Validates time read from saves, events, and content. */
export const GameTimeSchema = z.strictObject({
  day: z.number().int().min(1),
  minute: z
    .number()
    .int()
    .min(0)
    .max(MINUTES_PER_DAY - 1),
}) satisfies z.ZodType<GameTime>;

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

/** Returns a new time `minutes` later. Time only moves forward. */
export function advanceTime(time: GameTime, minutes: number): GameTime {
  if (!Number.isInteger(minutes) || minutes < 0) {
    throw new RangeError(`Invalid minutes ${minutes}: expected an integer >= 0`);
  }
  return fromTotalMinutes(toTotalMinutes(time) + minutes);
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

export type TimeOfDay = "night" | "dawn" | "morning" | "midday" | "afternoon" | "evening";

/** The phases in the order a day runs through them (dawn first). Validates phase names from content. */
export const TIME_OF_DAY_ORDER = [
  "dawn",
  "morning",
  "midday",
  "afternoon",
  "evening",
  "night",
] as const satisfies readonly TimeOfDay[];

export const TimeOfDaySchema = z.enum(TIME_OF_DAY_ORDER);

export interface TimeOfDayStart {
  readonly phase: TimeOfDay;
  readonly start: number;
}

/** Start minute of each phase, in day order. Each phase runs until the next one starts; night wraps past midnight. */
export const TIME_OF_DAY_STARTS: readonly TimeOfDayStart[] = [
  { phase: "dawn", start: 5 * 60 },
  { phase: "morning", start: 7 * 60 },
  { phase: "midday", start: 11 * 60 },
  { phase: "afternoon", start: 13 * 60 },
  { phase: "evening", start: 18 * 60 },
  { phase: "night", start: 21 * 60 },
];

/** O(1): scans the six fixed phases. */
export function timeOfDay(time: GameTime): TimeOfDay {
  assertTime(time);
  let phase: TimeOfDay = "night"; // before dawn, night carries over from the previous day
  for (const entry of TIME_OF_DAY_STARTS) {
    if (time.minute < entry.start) break;
    phase = entry.phase;
  }
  return phase;
}
