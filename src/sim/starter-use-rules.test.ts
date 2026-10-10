import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId, type ObjectId } from "@shared/ids";
import { starterLocations } from "@content/locations";
import { starterObjects } from "@content/objects";
import { starterUseRules } from "@content/use-rules";
import { PLAYER, type ActorId } from "./actors";
import { good, holding, placeActor, withObject } from "./actions/test-support";
import type { ActionOutcome } from "./actions/types";
import { execUse } from "./actions/use";
import { UseRuleSchema } from "./actions/use-rules";
import { inventoryOf } from "./inventory";
import { isKnownProperty } from "./properties";
import { visibleObjectsAt } from "./perception";
import { starterWorld } from "./test-world";
import type { WorldState } from "./world";

// One test per starter rule, plus checks that the rules only mention tags and properties that exist.

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const chapel = locationId("loc:chapel");
const tavern = locationId("loc:tavern");
const well = locationId("loc:well");
const river = locationId("loc:river");
const farm = locationId("loc:farm");
const forest = locationId("loc:forest-edge");
const lantern = objectId("obj:lantern");
const candle = objectId("obj:candle");
const bucket = objectId("obj:bucket");
const rope = objectId("obj:rope");
const shovel = objectId("obj:shovel");
const rod = objectId("obj:fishing-rod");
const key = objectId("obj:chapel-key");
const reliquary = objectId("obj:reliquary");
const relic = objectId("obj:relic");
const bread = objectId("obj:bread");
const ring = objectId("obj:ring");

const world = starterWorld();

const messageOf = (outcome: ActionOutcome) => {
  const used = outcome.events[0];
  return used?.type === "used" ? used.result : undefined;
};
const types = (events: readonly { type: string }[]) => events.map((event) => event.type);
const use = (w: WorldState, who: ActorId, object: ObjectId, target?: ObjectId | ActorId) =>
  good(execUse(w, who, object, target));
const nothing = (w: WorldState, who: ActorId, object: ObjectId, target?: ObjectId | ActorId) => {
  const result = execUse(w, who, object, target);
  return result.ok ? "something happened" : result.error.code;
};

