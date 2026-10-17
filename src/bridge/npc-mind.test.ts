import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { addMemory } from "@sim/memory/store";
import { inspectNpc, NpcMindSchema, TOP_MEMORIES } from "./npc-mind";
import { startingWorld } from "./starting-world";

const MARA = npcId("npc:mara");

describe("inspectNpc", () => {
  const world = startingWorld(1, "stolen-relic");

  it("returns the villager's mind in the inspector's shape", () => {
    const mind = inspectNpc(world, MARA);
    expect(mind).not.toBeNull();
    expect(NpcMindSchema.parse(mind)).toEqual(mind);
    expect(mind?.goals).toEqual(world.npcs[MARA]?.goals);
    expect(mind?.relationships.map((r) => r.with)).toContain("player");
  });

  it("returns null for someone who isn't there", () => {
    expect(inspectNpc(world, npcId("npc:nobody"))).toBeNull();
  });

  it("lists the most important memories first, at most TOP_MEMORIES", () => {
    let remembered = world;
    for (let importance = 1; importance <= TOP_MEMORIES + 2; importance += 1) {
      remembered = addMemory(remembered, {
        npcId: MARA,
        time: world.time,
        kind: "observation",
        text: `Memory of weight ${importance}.`,
        importance,
        subjects: [],
        sourceEventIds: [],
      });
    }
    const top = inspectNpc(remembered, MARA)?.topMemories ?? [];
    expect(top).toHaveLength(TOP_MEMORIES);
    expect(top.map((memory) => memory.importance)).toEqual(
      [...top.map((memory) => memory.importance)].sort((a, b) => b - a),
    );
    expect(top[0]?.importance).toBe(TOP_MEMORIES + 2);
  });
});
