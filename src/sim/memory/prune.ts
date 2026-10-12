import { compareStrings } from "@shared/records";
import { compareTime, type GameTime } from "../clock";
import { MEMORY_CONFIG } from "./config";
import { recencyScore } from "./recency";
import type { MemoryRecord } from "./types";

// Keeps each villager's memory stream bounded, so retrieval stays cheap and saves stay small. When a stream is over
// the cap, the memories worth least (`importance × recency`) go first, observations before anything else. Reflections
// and memories about a mystery object are never dropped: they are what the villager has concluded, and what the game
// is about.

/** True if a memory must never be pruned. O(S) for S subjects. */
export function isProtectedMemory(
  memory: Pick<MemoryRecord, "kind" | "subjects">,
  isMystery: (id: string) => boolean,
): boolean {
  return memory.kind === "reflection" || memory.subjects.some(isMystery);
}

/** What a memory is worth keeping, at `now`. O(1). */
export function retentionScore(memory: MemoryRecord, now: GameTime): number {
  return memory.importance * recencyScore(memory, now);
}

/**
 * The stream with the least useful memories removed so that at most `cap` remain, in their original order. The ones
 * removed are unprotected memories (`isProtectedMemory`): observations first, then other kinds, each lowest
 * `importance × recency` first, then oldest, then lowest id. If every memory over the cap is protected, the stream is
 * left over the cap rather than losing one. Returns the same array when nothing has to go.
 * Time O(K log K) for K memories when over the cap, O(1) otherwise. Space O(K).
 */
export function pruneMemories(
  memories: readonly MemoryRecord[],
  now: GameTime,
  isMystery: (id: string) => boolean,
  cap: number = MEMORY_CONFIG.maxMemoriesPerNpc,
): readonly MemoryRecord[] {
  if (!Number.isInteger(cap) || cap < 0)
    throw new RangeError(`cap must be a whole number >= 0, got ${cap}`);
  const excess = memories.length - cap;
  if (excess <= 0) return memories;

  const candidates = memories
    .filter((memory) => !isProtectedMemory(memory, isMystery))
    .map((memory) => ({ memory, score: retentionScore(memory, now) }));
  candidates.sort(
    (a, b) =>
      Number(b.memory.kind === "observation") - Number(a.memory.kind === "observation") ||
      a.score - b.score ||
      compareTime(a.memory.time, b.memory.time) ||
      compareStrings(a.memory.id, b.memory.id),
  );
  const dropped = new Set(candidates.slice(0, excess).map(({ memory }) => memory.id));
  return memories.filter((memory) => !dropped.has(memory.id));
}
