import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { inventoryOf } from "../inventory";
import { dueThinkers, tick } from "../scheduler";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { performAction } from "./executor";
import { advancePlan, advancePlans } from "./plan";
import { MAX_PLAN_STEPS, setPlan } from "./plan-state";
import { holding, placeActor, withNpc } from "./test-support";
import type { Action } from "./types";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const chapel = locationId("loc:chapel");
const square = locationId("loc:square");
const candle = objectId("obj:candle");
const reliquary = objectId("obj:reliquary");
const rope = objectId("obj:rope");
const key = objectId("obj:chapel-key");
const at = (minute: number) => ({ day: 1, minute });

const atChapel = placeActor(starterWorld(), mara, chapel);
const say = (text: string): Action => ({ type: "say", text });

/** Ticks one minute at a time until `done`, up to a limit, returning the last world and how many ticks it took. */
function run(world: WorldState, done: (w: WorldState) => boolean, limit = 60) {
  let current = world;
  for (let ticks = 0; ticks < limit; ticks++) {
    if (done(current)) return { world: current, ticks };
    current = tick(current, 1);
  }
  throw new Error("did not finish");
}

describe("setPlan", () => {
  const steps: Action[] = [say("a"), say("b"), say("c")];

  it("gives a villager a plan, and replaces any they had", () => {
    const planned = setPlan(atChapel, mara, steps);
    expect(planned.npcs[mara]?.plan).toEqual(steps);
    expect(setPlan(planned, mara, [say("z")]).npcs[mara]?.plan).toEqual([say("z")]);
  });

  it("caps a plan at five steps, keeping the first five", () => {
    expect(MAX_PLAN_STEPS).toBe(5);
    const long = Array.from({ length: 8 }, (_, index) => say(String(index)));
    const planned = setPlan(atChapel, mara, long);
    expect(planned.npcs[mara]?.plan).toEqual(long.slice(0, 5));
    expect(setPlan(atChapel, mara, long.slice(0, 5)).npcs[mara]?.plan).toHaveLength(5);
  });

  it("clears the plan with an empty list, and leaves everyone else alone", () => {
    const planned = setPlan(atChapel, mara, steps);
    const cleared = setPlan(planned, mara, []);
    expect(cleared.npcs[mara]?.plan).toEqual([]);
    expect(planned.npcs[tom]).toBe(atChapel.npcs[tom]);
  });

  it("throws for an unknown villager and does not change the world", () => {
    expect(() => setPlan(atChapel, npcId("npc:nobody"), steps)).toThrow(RangeError);
    const before = structuredClone(atChapel);
    setPlan(atChapel, mara, steps);
    expect(atChapel).toEqual(before);
  });
});

describe("a three-step plan over several ticks", () => {
  // Pick up the candle (1 minute), walk to the square (8 minutes), then put the candle down (instant).
  const plan: Action[] = [
    { type: "pick_up", objectId: candle },
    { type: "move_to", to: square },
    { type: "drop", objectId: candle },
  ];
  const planned = setPlan(atChapel, mara, plan);

  it("completes: every step is done, in order, with the right events", () => {
    const { world } = run(
      planned,
      (w) =>
        w.npcs[mara]?.plan.length === 0 && w.npcs[mara]?.busyUntil === null && w.events.length >= 4,
    );
    expect(world.events.map((event) => event.type)).toEqual([
      "picked_up",
      "moved",
      "arrived",
      "dropped",
    ]);
    expect(world.npcs[mara]).toMatchObject({ location: square, plan: [], busyUntil: null });
    expect(world.placements[candle]).toEqual({ at: square });
  });

  it("takes several ticks: one step starts only once the previous has finished", () => {
    const { world: first } = run(planned, (w) => w.events.length >= 1);
    expect(first.events.map((event) => event.type)).toEqual(["picked_up"]);
    expect(first.npcs[mara]?.plan).toHaveLength(2);
    const { world: walking } = run(first, (w) => w.events.length >= 2);
    expect(walking.events.at(-1)?.type).toBe("moved");
    expect(walking.npcs[mara]?.plan).toHaveLength(1);
    expect(walking.npcs[mara]?.location).toBe(chapel);
  });

  it("keeps the villager out of the due-to-think list until the plan is over, then makes them due", () => {
    let world = planned;
    const seen: boolean[] = [];
    for (let i = 0; i < 20; i++) {
      world = tick(world, 1);
      seen.push(dueThinkers(world).includes(mara));
    }
    expect(seen.slice(0, 5)).toEqual([false, false, false, false, false]);
    expect(seen.at(-1)).toBe(true);
    expect(world.npcs[mara]?.plan).toEqual([]);
  });

  it("is deterministic", () => {
    expect(tick(tick(planned, 1), 1)).toEqual(tick(tick(structuredClone(planned), 1), 1));
  });
});

