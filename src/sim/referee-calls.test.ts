import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { advanceTime, MINUTES_PER_DAY } from "./clock";
import { checkInvariants } from "./invariants";
import { recordRefereeCall, refereeCallsFor, refereeCallsOn } from "./referee-calls";
import { starterWorld } from "./test-world";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");

describe("referee call counts", () => {
  it("start empty", () => {
    const world = starterWorld();
    expect(world.refereeCalls).toEqual({});
    expect(refereeCallsFor(world, 1, mara)).toBe(0);
    expect(refereeCallsOn(world, 1)).toBe(0);
  });

  it("count each call for the villager on the current day", () => {
    let world = starterWorld();
    world = recordRefereeCall(world, mara);
    world = recordRefereeCall(world, mara);
    world = recordRefereeCall(world, tom);
    expect(refereeCallsFor(world, 1, mara)).toBe(2);
    expect(refereeCallsFor(world, 1, tom)).toBe(1);
    expect(refereeCallsOn(world, 1)).toBe(3);
    expect(world.refereeCalls).toEqual({ "1": { [mara]: 2, [tom]: 1 } });
  });

  it("are kept separately for each day", () => {
    let world = recordRefereeCall(starterWorld(), mara);
    world = { ...world, time: advanceTime(world.time, MINUTES_PER_DAY) };
    expect(refereeCallsFor(world, 2, mara)).toBe(0);

    world = recordRefereeCall(world, mara);
    expect(refereeCallsFor(world, 1, mara)).toBe(1);
    expect(refereeCallsFor(world, 2, mara)).toBe(1);
    expect(refereeCallsOn(world, 2)).toBe(1);
  });

  it("do not change the world they are given", () => {
    const world = starterWorld();
    const copy = structuredClone(world);
    recordRefereeCall(world, mara);
    expect(world).toEqual(copy);
  });

  it("refuse a villager who does not exist", () => {
    expect(() => recordRefereeCall(starterWorld(), npcId("npc:nobody"))).toThrow(RangeError);
  });

  it("round-trip through JSON and keep the world sound", () => {
    const world = recordRefereeCall(recordRefereeCall(starterWorld(), mara), tom);
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
    expect(checkInvariants(world)).toEqual([]);
  });
});
