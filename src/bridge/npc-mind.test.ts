import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { memoriesOf, addMemory } from "@sim/memory/store";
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
    expect(mind?.pinnedGoals).toEqual(world.npcs[MARA]?.pinnedGoals);
    expect(mind?.energy).toBe(world.npcs[MARA]?.energy);
    expect(mind?.hunger).toBe(world.npcs[MARA]?.hunger);
    expect(mind?.mood).toBe(world.npcs[MARA]?.mood);
    expect(mind?.relationships.map((r) => r.with)).toContain("player");
    expect(mind?.relationships.every((r) => typeof r.phrase === "string")).toBe(true);
  });

  it("returns null for someone who isn't there", () => {
    expect(inspectNpc(world, npcId("npc:nobody"))).toBeNull();
  });

  it("uses only the supplied recalled memories, capped at eight", () => {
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
    expect(inspectNpc(remembered, MARA)?.topMemories).toEqual([]);
    const recalled = memoriesOf(remembered, MARA).slice(0, TOP_MEMORIES);
    const top = inspectNpc(remembered, MARA, recalled)?.topMemories ?? [];
    expect(top).toHaveLength(TOP_MEMORIES);
    expect(new Set(top.map((memory) => memory.text))).toEqual(
      new Set(recalled.map((memory) => memory.text)),
    );
    expect(top.every((memory) => memory.relativeTime === "just now")).toBe(true);
  });
});

it("copies current plan and thinking state from the simulation", () => {
  const world = startingWorld(1, "stolen-relic");
  const npc = world.npcs[MARA];
  if (!npc) throw new Error("Missing Mara");
  const changed: typeof world = {
    ...world,
    npcs: {
      ...world.npcs,
      [MARA]: { ...npc, thinking: true, plan: [{ type: "wait" as const, minutes: 10 }] },
    },
  };
  const mind = inspectNpc(changed, MARA);
  expect(mind?.thinking).toBe(true);
  expect(mind?.plan).toEqual(changed.npcs[MARA]?.plan);
  expect(mind?.plan).not.toBe(changed.npcs[MARA]?.plan);
});
