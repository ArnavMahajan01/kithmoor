import { expect, it } from "vitest";
import { ALL_LOCATIONS, ALL_LOCATION_EDGES, RIVER, HERB_HUT, SMITHY } from "@content/locations";
import { STARTER_NPCS } from "@content/npcs";
import {
  ALL_OBJECTS,
  ALL_PLACEMENTS,
  starterObjects,
  HAMMER,
  WOODEN_SWORD,
  TOY_BOAT,
  SLEEPING_DRAUGHT,
  COPPER_POT,
  PLANT_POT,
} from "@content/objects";
import { ALL_USE_RULES } from "@content/use-rules";
import { createWorld } from "./world";
import { ObjectSchema } from "./objects";
import { missingPlacements, validatePlacements } from "./placement";
import { UseRuleSchema } from "./actions/use-rules";
import { execUse } from "./actions/use";
import { good, holding, placeActor, withProperties } from "./actions/test-support";
import { PLAYER } from "./actors";

const fresh = () =>
  createWorld({
    seed: 42,
    locations: ALL_LOCATIONS,
    edges: ALL_LOCATION_EDGES,
    npcs: STARTER_NPCS,
    objects: ALL_OBJECTS,
    placements: ALL_PLACEMENTS,
    useRules: ALL_USE_RULES,
  });
it("validates thirty-one uniquely placed objects, retaining the starter fifteen and container capacities", () => {
  expect(ALL_OBJECTS).toHaveLength(31);
  expect(ALL_OBJECTS.slice(0, 15)).toEqual(starterObjects);
  expect(new Set(ALL_OBJECTS.map((o) => o.id)).size).toBe(31);
  for (const object of ALL_OBJECTS)
    expect(ObjectSchema.safeParse(object).success, object.id).toBe(true);
  for (const rule of ALL_USE_RULES)
    expect(UseRuleSchema.safeParse(rule).success, rule.id).toBe(true);
  const world = fresh();
  expect(missingPlacements(world.objects, world.placements)).toEqual([]);
  expect(
    validatePlacements(world.objects, world.placements, {
      locations: world.graph.locations,
      npcs: world.npcs,
    }).ok,
  ).toBe(true);
});
it("repairs a broken object with the hammer and wets a retrieved toy boat at water", () => {
  const repair = holding(placeActor(fresh(), PLAYER, SMITHY), PLAYER, HAMMER, WOODEN_SWORD);
  const result = good(
    execUse(withProperties(repair, WOODEN_SWORD, { broken: true }), PLAYER, HAMMER, WOODEN_SWORD),
  );
  expect(result.world.objects[WOODEN_SWORD]?.properties.broken).toBe(false);
  const boat = holding(placeActor(fresh(), PLAYER, RIVER), PLAYER, TOY_BOAT);
  const floated = good(execUse(boat, PLAYER, TOY_BOAT));
  expect(floated.world.objects[TOY_BOAT]?.properties.wet).toBe(true);
  expect(floated.world.placements[TOY_BOAT]).toEqual({ heldBy: PLAYER });
});
it("consumes a sleeping draught and waters a nearby plant using a filled pot", () => {
  const drink = holding(placeActor(fresh(), PLAYER, HERB_HUT), PLAYER, SLEEPING_DRAUGHT);
  const rested = good(execUse(drink, PLAYER, SLEEPING_DRAUGHT, PLAYER));
  expect(rested.world.placements[SLEEPING_DRAUGHT]).toEqual({ gone: true });
  const water = withProperties(
    holding(placeActor(fresh(), PLAYER, HERB_HUT), PLAYER, COPPER_POT),
    COPPER_POT,
    { wet: true },
  );
  expect(
    good(execUse(water, PLAYER, COPPER_POT, PLANT_POT)).world.objects[PLANT_POT]?.properties.wet,
  ).toBe(true);
});
