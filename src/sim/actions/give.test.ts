import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "../actors";
import { inventoryOf } from "../inventory";
import { starterWorld } from "../test-world";
import { checkGive, execGive } from "./give";
import { execMoveTo } from "./move-to";
import { good, holding, placeActor } from "./test-support";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const chapel = locationId("loc:chapel");
const chapelKey = objectId("obj:chapel-key");
const rope = objectId("obj:rope");
const basket = objectId("obj:basket");
const bread = objectId("obj:bread");
const at = (minute: number) => ({ day: 1, minute });

/** Mara (holding the chapel key) and Tom, together at the chapel. */
const together = placeActor(placeActor(starterWorld(), mara, chapel), tom, chapel);

const refusal = (...args: Parameters<typeof execGive>) => {
  const result = execGive(...args);
  return result.ok ? undefined : result.error;
};

describe("execGive", () => {
  it("moves the placement from the giver to the recipient", () => {
    const { world } = good(execGive(together, mara, chapelKey, tom));
    expect(world.placements[chapelKey]).toEqual({ heldBy: tom });
    expect(inventoryOf(world, mara)).toEqual([]);
    expect(inventoryOf(world, tom)).toEqual([chapelKey]);
  });

  it("emits gave, at the giver's place", () => {
    const { events } = good(execGive(together, mara, chapelKey, tom));
    expect(events).toEqual([
      {
        id: "evt:1",
        type: "gave",
        time: at(360),
        actorId: mara,
        locationId: chapel,
        objectId: chapelKey,
        recipientId: tom,
      },
    ]);
  });

  it("is instant, and the recipient always accepts", () => {
    const { world } = good(execGive(together, mara, chapelKey, tom));
    expect(world.npcs[mara]).toMatchObject({ busyUntil: null, activity: "idle" });
    expect(world.npcs[tom]).toMatchObject({ busyUntil: null, activity: "idle" });
  });

  it("works to and from the player", () => {
    const withPlayer = placeActor(together, PLAYER, chapel);
    const toPlayer = good(execGive(withPlayer, mara, chapelKey, PLAYER)).world;
    expect(toPlayer.placements[chapelKey]).toEqual({ heldBy: PLAYER });
    const back = good(execGive(toPlayer, PLAYER, chapelKey, tom)).world;
    expect(back.placements[chapelKey]).toEqual({ heldBy: tom });
  });

  it("hands over a container with what is inside it", () => {
    const world = holding(together, mara, basket);
    const { world: after } = good(execGive(world, mara, basket, tom));
    expect(after.placements[basket]).toEqual({ heldBy: tom });
    expect(after.placements[bread]).toEqual({ inside: basket });
  });

  it("does not change the world it was given", () => {
    const before = structuredClone(together);
    execGive(together, mara, chapelKey, tom);
    execGive(together, mara, rope, tom);
    expect(together).toEqual(before);
  });
});

describe("rejections", () => {
  it("not_holding: the giver doesn't have it", () => {
    expect(refusal(together, mara, rope, tom)).toEqual({
      code: "not_holding",
      message: "You aren't holding the rope.",
    });
    expect(refusal(together, tom, chapelKey, mara)?.code).toBe("not_holding");
  });

  it("not_present: the recipient is somewhere else, or doesn't exist", () => {
    const apart = placeActor(together, tom, locationId("loc:river"));
    expect(refusal(apart, mara, chapelKey, tom)).toEqual({
      code: "not_present",
      message: "That person isn't here.",
    });
    expect(refusal(together, mara, chapelKey, npcId("npc:nobody"))?.code).toBe("not_present");
    expect(refusal(together, mara, chapelKey, PLAYER)?.code).toBe("not_present");
  });

  it("recipient_hands_full: the recipient can't carry any more", () => {
    const full = holding(
      together,
      tom,
      objectId("obj:lantern"),
      objectId("obj:ale-mug"),
      objectId("obj:knife"),
      objectId("obj:shovel"),
      objectId("obj:candle"),
      objectId("obj:prayer-book"),
    );
    expect(inventoryOf(full, tom)).toHaveLength(6);
    expect(refusal(full, mara, chapelKey, tom)).toEqual({
      code: "recipient_hands_full",
      message: "Their hands are full.",
    });
  });

  it("nothing_happens: giving something to yourself", () => {
    expect(refusal(together, mara, chapelKey, mara)?.code).toBe("nothing_happens");
  });

  it("busy: the giver is still doing something", () => {
    const walking = good(execMoveTo(together, mara, locationId("loc:tavern"))).world;
    expect(refusal(walking, mara, chapelKey, tom)?.code).toBe("busy");
  });

  it("leaves the world untouched when refused", () => {
    expect(execGive(together, mara, rope, tom).ok).toBe(false);
    expect(together.events).toEqual([]);
  });
});

describe("checkGive", () => {
  it("says yes without changing anything", () => {
    const before = structuredClone(together);
    expect(checkGive(together, mara, chapelKey, tom)).toEqual({ ok: true, value: undefined });
    expect(together).toEqual(before);
  });

  it("throws for a giver who does not exist", () => {
    expect(() => checkGive(together, npcId("npc:nobody"), chapelKey, tom)).toThrow(RangeError);
  });
});
