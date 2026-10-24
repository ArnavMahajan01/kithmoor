import { describe, expect, it } from "vitest";
import { startingWorld } from "@bridge/starting-world";
import { hashWorld } from "@sim/hash";
import { addNote } from "@sim/player/journal";
import { tick } from "@sim/scheduler";
import { restoreRng } from "@shared/rng";
import { deserializeSave, serializeSave } from "./serialize";

describe("save JSON", () => {
  it("round trips a progressed world, notes and the exact next random draws", () => {
    const world = addNote(
      tick(startingWorld(42, "stolen-relic"), 35),
      "Ask Elda about the lantern.",
    );
    const before = hashWorld(world);
    const saved = serializeSave(world, {
      savedAt: "2026-10-24T00:00:00.000Z",
      embeddingCache: { version: 1, model: "test", vectors: { a: [1, 0, 0] } },
    });
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    const restored = deserializeSave(saved.value);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(hashWorld(restored.value.world)).toBe(before);
    expect(restored.value.world).not.toBe(world);
    expect(restored.value.world.journal.notes).toEqual(["Ask Elda about the lantern."]);
    expect(restored.value.embeddingCache?.vectors.a).toEqual([1, 0, 0]);
    const a = restoreRng(world.rngState),
      b = restoreRng(restored.value.rngState);
    expect(Array.from({ length: 12 }, () => b.next())).toEqual(
      Array.from({ length: 12 }, () => a.next()),
    );
    expect(hashWorld(world)).toBe(before);
  });
  it("returns errors for invalid JSON, incomplete saves and invalid serializations", () => {
    expect(deserializeSave("{").ok).toBe(false);
    expect(deserializeSave('{"version":1}').ok).toBe(false);
    expect(serializeSave(startingWorld(7, null), { savedAt: "not a timestamp" }).ok).toBe(false);
  });
  it("round trips the world without a mystery", () => {
    const world = startingWorld(8, null),
      saved = serializeSave(world);
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    const restored = deserializeSave(saved.value);
    expect(restored.ok && hashWorld(restored.value.world)).toBe(hashWorld(world));
  });
});
