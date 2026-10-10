import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { checkInvariants } from "./invariants";
import { dueThinkers } from "./scheduler";
import { starterWorld } from "./test-world";
import { finishThinking, startThinking } from "./thinking";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");

describe("startThinking", () => {
  it("marks the villager as thinking since now and adds a think_started event", () => {
    const world = starterWorld();
    const next = startThinking(world, mara);
    expect(next.npcs[mara]).toMatchObject({ thinking: true, thinkingSince: world.time });
    expect(next.events.at(-1)).toMatchObject({
      type: "think_started",
      actorId: mara,
      locationId: "loc:cottage-mara",
      time: world.time,
    });
  });

  it("takes the villager out of dueThinkers, so they are not scheduled twice", () => {
    const world = starterWorld();
    expect(dueThinkers(world)).toContain(mara);
    expect(dueThinkers(startThinking(world, mara))).not.toContain(mara);
    expect(dueThinkers(startThinking(world, mara))).toContain(tom);
  });

  it("refuses to start twice, or for someone who is not a villager", () => {
    const thinking = startThinking(starterWorld(), mara);
    expect(() => startThinking(thinking, mara)).toThrow(/already thinking/);
    expect(() => startThinking(starterWorld(), npcId("npc:ghost"))).toThrow(RangeError);
  });

  it("does not change the world it was given and keeps it sound", () => {
    const world = starterWorld();
    const copy = structuredClone(world);
    const next = startThinking(world, mara);
    expect(world).toEqual(copy);
    expect(checkInvariants(next)).toEqual([]);
  });
});

describe("finishThinking", () => {
  it("clears the mark and adds a think_finished event saying whether it worked", () => {
    const thinking = startThinking(starterWorld(), mara);
    const ok = finishThinking(thinking, mara, true);
    expect(ok.npcs[mara]).toMatchObject({ thinking: false, thinkingSince: null });
    expect(ok.events.at(-1)).toMatchObject({ type: "think_finished", actorId: mara, ok: true });
    expect(finishThinking(thinking, mara, false).events.at(-1)).toMatchObject({ ok: false });
    expect(dueThinkers(ok)).toContain(mara);
  });

  it("refuses for a villager who was not thinking, or is not a villager", () => {
    expect(() => finishThinking(starterWorld(), mara, true)).toThrow(/was not thinking/);
    expect(() => finishThinking(starterWorld(), npcId("npc:ghost"), true)).toThrow(RangeError);
  });

  it("keeps the world sound", () => {
    expect(
      checkInvariants(finishThinking(startThinking(starterWorld(), mara), mara, true)),
    ).toEqual([]);
  });
});

describe("the invariant for thinking", () => {
  it("reports thinking without a start time, and a start time without thinking", () => {
    const world = starterWorld();
    const npc = world.npcs[mara]!;
    const bad = (changes: Partial<typeof npc>) => ({
      ...world,
      npcs: { ...world.npcs, [mara]: { ...npc, ...changes } },
    });
    expect(checkInvariants(bad({ thinking: true }))).toEqual([
      "npc:mara is thinking but thinkingSince disagrees",
    ]);
    expect(checkInvariants(bad({ thinkingSince: world.time }))).toEqual([
      "npc:mara is not thinking but thinkingSince disagrees",
    ]);
  });
});
