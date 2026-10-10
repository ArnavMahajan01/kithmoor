import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "../actors";
import { inventoryOf } from "../inventory";
import { visibleObjectsAt } from "../perception";
import { contentsOf } from "../placement";
import { starterWorld } from "../test-world";
import { checkDrop, execDrop } from "./drop";
import { execMoveTo } from "./move-to";
import { good, holding, placeActor, withProperties } from "./test-support";

const mara = npcId("npc:mara");
const elda = npcId("npc:elda");
const chapel = locationId("loc:chapel");
const tavern = locationId("loc:tavern");
const rope = objectId("obj:rope");
const candle = objectId("obj:candle");
const reliquary = objectId("obj:reliquary");
const basket = objectId("obj:basket");
const bread = objectId("obj:bread");
const knife = objectId("obj:knife");
const at = (minute: number) => ({ day: 1, minute });

/** Mara at the chapel holding the rope. */
const maraWithRope = holding(placeActor(starterWorld(), mara, chapel), mara, rope);
/** Elda at the tavern holding the rope. */
const eldaWithRope = holding(placeActor(starterWorld(), elda, tavern), elda, rope);

const refusal = (...args: Parameters<typeof execDrop>) => {
  const result = execDrop(...args);
  return result.ok ? undefined : result.error;
};

describe("dropping on the ground", () => {
  it("puts the object where the actor is", () => {
    const { world } = good(execDrop(maraWithRope, mara, rope));
    expect(world.placements[rope]).toEqual({ at: chapel });
    expect(inventoryOf(world, mara)).toEqual([objectId("obj:chapel-key")]);
    expect(visibleObjectsAt(world, chapel)).toContain(rope);
  });

  it("emits dropped, saying where it went", () => {
    const { events } = good(execDrop(maraWithRope, mara, rope));
    expect(events).toEqual([
      {
        id: "evt:1",
        type: "dropped",
        time: at(360),
        actorId: mara,
        locationId: chapel,
        objectId: rope,
        to: { at: chapel },
      },
    ]);
  });

  it("is instant: the actor is not made busy", () => {
    const { world } = good(execDrop(maraWithRope, mara, rope));
    expect(world.npcs[mara]).toMatchObject({ busyUntil: null, activity: "idle" });
  });

  it("works for the player", () => {
    const world = holding(starterWorld(), PLAYER, rope);
    const { world: after } = good(execDrop(world, PLAYER, rope));
    expect(after.placements[rope]).toEqual({ at: world.player.location });
  });

  it("takes a container's contents along with it", () => {
    const world = holding(placeActor(starterWorld(), elda, tavern), elda, basket);
    const { world: after } = good(execDrop(world, elda, basket));
    expect(after.placements[basket]).toEqual({ at: tavern });
    expect(after.placements[bread]).toEqual({ inside: basket });
  });
});

describe("dropping into a container", () => {
  it("puts the object inside an open container that is here", () => {
    const { world, events } = good(execDrop(eldaWithRope, elda, rope, basket));
    expect(world.placements[rope]).toEqual({ inside: basket });
    expect(contentsOf(world, basket)).toEqual([bread, rope]);
    expect(events[0]).toMatchObject({ type: "dropped", to: { inside: basket } });
  });

  it("can put something into a container the actor is holding", () => {
    const world = holding(eldaWithRope, elda, basket);
    const { world: after } = good(execDrop(world, elda, rope, basket));
    expect(after.placements[rope]).toEqual({ inside: basket });
    expect(inventoryOf(after, elda)).toEqual([basket]);
  });

  it("is rejected when the container is closed", () => {
    expect(refusal(maraWithRope, mara, rope, reliquary)).toEqual({
      code: "closed",
      message: "The reliquary is closed.",
    });
    const shut = withProperties(maraWithRope, reliquary, { locked: false });
    expect(refusal(shut, mara, rope, reliquary)?.code).toBe("closed");
  });

  it("is allowed once the container is unlocked and open", () => {
    const open = withProperties(maraWithRope, reliquary, { locked: false, open: true });
    expect(good(execDrop(open, mara, rope, reliquary)).world.placements[rope]).toEqual({
      inside: reliquary,
    });
  });

  it("is rejected when the container is full", () => {
    const open = withProperties(maraWithRope, reliquary, { locked: false, open: true });
    const twoIn = good(execDrop(holding(open, mara, candle), mara, candle, reliquary)).world;
    expect(contentsOf(twoIn, reliquary)).toHaveLength(2);
    expect(refusal(twoIn, mara, rope, reliquary)).toEqual({
      code: "full",
      message: "The reliquary is full.",
    });
  });

  it("is rejected when the container isn't a container", () => {
    expect(refusal(maraWithRope, mara, rope, candle)).toEqual({
      code: "not_a_container",
      message: "You can't put things inside the candle.",
    });
  });

  it("is rejected when the container isn't here, or doesn't exist", () => {
    expect(refusal(maraWithRope, mara, rope, basket)).toEqual({
      code: "not_here",
      message: "The basket isn't here.",
    });
    expect(refusal(maraWithRope, mara, rope, objectId("obj:ghost"))?.message).toBe(
      "That isn't here.",
    );
  });

  it("is rejected when the container is hidden", () => {
    const hidden = withProperties(eldaWithRope, basket, { hidden: true });
    expect(refusal(hidden, elda, rope, basket)?.code).toBe("not_here");
  });

  it("can't put an object inside itself", () => {
    const world = holding(placeActor(starterWorld(), elda, tavern), elda, basket);
    expect(refusal(world, elda, basket, basket)).toEqual({
      code: "nothing_happens",
      message: "Nothing happens.",
    });
  });
});

describe("other rejections", () => {
  it("not_holding: the actor isn't holding it", () => {
    expect(refusal(maraWithRope, mara, candle)).toEqual({
      code: "not_holding",
      message: "You aren't holding the candle.",
    });
    expect(refusal(maraWithRope, mara, objectId("obj:ghost"))?.message).toBe(
      "You aren't holding that.",
    );
    const someoneElse = holding(maraWithRope, elda, knife);
    expect(refusal(someoneElse, mara, knife)?.code).toBe("not_holding");
  });

  it("busy: the actor is still doing something", () => {
    const walking = good(execMoveTo(maraWithRope, mara, tavern)).world;
    expect(refusal(walking, mara, rope)?.code).toBe("busy");
  });

  it("leaves the world untouched when refused, and never changes the world it was given", () => {
    const before = structuredClone(maraWithRope);
    execDrop(maraWithRope, mara, rope, reliquary);
    execDrop(maraWithRope, mara, rope);
    expect(maraWithRope).toEqual(before);
  });
});

describe("checkDrop", () => {
  it("returns where the object would end up", () => {
    expect(checkDrop(maraWithRope, mara, rope)).toEqual({ ok: true, value: { at: chapel } });
    expect(checkDrop(eldaWithRope, elda, rope, basket)).toEqual({
      ok: true,
      value: { inside: basket },
    });
  });

  it("throws for an actor who does not exist", () => {
    expect(() => checkDrop(maraWithRope, npcId("npc:nobody"), rope)).toThrow(RangeError);
  });
});
