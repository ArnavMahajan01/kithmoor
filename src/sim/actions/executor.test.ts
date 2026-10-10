import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "../actors";
import { inventoryOf } from "../inventory";
import { starterWorld } from "../test-world";
import { performAction } from "./executor";
import { holding, placeActor } from "./test-support";
import { ACTION_TYPES, type Action, type ActionType } from "./types";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const chapel = locationId("loc:chapel");
const candle = objectId("obj:candle");
const rope = objectId("obj:rope");
const key = objectId("obj:chapel-key");
const reliquary = objectId("obj:reliquary");
const basket = objectId("obj:basket");

/** Mara and Tom at the chapel, Mara holding the key and a rope. */
const scene = holding(
  placeActor(placeActor(starterWorld(), mara, chapel), tom, chapel),
  mara,
  rope,
);

/** An action of each type that works in the scene, and the event it should produce. */
const working: Record<ActionType, { action: Action; event: string }> = {
  move_to: { action: { type: "move_to", to: locationId("loc:square") }, event: "moved" },
  pick_up: { action: { type: "pick_up", objectId: candle }, event: "picked_up" },
  drop: { action: { type: "drop", objectId: rope }, event: "dropped" },
  give: { action: { type: "give", objectId: rope, to: tom }, event: "gave" },
  say: { action: { type: "say", text: "Hello." }, event: "said" },
  use: { action: { type: "use", objectId: key, targetId: reliquary }, event: "used" },
  wait: { action: { type: "wait", minutes: 30, activity: "resting" }, event: "waited" },
};

/** An action of each type that the world refuses in the scene, and why. */
const refused: Record<ActionType, { action: Action; code: string }> = {
  move_to: { action: { type: "move_to", to: chapel }, code: "already_there" },
  pick_up: { action: { type: "pick_up", objectId: reliquary }, code: "too_heavy" },
  drop: { action: { type: "drop", objectId: candle }, code: "not_holding" },
  give: { action: { type: "give", objectId: candle, to: tom }, code: "not_holding" },
  say: { action: { type: "say", text: "   " }, code: "nothing_happens" },
  use: { action: { type: "use", objectId: objectId("obj:prayer-book") }, code: "nothing_happens" },
  wait: { action: { type: "wait", minutes: 30 }, code: "busy" },
};

describe("performAction routes every action type", () => {
  it("covers all seven types in both tables", () => {
    expect(Object.keys(working).sort()).toEqual([...ACTION_TYPES].sort());
    expect(Object.keys(refused).sort()).toEqual([...ACTION_TYPES].sort());
  });

  for (const type of ACTION_TYPES) {
    it(`${type}: works and emits its event`, () => {
      const { action, event } = working[type];
      const outcome = performAction(scene, mara, action);
      expect(outcome.rejection).toBeNull();
      expect(outcome.events.map((e) => e.type)[0]).toBe(event);
      expect(outcome.world.events.slice(-outcome.events.length)).toEqual(outcome.events);
    });
  }

  it("actually does the work: the world changes the way each action says", () => {
    expect(
      performAction(scene, mara, working.move_to.action).world.npcs[mara]?.pending,
    ).toMatchObject({
      type: "move_to",
    });
    expect(performAction(scene, mara, working.pick_up.action).world.placements[candle]).toEqual({
      heldBy: mara,
    });
    expect(performAction(scene, mara, working.drop.action).world.placements[rope]).toEqual({
      at: chapel,
    });
    expect(performAction(scene, mara, working.give.action).world.placements[rope]).toEqual({
      heldBy: tom,
    });
    expect(
      performAction(scene, mara, working.use.action).world.objects[reliquary]?.properties.locked,
    ).toBe(false);
    expect(performAction(scene, mara, working.wait.action).world.npcs[mara]?.activity).toBe(
      "resting",
    );
  });

  it("routes drop's container and wait's label through", () => {
    const withBasket = holding(
      placeActor(starterWorld(), mara, locationId("loc:tavern")),
      mara,
      rope,
    );
    const out = performAction(withBasket, mara, { type: "drop", objectId: rope, into: basket });
    expect(out.world.placements[rope]).toEqual({ inside: basket });
    expect(
      performAction(scene, mara, { type: "say", text: "Hi", to: tom }).events[0],
    ).toMatchObject({ toId: tom });
  });

  it("works for the player", () => {
    const out = performAction(scene, PLAYER, { type: "say", text: "Hello, everyone." });
    expect(out.events[0]).toMatchObject({ type: "said", actorId: PLAYER });
  });
});

describe("a refusal", () => {
  for (const type of ACTION_TYPES) {
    it(`${type}: emits action_rejected with the reason, and returns the rejection`, () => {
      const { action, code } = refused[type];
      const base = type === "wait" ? performAction(scene, mara, working.wait.action).world : scene;
      const outcome = performAction(base, mara, action);
      expect(outcome.rejection?.code).toBe(code);
      expect(outcome.events).toHaveLength(1);
      expect(outcome.events[0]).toMatchObject({
        type: "action_rejected",
        actorId: mara,
        locationId: chapel,
        action: type,
        reason: outcome.rejection?.message,
        memorable: true,
      });
    });
  }

  it("changes nothing in the world except the log and its counter", () => {
    const outcome = performAction(scene, mara, refused.pick_up.action);
    expect({ ...outcome.world, events: scene.events, counters: scene.counters }).toEqual(scene);
    expect(outcome.world.events).toHaveLength(1);
    expect(inventoryOf(outcome.world, mara)).toEqual(inventoryOf(scene, mara));
  });

  it("gives the event the world's time and the actor's place", () => {
    const outcome = performAction(scene, tom, { type: "give", objectId: candle, to: mara });
    expect(outcome.events[0]).toMatchObject({
      time: { day: 1, minute: 360 },
      actorId: tom,
      locationId: chapel,
    });
  });

  it("keeps the rejection's wording: what the actor can remember", () => {
    const outcome = performAction(scene, mara, refused.pick_up.action);
    expect(outcome.rejection).toEqual({
      code: "too_heavy",
      message: "The reliquary is too heavy to pick up.",
    });
  });
});

describe("performAction", () => {
  it("throws for an actor who does not exist", () => {
    expect(() => performAction(scene, npcId("npc:nobody"), working.say.action)).toThrow(RangeError);
  });

  it("does not change the world it was given", () => {
    const before = structuredClone(scene);
    performAction(scene, mara, working.pick_up.action);
    performAction(scene, mara, refused.pick_up.action);
    expect(scene).toEqual(before);
  });

  it("numbers events across calls", () => {
    const first = performAction(scene, mara, working.say.action);
    const second = performAction(first.world, tom, { type: "say", text: "Morning." });
    expect(second.events[0]).toMatchObject({ id: "evt:2" });
  });
});
