import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { good, placeActor, withNpc } from "./actions/test-support";
import { execWait } from "./actions/wait";
import { advanceTime } from "./clock";
import { applyNeeds, NEEDS, SLEEP_ACTIVITY } from "./needs";
import { createNpcState } from "./npc-state";
import { tick } from "./scheduler";
import { starterWorld } from "./test-world";

const tom = npcId("npc:tom");
const start = { day: 1, minute: 360 };
const world = starterWorld();
const hours = (n: number) => n * 60;
const stats = (w: typeof world, id = tom) => ({
  energy: w.npcs[id]?.energy,
  hunger: w.npcs[id]?.hunger,
});

describe("the rates", () => {
  it("are in one config object", () => {
    expect(NEEDS).toEqual({ energyLossPerHour: 5, hungerGainPerHour: 6, sleepRestorePerHour: 12 });
    expect(SLEEP_ACTIVITY).toBe("sleeping");
  });
});

describe("a villager who never sleeps", () => {
  it("loses energy and gains hunger at the configured rates", () => {
    expect(stats(tick(world, hours(1)))).toEqual({ energy: 75, hunger: 26 });
    expect(stats(tick(world, hours(2)))).toEqual({ energy: 70, hunger: 32 });
  });

  it("reaches 0 energy after the configured time: 80 energy at 5 an hour is 16 hours", () => {
    expect(stats(tick(world, hours(15))).energy).toBe(5);
    expect(stats(tick(world, hours(16))).energy).toBe(0);
  });

  it("stays at 0 energy rather than going below", () => {
    expect(stats(tick(world, hours(30))).energy).toBe(0);
  });

  it("stops hunger at 100", () => {
    expect(stats(tick(world, hours(13))).hunger).toBe(98);
    expect(stats(tick(world, hours(14))).hunger).toBe(100);
    expect(stats(tick(world, hours(40))).hunger).toBe(100);
  });

  it("gives every villager the same change", () => {
    const after = tick(world, hours(3));
    expect(stats(after, npcId("npc:mara"))).toEqual(stats(after, tom));
  });
});

describe("ticking in pieces", () => {
  it("gives exactly the same needs as ticking once, whatever the pieces", () => {
    const once = tick(world, 180);
    let pieces = world;
    for (let i = 0; i < 180; i++) pieces = tick(pieces, 1);
    expect(stats(pieces)).toEqual(stats(once));
    expect(stats(tick(tick(world, 20), 25))).toEqual(stats(tick(world, 45)));
    expect(stats(tick(tick(tick(world, 7), 13), 160))).toEqual(stats(once));
  });

  it("changes nothing when no time passes", () => {
    expect(tick(world, 0).npcs).toEqual(world.npcs);
  });
});

describe("sleeping", () => {
  const sleepFor = (minutes: number, energy: number) => {
    const tired = withNpc(world, tom, { energy });
    return good(execWait(tired, tom, minutes, "sleeping")).world;
  };

  it("restores energy while a wait with the activity sleeping lasts", () => {
    const asleep = sleepFor(240, 10);
    expect(stats(tick(asleep, 240))).toEqual({ energy: 58, hunger: 44 });
  });

  it("restores more than being awake loses: 12 an hour against 5", () => {
    const awake = tick(withNpc(world, tom, { energy: 10 }), 240);
    expect(stats(awake).energy).toBe(0);
    expect(stats(tick(sleepFor(240, 10), 240)).energy).toBeGreaterThan(10);
  });

  it("stops at 100", () => {
    expect(stats(tick(sleepFor(240, 90), 240)).energy).toBe(100);
  });

  it("only restores for the part of a tick the sleep lasted, then loses energy again", () => {
    const asleep = sleepFor(5, 80);
    // 5 minutes asleep: +1 (floor(12*365/60) - floor(12*360/60)); 60 minutes awake: -5.
    expect(stats(tick(asleep, 65)).energy).toBe(76);
    expect(stats(tick(asleep, 65)).hunger).toBe(26);
  });

  it("is the same in pieces as at once", () => {
    const asleep = sleepFor(240, 10);
    let pieces = asleep;
    for (let i = 0; i < 300; i++) pieces = tick(pieces, 1);
    expect(stats(pieces)).toEqual(stats(tick(asleep, 300)));
  });

  it("ignores the case and spaces of the label", () => {
    const tired = withNpc(world, tom, { energy: 10 });
    const asleep = good(execWait(tired, tom, 240, "  Sleeping ")).world;
    expect(stats(tick(asleep, 240)).energy).toBe(58);
  });

  it("does not restore energy for any other activity", () => {
    const tired = withNpc(world, tom, { energy: 50 });
    const resting = good(execWait(tired, tom, 240, "resting")).world;
    expect(stats(tick(resting, 240)).energy).toBe(30);
  });

  it("frees the villager as usual when the sleep ends", () => {
    const after = tick(sleepFor(30, 10), 30);
    expect(after.npcs[tom]).toMatchObject({ busyUntil: null, activity: "idle" });
  });
});

describe("applyNeeds", () => {
  const npc = createNpcState(
    { id: tom, homeId: placeActor(world, tom, world.npcs[tom]!.location).npcs[tom]!.location },
    start,
  );

  it("returns the same villager when no time has passed, or time goes backwards", () => {
    expect(applyNeeds(npc, start, start)).toBe(npc);
    expect(applyNeeds(npc, advanceTime(start, 10), start)).toBe(npc);
  });

  it("changes only energy and hunger, and does not change its input", () => {
    const before = structuredClone(npc);
    const after = applyNeeds(npc, start, advanceTime(start, 120));
    expect({ ...after, energy: npc.energy, hunger: npc.hunger }).toEqual(npc);
    expect(npc).toEqual(before);
  });
});
