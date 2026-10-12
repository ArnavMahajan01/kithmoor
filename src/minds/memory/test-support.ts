// Helpers for minds memory tests only: a world where villagers already remember things.

import { memoryId, type NpcId } from "@shared/ids";
import type { GameTime } from "@sim/clock";
import { addMemory } from "@sim/memory/store";
import type { MemoryRecord, NewMemory } from "@sim/memory/types";
import type { WorldState } from "@sim/world";

/** Adds memories for `npcId`, each `[text, time, overrides]`, in order. */
export function remembering(
  world: WorldState,
  npcId: NpcId,
  entries: readonly (readonly [string, GameTime, Partial<NewMemory>?])[],
): WorldState {
  return entries.reduce(
    (next, [text, time, overrides]) =>
      addMemory(next, {
        npcId,
        time,
        kind: "observation",
        text,
        importance: 3,
        subjects: [],
        sourceEventIds: [],
        ...overrides,
      }),
    world,
  );
}

let made = 0;

/** A free-standing memory record, not in any world. */
export function record(
  npcId: NpcId,
  text: string,
  time: GameTime,
  overrides: Partial<MemoryRecord> = {},
): MemoryRecord {
  made += 1;
  return {
    id: memoryId(`mem:${1000 + made}`),
    npcId,
    time,
    kind: "observation",
    text,
    importance: 3,
    subjects: [],
    sourceEventIds: [],
    ...overrides,
  };
}
