import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "../actors";
import { inventoryOf } from "../inventory";
import type { WorldObject } from "../objects";
import { visibleObjectsAt } from "../perception";
import { locationOf } from "../placement";
import { starterWorld } from "../test-world";
import { execMoveTo } from "./move-to";
import { checkUse, execUse } from "./use";
import type { UseRule } from "./use-rules";
import { good, holding, placeActor, withObject, withRules } from "./test-support";

// These test how `use` works with small rules written here. The real rules are tested in
// src/sim/starter-use-rules.test.ts.

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const chapel = locationId("loc:chapel");
const tavern = locationId("loc:tavern");
const farm = locationId("loc:farm");
const river = locationId("loc:river");
const lantern = objectId("obj:lantern");
const key = objectId("obj:chapel-key");
const reliquary = objectId("obj:reliquary");
const bucket = objectId("obj:bucket");
const rope = objectId("obj:rope");
const shovel = objectId("obj:shovel");
const bread = objectId("obj:bread");
const basket = objectId("obj:basket");
const ring = objectId("obj:ring");
const candle = objectId("obj:candle");
const at = (minute: number) => ({ day: 1, minute });

const rule = (id: string, rest: Partial<UseRule>): UseRule => ({
  id,
  when: {},
  effects: [],
  minutes: 1,
  message: "Done.",
  ...rest,
});

const rules: UseRule[] = [
  rule("light", {
    when: { objectTags: ["light"], objectProps: { lit: false } },
    effects: [{ on: "object", set: "lit", value: true }],
    message: "You light {object}.",
  }),
  rule("unlock", {
    when: { objectTags: ["key"], targetTags: ["container"], targetProps: { locked: true } },
    effects: [{ on: "target", set: "locked", value: false }],
    message: "You unlock {target} with {object}.",
  }),
  rule("fill", {
    when: { objectTags: ["vessel"], objectProps: { wet: false }, targetTags: ["water"] },
    effects: [{ on: "object", set: "wet", value: true }],
    minutes: 2,
    message: "You fill {object} at {target}.",
  }),
  rule("tie", {
    when: { objectTags: ["rope"], targetProps: { tieable: true } },
    message: "You tie {object} around {target}.",
  }),
  rule("dig", {
    when: { objectTags: ["digging"], targetTags: ["work"] },
    effects: [{ on: "here", set: "hidden", value: false }],
    minutes: 10,
    message: "You dig with {object}.",
  }),
  rule("eat", {
    when: { objectProps: { edible: true }, targetTags: ["self"] },
    needs: { hunger: -40 },
    consumes: true,
    minutes: 2,
    message: "You eat {object}.",
  }),
  rule("show", {
    when: { objectTags: ["key"], targetTags: ["person"] },
    minutes: 0,
    message: "You show {object} to {target}.",
  }),
];

const world = withRules(starterWorld(), rules);
const refusal = (...args: Parameters<typeof execUse>) => {
  const result = execUse(...args);
  return result.ok ? undefined : result.error;
};

