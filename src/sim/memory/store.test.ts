import { describe, expect, it } from "vitest";
import { memoryId, npcId } from "@shared/ids";
import { checkInvariants } from "../invariants";
import { snapshotWorld } from "../snapshot";
import { starterWorld } from "../test-world";
import { addMemory, memoriesOf, updateMemory } from "./store";
import { mara, newMemory, tom } from "./test-support";

const at = (minute: number) => ({ day: 1, minute });

describe("memory streams", () => {
  it("start empty for everyone", () => {
    const world = starterWorld();
    expect(world.memories).toEqual({});
    expect(memoriesOf(world, mara)).toEqual([]);
  });

  it("addMemory gives each memory the next mem:N id and keeps each villager's stream oldest first", () => {
    let world = starterWorld();
    world = addMemory(world, newMemory(mara, at(360), { text: "First." }));
    world = addMemory(world, newMemory(tom, at(360), { text: "Tom's." }));
    world = addMemory(world, newMemory(mara, at(360), { text: "Second." }));
    expect(memoriesOf(world, mara).map((m) => [m.id, m.text])).toEqual([
      ["mem:1", "First."],
      ["mem:3", "Second."],
    ]);
    expect(memoriesOf(world, tom).map((m) => m.id)).toEqual(["mem:2"]);
    expect(world.counters.mem).toBe(3);
    expect(checkInvariants(world)).toEqual([]);
  });

  it("never changes the world it was given", () => {
    const world = starterWorld();
    const before = structuredClone(world);
    addMemory(world, newMemory(mara, at(360)));
    expect(world).toEqual(before);
  });

  it("throws for a villager who is not in the world", () => {
    expect(() => addMemory(starterWorld(), newMemory(npcId("npc:nobody"), at(360)))).toThrow(
      /Unknown villager/,
    );
  });

  it("updateMemory changes one memory and ignores ids it can't find", () => {
    const world = addMemory(starterWorld(), newMemory(mara, at(360)));
    const raised = updateMemory(world, mara, memoryId("mem:1"), (m) => ({ ...m, importance: 9 }));
    expect(memoriesOf(raised, mara)[0]?.importance).toBe(9);
    expect(updateMemory(world, mara, memoryId("mem:99"), (m) => m)).toBe(world);
    expect(updateMemory(world, tom, memoryId("mem:1"), (m) => m)).toBe(world);
  });

  it("memories survive a snapshot round-trip and a JSON round-trip", () => {
    let world = starterWorld();
    world = addMemory(world, newMemory(mara, at(360), { subjects: ["npc:tom"], count: 3 }));
    world = addMemory(world, newMemory(tom, at(361), { kind: "reflection", importance: 7 }));
    expect(snapshotWorld(world)).toEqual(world);
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
  });
});

describe("memory invariants", () => {
  it("catch a memory in the wrong stream, a reused id, bad importance, time going backwards, and the future", () => {
    let world = addMemory(starterWorld(), newMemory(mara, at(360)));
    world = addMemory(world, newMemory(mara, at(360)));
    const [first, second] = memoriesOf(world, mara);
    if (!first || !second) throw new Error("setup");
    const broken = {
      ...world,
      memories: {
        [mara]: [
          { ...first, time: at(370), importance: 11 },
          { ...second, id: first.id, time: at(365) },
          { ...second, id: memoryId("mem:9"), time: { day: 2, minute: 0 } },
        ],
        [tom]: [{ ...first, id: memoryId("mem:8") }],
      },
    };
    const problems = checkInvariants(broken).join("\n");
    expect(problems).toMatch(/importance 11/);
    expect(problems).toMatch(/mem:1 is used twice/);
    expect(problems).toMatch(/out of time order/);
    expect(problems).toMatch(/from the future/);
    expect(problems).toMatch(/belongs to npc:mara but is in npc:tom/);
  });

  it("catch an observation cursor past the last event", () => {
    expect(checkInvariants({ ...starterWorld(), observedUpTo: 5 }).join("\n")).toMatch(
      /observedUpTo is 5/,
    );
  });
});
