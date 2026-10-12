import { compareStrings } from "@shared/records";
import { compareTime, timeOfDay, toTotalMinutes, type GameTime, type TimeOfDay } from "@sim/clock";
import type { MemoryRecord } from "@sim/memory/types";
import { block } from "../helpers";

// What the villager remembers, as a prompt section: the retrieved memories in the order they happened, each with when
// it was in words a person would use ("this morning", "yesterday evening", "3 days ago"), never a clock time.

/** Within this many minutes, a memory is "just now". */
export const JUST_NOW_MINUTES = 30;

const TODAY: Readonly<Record<TimeOfDay, string>> = {
  dawn: "at dawn today",
  morning: "this morning",
  midday: "at midday today",
  afternoon: "this afternoon",
  evening: "this evening",
  night: "tonight",
};

const YESTERDAY: Readonly<Record<TimeOfDay, string>> = {
  dawn: "yesterday at dawn",
  morning: "yesterday morning",
  midday: "yesterday at midday",
  afternoon: "yesterday afternoon",
  evening: "yesterday evening",
  night: "last night",
};

/**
 * When `then` was, seen from `now`, in words: "just now" (30 minutes or less), then by part of the day for today and
 * yesterday ("this morning", "yesterday evening", "last night"), then "2 days ago" and so on by calendar day. The small
 * hours of today count as last night. O(1).
 */
export function relativeTime(then: GameTime, now: GameTime): string {
  const minutes = toTotalMinutes(now) - toTotalMinutes(then);
  if (minutes <= JUST_NOW_MINUTES) return "just now";
  const days = now.day - then.day;
  const phase = timeOfDay(then);
  if (days === 0) return phase === "night" && then.minute < 12 * 60 ? "last night" : TODAY[phase];
  if (days === 1) return YESTERDAY[phase];
  return `${days} days ago`;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** One memory as a line: "- This morning: Tom waited 20 minutes, fishing. (4 times)". O(length of the text). */
export function memoryLine(
  memory: Pick<MemoryRecord, "time" | "text" | "count">,
  now: GameTime,
): string {
  const times = memory.count === undefined ? "" : ` (${memory.count} times)`;
  return `- ${capitalize(relativeTime(memory.time, now))}: ${memory.text}${times}`;
}

/**
 * The "What you remember" section for these memories, oldest first, or "" when there are none (so the prompt leaves
 * the section out). Time O(K log K) for K memories.
 */
export function memoryBlock(memories: readonly MemoryRecord[], now: GameTime): string {
  const ordered = [...memories].sort(
    (a, b) => compareTime(a.time, b.time) || compareStrings(a.id, b.id),
  );
  return block(
    "What you remember",
    ordered.map((memory) => memoryLine(memory, now)),
  );
}