describe("effects", () => {
  it("changes the object's property and emits used and then property_changed", () => {
    const atTavern = placeActor(world, elda, tavern);
    const { world: after, events } = good(execUse(atTavern, elda, lantern));
    expect(after.objects[lantern]?.properties.lit).toBe(true);
    expect(events).toEqual([
      {
        id: "evt:1",
        type: "used",
        time: at(360),
        actorId: elda,
        locationId: tavern,
        objectId: lantern,
        targetId: null,
        result: "You light the lantern.",
      },
      {
        id: "evt:2",
        type: "property_changed",
        time: at(360),
        actorId: elda,
        locationId: tavern,
        objectId: lantern,
        property: "lit",
        from: false,
        to: true,
      },
    ]);
    expect(after.events).toEqual(events);
  });

  it("changes the target's property when the rule says so", () => {
    const atChapel = placeActor(world, mara, chapel);
    const { world: after, events } = good(execUse(atChapel, mara, key, reliquary));
    expect(after.objects[reliquary]?.properties.locked).toBe(false);
    expect(events[0]).toMatchObject({
      type: "used",
      targetId: reliquary,
      result: "You unlock the reliquary with the chapel key.",
    });
    expect(events[1]).toMatchObject({
      type: "property_changed",
      objectId: reliquary,
      from: true,
      to: false,
    });
  });

  it("leaves a property alone, and emits nothing for it, when it already has that value", () => {
    const noOp = withRules(placeActor(world, elda, tavern), [
      rule("already", {
        when: { objectTags: ["light"] },
        effects: [{ on: "object", set: "lit", value: false }],
      }),
    ]);
    const { events } = good(execUse(noOp, elda, lantern));
    expect(events.map((event) => event.type)).toEqual(["used"]);
  });

  it("emits only used when the rule has no effects", () => {
    const hands = holding(placeActor(world, tom, farm), tom, rope, bucket);
    const { events } = good(execUse(hands, tom, rope, bucket));
    expect(events.map((event) => event.type)).toEqual(["used"]);
    expect(events[0]).toMatchObject({ result: "You tie the rope around the bucket." });
  });

  it("reveals hidden objects lying at the user's place, and only there", () => {
    const hiddenCoin: WorldObject = {
      id: objectId("obj:coin"),
      name: "Coin",
      description: "A coin.",
      tags: ["small"],
      properties: { hidden: true },
    };
    const buried = withObject(placeActor(world, tom, farm), hiddenCoin, { at: farm });
    const { world: after, events } = good(execUse(buried, tom, shovel));
    expect(after.objects[hiddenCoin.id]?.properties.hidden).toBe(false);
    expect(events.map((event) => event.type)).toEqual(["used", "property_changed"]);
    expect(events[1]).toMatchObject({ objectId: hiddenCoin.id, from: true, to: false });
    expect(after.objects[ring]?.properties.hidden).toBe(true);
    expect(visibleObjectsAt(after, farm)).toContain(hiddenCoin.id);
  });

  it("applies a rule with several effects in order, one event per change", () => {
    const many = withRules(placeActor(world, elda, tavern), [
      rule("many", {
        when: { objectTags: ["light"] },
        effects: [
          { on: "object", set: "lit", value: true },
          { on: "object", set: "broken", value: true },
          { on: "object", set: "value", value: 7 },
        ],
      }),
    ]);
    const { events } = good(execUse(many, elda, lantern));
    expect(
      events.map((event) => (event.type === "property_changed" ? event.property : event.type)),
    ).toEqual(["used", "lit", "broken", "value"]);
    expect(events[3]).toMatchObject({ from: null, to: 7 });
  });
});

describe("messages", () => {
  it("names the place, an object, yourself, and other people", () => {
    const text = (
      who: typeof mara | typeof PLAYER,
      w: typeof world,
      object: typeof key,
      target?: Parameters<typeof execUse>[3],
    ) => {
      const { events } = good(execUse(w, who, object, target));
      const used = events[0];
      return used?.type === "used" ? used.result : undefined;
    };
    const wellWorld = holding(placeActor(world, tom, locationId("loc:well")), tom, bucket);
    expect(text(tom, wellWorld, bucket)).toBe("You fill the bucket at The Well.");
    const together = placeActor(placeActor(world, mara, chapel), tom, chapel);
    expect(text(mara, together, key, tom)).toBe("You show the chapel key to that person.");
    expect(text(mara, together, key, reliquary)).toBe(
      "You unlock the reliquary with the chapel key.",
    );
    const eating = placeActor(world, elda, tavern);
    expect(text(elda, eating, bread, elda)).toBe("You eat the loaf of bread.");
  });
});

