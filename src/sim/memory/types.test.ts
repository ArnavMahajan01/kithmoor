import { describe, expect, it } from "vitest";
import { MemoryRecordSchema, MEMORY_TEXT_MAX_CHARS } from "./types";

const valid = {
  id: "mem:1",
  npcId: "npc:tom",
  time: { day: 1, minute: 400 },
  kind: "observation",
  text: "Mara picked up the rope.",
  importance: 3,
  subjects: ["npc:mara", "obj:rope"],
  sourceEventIds: ["evt:4"],
};

describe("MemoryRecordSchema", () => {
  it("accepts a well-formed memory", () => {
    expect(MemoryRecordSchema.parse(valid)).toEqual(valid);
  });

  it("rejects importance outside 1–10, and fractions", () => {
    for (const importance of [0, 11, -1, 2.5]) {
      expect(MemoryRecordSchema.safeParse({ ...valid, importance }).success, `${importance}`).toBe(
        false,
      );
    }
    for (const importance of [1, 10]) {
      expect(MemoryRecordSchema.safeParse({ ...valid, importance }).success).toBe(true);
    }
  });

  it("rejects an unknown kind, a bad id, empty or overlong text, and extra keys", () => {
    expect(MemoryRecordSchema.safeParse({ ...valid, kind: "dream" }).success).toBe(false);
    expect(MemoryRecordSchema.safeParse({ ...valid, id: "evt:1" }).success).toBe(false);
    expect(MemoryRecordSchema.safeParse({ ...valid, npcId: "player" }).success).toBe(false);
    expect(MemoryRecordSchema.safeParse({ ...valid, text: "  " }).success).toBe(false);
    expect(
      MemoryRecordSchema.safeParse({ ...valid, text: "x".repeat(MEMORY_TEXT_MAX_CHARS + 1) })
        .success,
    ).toBe(false);
    expect(MemoryRecordSchema.safeParse({ ...valid, mood: "sad" }).success).toBe(false);
  });

  it("accepts a merged count of 2 or more and a model score mark, nothing else", () => {
    expect(MemoryRecordSchema.safeParse({ ...valid, count: 4, scoredBy: "model" }).success).toBe(
      true,
    );
    expect(MemoryRecordSchema.safeParse({ ...valid, count: 1 }).success).toBe(false);
    expect(MemoryRecordSchema.safeParse({ ...valid, scoredBy: "code" }).success).toBe(false);
  });
});
