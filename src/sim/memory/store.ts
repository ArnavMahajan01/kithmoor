import { nextId, type MemoryId, type NpcId } from "@shared/ids";
import { PLAYER } from "../actors";
import { CONVERSATION_CONFIG } from "../conversation/config";
import { isMysteryObject } from "../objects";
import type { WorldState } from "../world";
import { pruneMemories } from "./prune";
import { IMPORTANCE_MAX, IMPORTANCE_MIN, type MemoryRecord, type NewMemory } from "./types";

// Each villager's memory stream: their memories, oldest first, kept in the world as plain data so they are saved,
// copied and compared with it. Only the functions here and in this folder change it.

/** Memories by villager. A villager with no entry remembers nothing yet. */
export type MemoryStreams = Readonly<Partial<Record<NpcId, readonly MemoryRecord[]>>>;

/** A villager's memories, oldest first. Empty if they have none. O(1). */
export function memoriesOf(
  world: Pick<WorldState, "memories">,
  npcId: NpcId,
): readonly MemoryRecord[] {
  return world.memories[npcId] ?? [];
}

/** Returns a new world whose memory stream for `npcId` is `memories`. O(N) for N villagers (the record is copied). */
export function withMemories(
  world: WorldState,
  npcId: NpcId,
  memories: readonly MemoryRecord[],
): WorldState {
  return { ...world, memories: { ...world.memories, [npcId]: memories } };
}

/**
 * Returns a new world with the memory added at the end of its villager's stream, under the next `mem:N` id, and the
 * stream cut back to the cap if it went over (`pruneMemories`). Throws if the villager is not in the world (a bug in
 * the caller). Never merges; `rememberObservation` (observe.ts) does that for observations.
 * Time O(K + N) for K memories of that villager and N villagers, plus O(K log K) when the cap is reached.
 */
export function addMemory(world: WorldState, record: NewMemory): WorldState {
  if (!world.npcs[record.npcId]) throw new RangeError(`Unknown villager ${record.npcId}`);
  const { id, counters } = nextId("mem", world.counters);
  const added = [...memoriesOf(world, record.npcId), { ...record, id }];
  const kept = pruneMemories(added, world.time, (objectId) => isMysteryObject(world, objectId));
  return withMemories({ ...world, counters }, record.npcId, kept);
}

/**
 * Returns a new world with one memory changed by `change`. Unknown villagers or ids leave the world as it is (the
 * memory may have been pruned meanwhile). Time O(K + N).
 */
export function updateMemory(
  world: WorldState,
  npcId: NpcId,
  memoryId: MemoryId,
  change: (memory: MemoryRecord) => MemoryRecord,
): WorldState {
  const memories = memoriesOf(world, npcId);
  const index = memories.findIndex((memory) => memory.id === memoryId);
  const found = memories[index];
  if (!found) return world;
  const next = [...memories];
  next[index] = change(found);
  return withMemories(world, npcId, next);
}

/**
 * Returns a new world with the model's importance score on one memory, marked `scoredBy: "model"` so it is not scored
 * again. A conversation with the player keeps at least `playerMemoryMinImportance` (spec 169). Throws for a score that is not a whole number 1–10 (the caller validates model output first). A memory that no
 * longer exists is skipped. Time O(K + N).
 */
export function setModelImportance(
  world: WorldState,
  npcId: NpcId,
  memoryId: MemoryId,
  importance: number,
): WorldState {
  if (!Number.isInteger(importance) || importance < IMPORTANCE_MIN || importance > IMPORTANCE_MAX) {
    throw new RangeError(
      `importance must be a whole number ${IMPORTANCE_MIN}–${IMPORTANCE_MAX}, got ${importance}`,
    );
  }
  return updateMemory(world, npcId, memoryId, (memory) => ({
    ...memory,
    // A conversation with the player never drops below its floor (spec 169), whatever the model says.
    importance:
      memory.kind === "conversation" && memory.subjects.includes(PLAYER)
        ? Math.max(importance, CONVERSATION_CONFIG.playerMemoryMinImportance)
        : importance,
    scoredBy: "model",
  }));
}
