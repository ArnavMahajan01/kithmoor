import { describe, expect, it } from "vitest";
import { RELIC } from "@content/objects";
import { memoryId } from "@shared/ids";
import { starterWorld } from "../test-world";
import { isMysteryObject } from "../objects";
import { MEMORY_CONFIG } from "./config";
import { isProtectedMemory, pruneMemories } from "./prune";
import { addMemory, memoriesOf } from "./store";
import { mara, newMemory } from "./test-support";
import type { MemoryRecord } from "./types";

const world = starterWorld();
const isMystery = (id: string) => isMysteryObject(world, id);
const now = { day: 2, minute: 0 };

let next = 0;
const memory = (overrides: Partial<MemoryRecord> = {}): MemoryRecord => {
  next += 1;
  return { ...newMemory(mara, { day: 1, minute: 600 }), id: memoryId(`mem:${next}`), ...overrides };
};

describe("pruneMemories", () => {
  it("caps each villager at 400 by default", () => {
    expect(MEMORY_CONFIG.maxMemoriesPerNpc).toBe(400);
  });

  it("returns the same array when under the cap", () => {
    const memories = [memory(), memory()];
    expect(pruneMemories(memories, now, isMystery, 2)).toBe(memories);
  });

  it("drops the lowest importance × recency first, and keeps the order of the rest", () => {
    const dull = memory({ importance: 2 });
    const old = memory({ importance: 5, time: { day: 1, minute: 0 } });
    const keen = memory({ importance: 5 });
    const kept = pruneMemories([keen, dull, old], now, isMystery, 2);
    expect(kept).toEqual([keen, old]);
    expect(pruneMemories([keen, dull, old], now, isMystery, 1)).toEqual([keen]);
  });

  it("drops observations before other kinds, whatever their score", () => {
    const refusal = memory({ kind: "rejection", importance: 1 });
    const observation = memory({ importance: 9 });
    expect(pruneMemories([refusal, observation], now, isMystery, 1)).toEqual([refusal]);
  });

  it("never drops reflections or memories about a mystery object, even over the cap", () => {
    const belief = memory({ kind: "reflection", importance: 1 });
    const relic = memory({ importance: 1, subjects: [RELIC] });
    const plain = memory({ importance: 9 });
    expect(pruneMemories([belief, relic, plain], now, isMystery, 1)).toEqual([belief, relic]);
    expect(isProtectedMemory(belief, isMystery)).toBe(true);
    expect(isProtectedMemory(relic, isMystery)).toBe(true);
    expect(isProtectedMemory(plain, isMystery)).toBe(false);
  });

  it("breaks ties by age, then id, so the result is always the same", () => {
    const a = memory();
    const b = memory();
    expect(pruneMemories([b, a], now, isMystery, 1)).toEqual([b]);
  });

  it("rejects a cap that is not a whole number >= 0", () => {
    expect(() => pruneMemories([], now, isMystery, -1)).toThrow(RangeError);
  });
});

describe("addMemory with the cap", () => {
  it("never lets a stream grow past 400 unprotected memories", () => {
    let w = world;
    for (let i = 0; i < MEMORY_CONFIG.maxMemoriesPerNpc + 25; i += 1) {
      w = addMemory(w, newMemory(mara, w.time, { text: `Thing ${i}.`, importance: 1 + (i % 10) }));
    }
    const memories = memoriesOf(w, mara);
    expect(memories).toHaveLength(MEMORY_CONFIG.maxMemoriesPerNpc);
    expect(memories.filter((m) => m.importance === 1).length).toBeLessThan(40);
  });
});