describe("advancePlan", () => {
  it("runs steps that take no time one after another in a single call", () => {
    const world = setPlan(holding(atChapel, mara, rope), mara, [
      { type: "drop", objectId: rope },
      { type: "give", objectId: key, to: tom },
    ]);
    const together = placeActor(world, tom, chapel);
    const after = advancePlan(together, mara);
    expect(after.events.map((event) => event.type)).toEqual(["dropped", "gave"]);
    expect(inventoryOf(after, tom)).toEqual([key]);
    expect(after.npcs[mara]?.plan).toEqual([]);
  });

  it("stops after a step that takes time and leaves the rest for later", () => {
    const world = setPlan(atChapel, mara, [{ type: "pick_up", objectId: candle }, say("done")]);
    const after = advancePlan(world, mara);
    expect(after.events.map((event) => event.type)).toEqual(["picked_up"]);
    expect(after.npcs[mara]?.plan).toEqual([say("done")]);
  });

  it("waits while the villager is busy", () => {
    const busy = setPlan(
      withNpc(atChapel, mara, { busyUntil: at(400), activity: "fishing" }),
      mara,
      [say("hello")],
    );
    expect(advancePlan(busy, mara)).toBe(busy);
  });

  it("does nothing when there is no plan", () => {
    expect(advancePlan(atChapel, mara)).toBe(atChapel);
    expect(advancePlans(atChapel)).toBe(atChapel);
  });

  it("throws for an unknown villager", () => {
    expect(() => advancePlan(atChapel, npcId("npc:nobody"))).toThrow(RangeError);
  });
});

describe("a refused step", () => {
  const plan: Action[] = [{ type: "pick_up", objectId: reliquary }, say("never said")];
  const planned = setPlan(atChapel, mara, plan);

  it("clears the rest of the plan and records the refusal", () => {
    const after = advancePlan(planned, mara);
    expect(after.npcs[mara]?.plan).toEqual([]);
    expect(after.events.map((event) => event.type)).toEqual(["action_rejected"]);
    expect(after.events[0]).toMatchObject({
      action: "pick_up",
      reason: "The reliquary is too heavy to pick up.",
    });
  });

  it("makes the villager due to think again", () => {
    const after = advancePlan(planned, mara);
    expect(dueThinkers(after)).toContain(mara);
  });

  it("refuses a later step just as well: the earlier steps stand, the rest is dropped", () => {
    const world = setPlan(atChapel, mara, [
      { type: "pick_up", objectId: candle },
      { type: "give", objectId: candle, to: elda },
      say("never said"),
    ]);
    const { world: done } = run(world, (w) =>
      w.events.some((event) => event.type === "action_rejected"),
    );
    expect(done.events.map((event) => event.type)).toEqual(["picked_up", "action_rejected"]);
    expect(done.events.at(-1)).toMatchObject({ reason: "That person isn't here." });
    expect(done.npcs[mara]?.plan).toEqual([]);
  });
});

describe("finishing a plan", () => {
  it("makes the villager due to think as soon as they are free", () => {
    const world = setPlan(atChapel, mara, [{ type: "pick_up", objectId: candle }]);
    const after = tick(world, 1);
    expect(after.npcs[mara]?.plan).toEqual([]);
    expect(dueThinkers(after)).not.toContain(mara);
    expect(dueThinkers(tick(after, 1))).toContain(mara);
  });
});

describe("performAction and plans together", () => {
  it("lets a plan step be any action, including use", () => {
    const world = setPlan(atChapel, mara, [{ type: "use", objectId: key, targetId: reliquary }]);
    const after = tick(world, 1);
    expect(after.objects[reliquary]?.properties.locked).toBe(false);
  });

  it("matches doing the same actions by hand", () => {
    const direct = performAction(atChapel, mara, { type: "pick_up", objectId: candle }).world;
    const planned = tick(setPlan(atChapel, mara, [{ type: "pick_up", objectId: candle }]), 0);
    expect(planned.placements).toEqual(direct.placements);
    expect(planned.events.map((event) => event.type)).toEqual(
      direct.events.map((event) => event.type),
    );
  });
});
