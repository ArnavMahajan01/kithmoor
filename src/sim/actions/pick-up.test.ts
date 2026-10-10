import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "../actors";
import { inventoryOf } from "../inventory";
import { visibleObjectsAt } from "../perception";
import { contentsOf } from "../placement";
import { dueThinkers, tick } from "../scheduler";
import { starterWorld } from "../test-world";
import { execMoveTo } from "./move-to";
import { checkPickUp, execPickUp } from "./pick-up";
import { good, holding, placeActor, withProperties } from "./test-support";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const chapel = locationId("loc:chapel");
const tavern = locationId("loc:tavern");
const river = locationId("loc:river");
const candle = objectId("obj:candle");
const reliquary = objectId("obj:reliquary");
const relic = objectId("obj:relic");
const basket = objectId("obj:basket");
const bread = objectId("obj:bread");
const rope = objectId("obj:rope");
const ring = objectId("obj:ring");
const chapelKey = objectId("obj:chapel-key");
const at = (minute: number) => ({ day: 1, minute });

const atChapel = placeActor(starterWorld(), mara, chapel);

/** The rejection from picking up, or undefined if it worked. */
const refusal = (
  world: typeof atChapel,
  who: typeof mara | typeof PLAYER,
  thing: typeof candle,
) => {
  const result = execPickUp(world, who, thing);
  return result.ok ? undefined : result.error;
};

describe("execPickUp", () => {
  it("moves the placement to heldBy the actor", () => {
    const { world } = good(execPickUp(atChapel, mara, candle));
    expect(world.placements[candle]).toEqual({ heldBy: mara });
    expect(inventoryOf(world, mara)).toEqual([candle, chapelKey]);
    expect(visibleObjectsAt(world, chapel)).not.toContain(candle);
  });

  it("emits picked_up with where the object came from", () => {
    const { events } = good(execPickUp(atChapel, mara, candle));
    expect(events).toEqual([
      {
        id: "evt:1",
        type: "picked_up",
        time: at(360),
        actorId: mara,
        locationId: chapel,
        objectId: candle,
        from: { at: chapel },
      },
    ]);
  });

  it("takes a minute: the actor is busy until then, doing the right thing", () => {
    const { world } = good(execPickUp(atChapel, mara, candle));
    expect(world.npcs[mara]).toMatchObject({
      busyUntil: at(361),
      activity: "picking up the candle",
      pending: null,
    });
    expect(dueThinkers(world)).not.toContain(mara);
    const later = tick(world, 1);
    expect(later.npcs[mara]).toMatchObject({ busyUntil: null, activity: "idle" });
    expect(dueThinkers(later)).toContain(mara);
  });

  it("takes an object out of an open container, and records the container as where it came from", () => {
    const world = placeActor(starterWorld(), elda, tavern);
    const { world: after, events } = good(execPickUp(world, elda, bread));
    expect(after.placements[bread]).toEqual({ heldBy: elda });
    expect(contentsOf(after, basket)).toEqual([]);
    expect(events[0]).toMatchObject({ type: "picked_up", from: { inside: basket } });
  });

  it("takes a whole container with what is inside it", () => {
    const world = placeActor(starterWorld(), elda, tavern);
    const { world: after } = good(execPickUp(world, elda, basket));
    expect(after.placements[bread]).toEqual({ inside: basket });
    expect(inventoryOf(after, elda)).toEqual([basket]);
  });

  it("works for the player", () => {
    const world = placeActor(starterWorld(), PLAYER, tavern);
    const { world: after } = good(execPickUp(world, PLAYER, bread));
    expect(after.placements[bread]).toEqual({ heldBy: PLAYER });
    expect(after.player.busyUntil).toEqual(at(361));
  });

  it("leaves everyone else and everything else alone", () => {
    const { world } = good(execPickUp(atChapel, mara, candle));
    expect(world.npcs[tom]).toBe(atChapel.npcs[tom]);
    expect(world.graph).toBe(atChapel.graph);
    expect(world.placements[reliquary]).toEqual(atChapel.placements[reliquary]);
  });

  it("does not change the world it was given", () => {
    const before = structuredClone(atChapel);
    execPickUp(atChapel, mara, candle);
    execPickUp(atChapel, mara, reliquary);
    expect(atChapel).toEqual(before);
  });
});

