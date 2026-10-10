import { describe, expect, expectTypeOf, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import type { ContainsNonPlain } from "@shared/plain-data";
import type { ActorState } from "./actors";
import {
  clampStat,
  createNpcState,
  NPC_START,
  STAT_MAX,
  STAT_MIN,
  withEnergy,
  withHunger,
  type NpcState,
} from "./npc-state";

const profile = { id: npcId("npc:mara"), homeId: locationId("loc:cottage-mara") };
const start = { day: 1, minute: 360 };

describe("clampStat", () => {
  it("keeps values inside 0–100", () => {
    expect(clampStat(50)).toBe(50);
    expect(clampStat(0)).toBe(0);
    expect(clampStat(100)).toBe(100);
    expect(clampStat(-0.5)).toBe(0);
    expect(clampStat(100.5)).toBe(100);
    expect(clampStat(-1000)).toBe(STAT_MIN);
    expect(clampStat(1000)).toBe(STAT_MAX);
  });

  it("clamps infinities and rejects NaN", () => {
    expect(clampStat(Infinity)).toBe(100);
    expect(clampStat(-Infinity)).toBe(0);
    expect(() => clampStat(NaN)).toThrow(RangeError);
  });
});

describe("withEnergy and withHunger", () => {
  const state = createNpcState(profile, start);

  it("set and clamp the stat on a copy", () => {
    expect(withEnergy(state, 30).energy).toBe(30);
    expect(withEnergy(state, -20).energy).toBe(0);
    expect(withEnergy(state, 250).energy).toBe(100);
    expect(withHunger(state, 70).hunger).toBe(70);
    expect(withHunger(state, -5).hunger).toBe(0);
    expect(withHunger(state, 500).hunger).toBe(100);
  });

  it("do not touch the original or other fields", () => {
    const next = withEnergy(state, 10);
    expect(next).not.toBe(state);
    expect(state.energy).toBe(NPC_START.energy);
    expect({ ...next, energy: state.energy }).toEqual(state);
  });
});

describe("createNpcState", () => {
  it("puts a villager at home, idle, and due to think at the start time", () => {
    expect(createNpcState(profile, start)).toEqual({
      id: "npc:mara",
      location: "loc:cottage-mara",
      activity: "idle",
      busyUntil: null,
      pending: null,
      energy: 80,
      hunger: 20,
      mood: "calm",
      currentIntent: null,
      lastThought: null,
      plan: [],
      watchFor: [],
      heardUpTo: 0,
      nextThinkAt: start,
    });
  });
});

describe("NpcState", () => {
  it("is plain serializable data", () => {
    const state = createNpcState(profile, start);
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
    expectTypeOf<ContainsNonPlain<NpcState>>().toEqualTypeOf<false>();
  });

  it("extends ActorState", () => {
    expectTypeOf<NpcState>().toExtend<ActorState>();
  });
});