/** A scenario for each rule id: what happens when it fires. */
const scenarios: Record<string, () => void> = {
  "light-source-on": () => {
    const out = use(placeActor(world, elda, tavern), elda, lantern);
    expect(out.world.objects[lantern]?.properties.lit).toBe(true);
    expect(messageOf(out)).toBe("You light the lantern.");
    expect(types(out.events)).toEqual(["used", "property_changed"]);
  },
  "light-source-off": () => {
    const out = use(placeActor(world, mara, chapel), mara, candle);
    expect(out.world.objects[candle]?.properties.lit).toBe(false);
    expect(messageOf(out)).toBe("You snuff out the candle.");
    // and a lit lantern can be snuffed too
    const lit = use(placeActor(world, elda, tavern), elda, lantern).world;
    const freed = {
      ...lit,
      npcs: { ...lit.npcs, [elda]: { ...lit.npcs[elda]!, busyUntil: null } },
    };
    expect(use(freed, elda, lantern).world.objects[lantern]?.properties.lit).toBe(false);
  },
  "fill-vessel": () => {
    const atWell = holding(placeActor(world, tom, well), tom, bucket);
    expect(use(atWell, tom, bucket).world.objects[bucket]?.properties.wet).toBe(true);
    const atRiver = holding(placeActor(world, tom, river), tom, bucket);
    const out = use(atRiver, tom, bucket);
    expect(messageOf(out)).toBe("You fill the bucket at The River.");
    expect(nothing(holding(placeActor(world, tom, tavern), tom, bucket), tom, bucket)).toBe(
      "nothing_happens",
    );
    expect(nothing(out.world, tom, bucket)).not.toBe("something happened");
  },
  "tie-rope": () => {
    const hands = holding(placeActor(world, tom, well), tom, rope, bucket);
    const out = use(hands, tom, rope, bucket);
    expect(types(out.events)).toEqual(["used"]);
    expect(messageOf(out)).toBe("You tie the rope firmly around the bucket.");
    expect(nothing(holding(placeActor(world, tom, well), tom, rope), tom, rope, shovel)).toBe(
      "not_here",
    );
  },
  "dig-farmland": () => {
    const buried = withObject(
      placeActor(world, tom, farm),
      {
        id: objectId("obj:buried"),
        name: "Buried Box",
        description: "A box.",
        tags: [],
        properties: { hidden: true },
      },
      { at: farm },
    );
    const out = use(buried, tom, shovel);
    expect(messageOf(out)).toBe("You dig through the soil with the shovel.");
    expect(visibleObjectsAt(out.world, farm)).toContain("obj:buried");
    expect(types(out.events)).toEqual(["used", "property_changed"]);
  },
  "dig-wilds": () => {
    const atForest = holding(placeActor(world, tom, forest), tom, shovel);
    const out = use(atForest, tom, shovel);
    expect(messageOf(out)).toBe("You turn over the ground at Forest Edge with the shovel.");
    expect(nothing(holding(placeActor(world, tom, tavern), tom, shovel), tom, shovel)).toBe(
      "nothing_happens",
    );
  },
  "rake-shallows": () => {
    const atRiver = holding(placeActor(world, tom, river), tom, shovel);
    expect(visibleObjectsAt(atRiver, river)).not.toContain(ring);
    const out = use(atRiver, tom, shovel);
    expect(messageOf(out)).toBe("You rake the shallows with the shovel.");
    expect(out.world.objects[ring]?.properties.hidden).toBe(false);
    expect(visibleObjectsAt(out.world, river)).toContain(ring);
    const atWell = holding(placeActor(world, tom, well), tom, shovel);
    expect(nothing(atWell, tom, shovel)).toBe("nothing_happens");
  },
  "cast-line": () => {
    const atRiver = holding(placeActor(world, tom, river), tom, rod);
    const out = use(atRiver, tom, rod);
    expect(messageOf(out)).toBe("You cast the fishing rod into the water and wait for a bite.");
    expect(types(out.events)).toEqual(["used"]);
    expect(out.world.npcs[tom]?.busyUntil).toEqual({ day: 1, minute: 365 });
  },
  "unlock-container": () => {
    const here = placeActor(world, mara, chapel);
    const out = use(here, mara, key, reliquary);
    expect(out.world.objects[reliquary]?.properties.locked).toBe(false);
    expect(messageOf(out)).toBe("You unlock the reliquary with the chapel key.");
    // the key does nothing to a container that isn't locked
    const free = {
      ...out.world,
      npcs: { ...out.world.npcs, [mara]: { ...out.world.npcs[mara]!, busyUntil: null } },
    };
    expect(use(free, mara, key, reliquary).world.objects[reliquary]?.properties.locked).toBe(true);
  },
  "lock-container": () => {
    let w = use(placeActor(world, mara, chapel), mara, key, reliquary).world; // unlocked, closed
    w = { ...w, npcs: { ...w.npcs, [mara]: { ...w.npcs[mara]!, busyUntil: null } } };
    const out = use(w, mara, key, reliquary);
    expect(out.world.objects[reliquary]?.properties.locked).toBe(true);
    expect(messageOf(out)).toBe("You lock the reliquary with the chapel key.");
  },
  "open-container": () => {
    let w = use(placeActor(world, mara, chapel), mara, key, reliquary).world;
    w = { ...w, npcs: { ...w.npcs, [mara]: { ...w.npcs[mara]!, busyUntil: null } } };
    expect(visibleObjectsAt(w, chapel)).not.toContain(relic);
    const out = use(w, mara, reliquary);
    expect(out.world.objects[reliquary]?.properties.open).toBe(true);
    expect(messageOf(out)).toBe("You open the reliquary.");
    expect(visibleObjectsAt(out.world, chapel)).toContain(relic);
    expect(nothing(placeActor(world, mara, chapel), mara, reliquary)).toBe("nothing_happens");
  },
  "close-container": () => {
    let w = use(placeActor(world, mara, chapel), mara, key, reliquary).world;
    w = { ...w, npcs: { ...w.npcs, [mara]: { ...w.npcs[mara]!, busyUntil: null } } };
    w = use(w, mara, reliquary).world;
    w = { ...w, npcs: { ...w.npcs, [mara]: { ...w.npcs[mara]!, busyUntil: null } } };
    const out = use(w, mara, reliquary);
    expect(out.world.objects[reliquary]?.properties.open).toBe(false);
    expect(messageOf(out)).toBe("You close the reliquary.");
    expect(visibleObjectsAt(out.world, chapel)).not.toContain(relic);
  },
  "eat-food": () => {
    const hungry = placeActor(world, elda, tavern);
    const state = {
      ...hungry,
      npcs: { ...hungry.npcs, [elda]: { ...hungry.npcs[elda]!, hunger: 70 } },
    };
    const out = use(state, elda, bread, elda);
    expect(out.world.npcs[elda]?.hunger).toBe(30);
    expect(out.world.placements[bread]).toEqual({ gone: true });
    expect(types(out.events)).toEqual(["used", "consumed"]);
    expect(messageOf(out)).toBe("You eat the loaf of bread.");
    expect(inventoryOf(out.world, elda)).toEqual([]);
    expect(nothing(state, elda, bread)).toBe("nothing_happens");
  },
};

