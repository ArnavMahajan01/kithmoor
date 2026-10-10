import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { locationId } from "@shared/ids";
import { checkInvariants } from "@sim/invariants";
import { tick } from "@sim/scheduler";
import { createCast } from "../cast";
import { cast, mara, moveNpc, tom, world } from "../test-support";
import {
  applyFallback,
  DEFAULT_FALLBACK_ACTIVITY,
  FALLBACK_THOUGHT,
  FALLBACK_WAIT_MINUTES,
  minutesUntilDawn,
} from "./fallback";

const atTime = (w: ReturnType<typeof world>, hour: number, minute = 0) => ({
  ...w,
  time: { day: 1, minute: hour * 60 + minute },
});
const home = (id: typeof mara) =>
  id === mara ? locationId("loc:cottage-mara") : locationId("loc:cottage-tom");

describe("applyFallback in the daytime", () => {
  it("waits 20 minutes doing what the routine says for this time of day", () => {
    const next = applyFallback(world(), mara, cast); // 06:00 is dawn: Mara tends the chapel
    expect(next.npcs[mara]?.plan).toEqual([
      { type: "wait", minutes: FALLBACK_WAIT_MINUTES, activity: "tending the chapel" },
    ]);
    expect(FALLBACK_WAIT_MINUTES).toBe(20);
  });

  it("uses the routine for the time of day: Tom is fishing at dawn and selling fish at midday", () => {
    expect(applyFallback(world(), tom, cast).npcs[tom]?.plan[0]).toMatchObject({
      activity: "fishing",
    });
    expect(applyFallback(atTime(world(), 12), tom, cast).npcs[tom]?.plan[0]).toMatchObject({
      activity: "selling fish",
    });
  });

  it("potters about when the villager has no routine", () => {
    const bare = createCast(STARTER_NPCS.map((profile) => ({ ...profile, routine: [] })));
    expect(applyFallback(world(), mara, bare).npcs[mara]?.plan).toEqual([
      { type: "wait", minutes: 20, activity: DEFAULT_FALLBACK_ACTIVITY },
    ]);
    expect(DEFAULT_FALLBACK_ACTIVITY).toBe("pottering about");
  });

  it('records the failed think as a thought of "…"', () => {
    const w = world();
    const event = applyFallback(w, mara, cast).events.at(-1);
    expect(event).toMatchObject({ type: "thought", actorId: mara, text: "…", time: w.time });
    expect(event).not.toHaveProperty("intent");
    expect(FALLBACK_THOUGHT).toBe("…");
  });

  it("counts fallbacks per villager", () => {
    let w = world();
    w = applyFallback(w, mara, cast);
    w = applyFallback(
      { ...w, npcs: { ...w.npcs, [mara]: { ...w.npcs[mara]!, plan: [] } } },
      mara,
      cast,
    );
    w = applyFallback(w, tom, cast);
    expect(w.npcs[mara]?.fallbacks).toBe(2);
    expect(w.npcs[tom]?.fallbacks).toBe(1);
    expect(w.npcs[locationlessElda(w)]?.fallbacks).toBe(0);
  });

  it("does not change the world it was given and keeps it sound", () => {
    const w = world();
    const copy = structuredClone(w);
    const next = applyFallback(w, mara, cast);
    expect(w).toEqual(copy);
    expect(checkInvariants(next)).toEqual([]);
  });

  it("is carried out by the clock: the villager waits, then is due to think again", () => {
    let w = applyFallback(world(), mara, cast);
    w = tick(w, 1);
    expect(w.npcs[mara]).toMatchObject({ activity: "tending the chapel" });
    w = tick(w, FALLBACK_WAIT_MINUTES);
    expect(w.npcs[mara]).toMatchObject({ activity: "idle", plan: [] });
  });
});

function locationlessElda(w: ReturnType<typeof world>) {
  const id = Object.keys(w.npcs).find((key) => key.endsWith("elda"));
  if (!id) throw new Error("no elda");
  return id as keyof typeof w.npcs;
}

describe("applyFallback at night", () => {
  it("sends a villager who is at home to sleep until dawn", () => {
    const night = atTime(world(), 22); // 22:00; Mara is at home
    const next = applyFallback(night, mara, cast);
    expect(next.npcs[mara]?.plan).toEqual([
      { type: "wait", minutes: 240, activity: "sleeping" },
      { type: "wait", minutes: 180, activity: "sleeping" },
    ]);
  });

  it("sleeps for the rest of the night whatever the hour", () => {
    const totals = [21, 23, 0, 3, 4].map((hour) => {
      const plan = applyFallback(atTime(world(), hour), mara, cast).npcs[mara]?.plan ?? [];
      return plan.reduce((sum, step) => sum + (step.type === "wait" ? step.minutes : 0), 0);
    });
    expect(totals).toEqual([480, 360, 300, 120, 60]);
    for (const hour of [21, 3]) {
      const plan = applyFallback(atTime(world(), hour), mara, cast).npcs[mara]?.plan ?? [];
      expect(plan.every((step) => step.type === "wait" && step.activity === "sleeping")).toBe(true);
    }
  });

  it("really sleeps: energy is restored until dawn", () => {
    let w = atTime(world(), 22);
    w = { ...w, npcs: { ...w.npcs, [mara]: { ...w.npcs[mara]!, energy: 20 } } };
    w = applyFallback(w, mara, cast);
    for (let i = 0; i < 7 * 60; i += 5) w = tick(w, 5);
    expect(w.npcs[mara]!.energy).toBeGreaterThan(60);
    expect(checkInvariants(w)).toEqual([]);
  });

  it("does not send a villager to sleep when they are away from home", () => {
    const away = moveNpc(atTime(world(), 22), mara, locationId("loc:chapel"));
    const plan = applyFallback(away, mara, cast).npcs[mara]?.plan ?? [];
    expect(plan).toEqual([{ type: "wait", minutes: 20, activity: "pottering about" }]);
  });

  it("does not send a villager to sleep in the daytime", () => {
    const plan = applyFallback(atTime(world(), 14), mara, cast).npcs[mara]?.plan ?? [];
    expect(plan[0]).toMatchObject({ minutes: 20 });
    expect(home(mara)).toBe("loc:cottage-mara");
  });
});

describe("minutesUntilDawn", () => {
  it("counts to 05:00, through midnight if need be", () => {
    expect(minutesUntilDawn({ day: 1, minute: 21 * 60 })).toBe(8 * 60);
    expect(minutesUntilDawn({ day: 1, minute: 23 * 60 + 30 })).toBe(5 * 60 + 30);
    expect(minutesUntilDawn({ day: 1, minute: 0 })).toBe(5 * 60);
    expect(minutesUntilDawn({ day: 1, minute: 4 * 60 + 59 })).toBe(1);
  });
});