describe("what the target is", () => {
  it("is the place the user is in when none is given, matched on the place's tags", () => {
    const wellWorld = holding(placeActor(world, tom, locationId("loc:well")), tom, bucket);
    const wet = good(execUse(wellWorld, tom, bucket)).world;
    expect(wet.objects[bucket]?.properties.wet).toBe(true);
    const dry = holding(placeActor(world, tom, tavern), tom, bucket);
    expect(refusal(dry, tom, bucket)?.code).toBe("nothing_happens");
  });

  it("can be an object that is held or lying here", () => {
    const here = placeActor(world, mara, chapel);
    expect(checkUse(here, mara, key, reliquary)).toMatchObject({ ok: true });
  });

  it("can be the user themselves", () => {
    const check = checkUse(placeActor(world, elda, tavern), elda, bread, elda);
    expect(check).toMatchObject({ ok: true, value: { target: { kind: "actor", self: true } } });
  });

  it("can be someone else who is here", () => {
    const together = placeActor(placeActor(world, mara, chapel), tom, chapel);
    const check = checkUse(together, mara, key, tom);
    expect(check).toMatchObject({ ok: true, value: { target: { kind: "actor", self: false } } });
  });

  it("records the explicit target on the used event, and null when there wasn't one", () => {
    const here = placeActor(world, mara, chapel);
    expect(good(execUse(here, mara, key, reliquary)).events[0]).toMatchObject({
      targetId: reliquary,
    });
    const atTavern = placeActor(world, elda, tavern);
    expect(good(execUse(atTavern, elda, lantern)).events[0]).toMatchObject({ targetId: null });
  });
});

describe("consuming and needs", () => {
  const hungry = (hunger: number) => {
    const eater = placeActor(world, elda, tavern);
    return { ...eater, npcs: { ...eater.npcs, [elda]: { ...eater.npcs[elda]!, hunger } } };
  };

  it("uses the object up: it leaves the world and a consumed event says so", () => {
    const { world: after, events } = good(execUse(hungry(70), elda, bread, elda));
    expect(after.placements[bread]).toEqual({ gone: true });
    expect(events.map((event) => event.type)).toEqual(["used", "consumed"]);
    expect(visibleObjectsAt(after, tavern)).not.toContain(bread);
    expect(locationOf(after, bread)).toMatchObject({ ok: false });
    expect(inventoryOf(after, elda)).toEqual([]);
  });

  it("lowers the user's hunger, and not below zero", () => {
    expect(good(execUse(hungry(70), elda, bread, elda)).world.npcs[elda]?.hunger).toBe(30);
    expect(good(execUse(hungry(20), elda, bread, elda)).world.npcs[elda]?.hunger).toBe(0);
  });

  it("works for the player, who has no needs", () => {
    const player = placeActor(world, PLAYER, tavern);
    const { world: after } = good(execUse(player, PLAYER, bread, PLAYER));
    expect(after.placements[bread]).toEqual({ gone: true });
    expect(after.player.busyUntil).toEqual(at(362));
  });

  it("can't be done twice: the object is gone", () => {
    const eaten = good(execUse(hungry(70), elda, bread, elda)).world;
    const again = execUse(
      { ...eaten, npcs: { ...eaten.npcs, [elda]: { ...eaten.npcs[elda]!, busyUntil: null } } },
      elda,
      bread,
      elda,
    );
    expect(again).toMatchObject({ ok: false, error: { code: "not_here" } });
  });

  it("changes energy as well when the rule says so", () => {
    const tonic = withRules(hungry(50), [
      rule("tonic", {
        when: { objectProps: { edible: true } },
        needs: { energy: 30, hunger: -10 },
      }),
    ]);
    const { world: after } = good(execUse(tonic, elda, bread));
    expect(after.npcs[elda]).toMatchObject({ energy: 100, hunger: 40 });
  });
});