describe("every starter rule", () => {
  it("has a scenario test, and no scenario is for a rule that doesn't exist", () => {
    expect(Object.keys(scenarios).sort()).toEqual(starterUseRules.map((rule) => rule.id).sort());
  });

  for (const [id, scenario] of Object.entries(scenarios)) {
    it(`${id} does what it says`, scenario);
  }

  it("passes UseRuleSchema, with unique ids", () => {
    for (const rule of starterUseRules) {
      expect(UseRuleSchema.safeParse(rule).error, rule.id).toBeUndefined();
    }
    const ids = starterUseRules.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is about 12 rules", () => {
    expect(starterUseRules.length).toBeGreaterThanOrEqual(12);
  });

  it("only mentions properties from the vocabulary", () => {
    for (const rule of starterUseRules) {
      const names = [
        ...Object.keys(rule.when.objectProps ?? {}),
        ...Object.keys(rule.when.targetProps ?? {}),
        ...rule.effects.map((effect) => effect.set),
      ];
      for (const name of names) expect(isKnownProperty(name), `${rule.id}: ${name}`).toBe(true);
    }
  });

  it("only mentions tags that exist on a starter object or place (or are a person's tags)", () => {
    const known = new Set<string>(["self", "person"]);
    for (const object of starterObjects) for (const tag of object.tags) known.add(tag);
    for (const location of starterLocations) for (const tag of location.tags) known.add(tag);
    for (const rule of starterUseRules) {
      for (const tag of [...(rule.when.objectTags ?? []), ...(rule.when.targetTags ?? [])]) {
        expect(known.has(tag), `${rule.id}: ${tag}`).toBe(true);
      }
    }
  });

  it("only mentions property values that some starter object could have", () => {
    const withProp = (name: string) => starterObjects.some((object) => name in object.properties);
    for (const rule of starterUseRules) {
      for (const name of Object.keys(rule.when.objectProps ?? {})) {
        expect(withProp(name), `${rule.id}: ${name}`).toBe(true);
      }
    }
  });
});

describe("a full story with the real rules", () => {
  it("Mara unlocks and opens the reliquary, and the player can then take the relic", () => {
    let w = placeActor(placeActor(world, mara, chapel), PLAYER, chapel);
    const free = (state: WorldState): WorldState => ({
      ...state,
      npcs: { ...state.npcs, [mara]: { ...state.npcs[mara]!, busyUntil: null, activity: "idle" } },
    });
    w = free(use(w, mara, key, reliquary).world);
    w = free(use(w, mara, reliquary).world);
    expect(visibleObjectsAt(w, chapel)).toContain(relic);
  });
});