describe("rejections", () => {
  it("not_here: the object is in another place, doesn't exist, or is in someone's hands", () => {
    expect(refusal(atChapel, mara, rope)).toEqual({
      code: "not_here",
      message: "The rope isn't here.",
    });
    expect(refusal(atChapel, mara, objectId("obj:ghost"))).toEqual({
      code: "not_here",
      message: "That isn't here.",
    });
    const tomHere = placeActor(atChapel, tom, chapel);
    expect(refusal(tomHere, tom, chapelKey)).toEqual({
      code: "not_here",
      message: "The chapel key isn't here.",
    });
  });

  it("not_here: the object is hidden", () => {
    const world = placeActor(starterWorld(), tom, river);
    expect(refusal(world, tom, ring)).toEqual({
      code: "not_here",
      message: "The child's ring isn't here.",
    });
    const revealed = withProperties(world, ring, { hidden: false });
    expect(good(execPickUp(revealed, tom, ring)).world.placements[ring]).toEqual({ heldBy: tom });
  });

  it("not_here: the object is inside a closed or locked container, until it is opened", () => {
    expect(refusal(atChapel, mara, relic)).toEqual({
      code: "not_here",
      message: "The saint's relic isn't here.",
    });
    const unlockedButShut = withProperties(atChapel, reliquary, { locked: false });
    expect(refusal(unlockedButShut, mara, relic)?.code).toBe("not_here");
    const opened = withProperties(atChapel, reliquary, { locked: false, open: true });
    expect(good(execPickUp(opened, mara, relic)).world.placements[relic]).toEqual({ heldBy: mara });
  });

  it("not_here: the object is inside a container that is itself hidden", () => {
    const world = withProperties(placeActor(starterWorld(), elda, tavern), basket, {
      hidden: true,
    });
    expect(refusal(world, elda, bread)?.code).toBe("not_here");
  });

  it("too_heavy: the object is heavy", () => {
    expect(refusal(atChapel, mara, reliquary)).toEqual({
      code: "too_heavy",
      message: "The reliquary is too heavy to pick up.",
    });
  });

  it("hands_full: the actor already carries the most they can", () => {
    const full = holding(
      atChapel,
      mara,
      objectId("obj:lantern"),
      objectId("obj:ale-mug"),
      objectId("obj:knife"),
      objectId("obj:shovel"),
      rope,
    );
    expect(inventoryOf(full, mara)).toHaveLength(6);
    expect(refusal(full, mara, candle)).toEqual({
      code: "hands_full",
      message: "Your hands are full.",
    });
  });

  it("already_holding: the actor is holding it", () => {
    expect(refusal(atChapel, mara, chapelKey)).toEqual({
      code: "already_holding",
      message: "You are already holding the chapel key.",
    });
  });

  it("busy: the actor is still doing something", () => {
    const walking = good(execMoveTo(atChapel, mara, tavern)).world;
    expect(refusal(walking, mara, candle)?.code).toBe("busy");
    const picking = good(execPickUp(atChapel, mara, candle)).world;
    expect(refusal(picking, mara, objectId("obj:prayer-book"))?.code).toBe("busy");
  });

  it("leaves the world untouched when refused", () => {
    const result = execPickUp(atChapel, mara, rope);
    expect(result.ok).toBe(false);
    expect(atChapel.events).toEqual([]);
  });

  it("order of checks: already holding comes before anything else about the object", () => {
    const heavyKey = withProperties(atChapel, chapelKey, { heavy: true });
    expect(refusal(heavyKey, mara, chapelKey)?.code).toBe("already_holding");
  });
});

describe("checkPickUp", () => {
  it("returns the object when the actor can take it, and changes nothing", () => {
    const before = structuredClone(atChapel);
    const result = checkPickUp(atChapel, mara, candle);
    expect(result.ok && result.value.name).toBe("Candle");
    expect(atChapel).toEqual(before);
  });

  it("throws for an actor who does not exist", () => {
    expect(() => checkPickUp(atChapel, npcId("npc:nobody"), candle)).toThrow(RangeError);
  });
});