describe("time", () => {
  it("makes the user busy for the rule's minutes, saying what they are doing", () => {
    const { world: after } = good(execUse(placeActor(world, elda, tavern), elda, lantern));
    expect(after.npcs[elda]).toMatchObject({
      busyUntil: at(361),
      activity: "using the lantern",
      pending: null,
    });
    const dug = good(execUse(placeActor(world, tom, farm), tom, shovel)).world;
    expect(dug.npcs[tom]?.busyUntil).toEqual(at(370));
  });

  it("makes the user busy not at all when the rule takes no time", () => {
    const together = placeActor(placeActor(world, mara, chapel), tom, chapel);
    const { world: after } = good(execUse(together, mara, key, tom));
    expect(after.npcs[mara]).toMatchObject({ busyUntil: null, activity: "idle" });
  });
});

describe("rejections", () => {
  it("not_here: the object is somewhere else, or the target is", () => {
    expect(refusal(placeActor(world, mara, chapel), mara, rope)).toEqual({
      code: "not_here",
      message: "The rope isn't here.",
    });
    expect(refusal(placeActor(world, mara, chapel), mara, key, bucket)).toEqual({
      code: "not_here",
      message: "The bucket isn't here.",
    });
    expect(refusal(placeActor(world, mara, chapel), mara, objectId("obj:ghost"))?.message).toBe(
      "That isn't here.",
    );
  });

  it("not_here: the object is hidden, or in a closed container", () => {
    expect(refusal(placeActor(world, tom, river), tom, ring)?.code).toBe("not_here");
    expect(refusal(placeActor(world, mara, chapel), mara, objectId("obj:relic"))?.code).toBe(
      "not_here",
    );
  });

  it("not_present: the person used on is somewhere else, or doesn't exist", () => {
    expect(refusal(placeActor(world, mara, chapel), mara, key, tom)).toEqual({
      code: "not_present",
      message: "That person isn't here.",
    });
    expect(refusal(placeActor(world, mara, chapel), mara, key, npcId("npc:nobody"))?.code).toBe(
      "not_present",
    );
  });

  it("nothing_happens: no rule fits", () => {
    expect(refusal(placeActor(world, mara, chapel), mara, candle)).toEqual({
      code: "nothing_happens",
      message: "Nothing happens.",
    });
    expect(refusal(withRules(world, []), mara, key, reliquary)?.code).toBe("not_here");
    expect(
      refusal(withRules(placeActor(world, mara, chapel), []), mara, key, reliquary)?.code,
    ).toBe("nothing_happens");
  });

  it("busy: the user is still doing something", () => {
    const walking = good(execMoveTo(placeActor(world, mara, chapel), mara, tavern)).world;
    expect(refusal(walking, mara, key)?.code).toBe("busy");
  });

  it("leaves the world untouched when refused, and never changes the world it was given", () => {
    const before = structuredClone(world);
    execUse(placeActor(world, mara, chapel), mara, candle);
    execUse(world, mara, rope);
    expect(world).toEqual(before);
    expect(world.events).toEqual([]);
  });
});

describe("checkUse", () => {
  it("returns the rule that fits and says what it was matched against", () => {
    const check = checkUse(placeActor(world, mara, chapel), mara, key, reliquary);
    expect(check).toMatchObject({
      ok: true,
      value: { rule: { id: "unlock" }, target: { kind: "object", id: reliquary } },
    });
  });

  it("uses the first rule that fits when two do", () => {
    const two = withRules(placeActor(world, elda, tavern), [
      rule("first", { when: { objectTags: ["light"] }, message: "First." }),
      rule("second", { when: { objectTags: ["light"] }, message: "Second." }),
    ]);
    expect(checkUse(two, elda, lantern)).toMatchObject({
      ok: true,
      value: { rule: { id: "first" } },
    });
  });

  it("throws for an actor who does not exist", () => {
    expect(() => checkUse(world, npcId("npc:nobody"), lantern)).toThrow(RangeError);
  });
});

describe("an object inside an open container", () => {
  it("can be used where it lies", () => {
    expect(basket).toBeDefined();
    const check = checkUse(placeActor(world, elda, tavern), elda, bread, elda);
    expect(check.ok).toBe(true);
  });
});
