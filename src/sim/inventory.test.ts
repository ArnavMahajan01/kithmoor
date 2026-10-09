import { describe, expect, it } from "vitest";
import { npcId, objectId, locationId, type ObjectId } from "@shared/ids";
import { PLAYER } from "./actors";
import { canCarryMore, CARRY_LIMIT, inventoryOf, isHolding } from "./inventory";
import type { Placements } from "./placement";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const key = objectId("obj:key");
const rope = objectId("obj:rope");
const basket = objectId("obj:basket");
const bread = objectId("obj:bread");
const lantern = objectId("obj:lantern");

const placements: Placements = {
  [rope]: { heldBy: mara },
  [key]: { heldBy: mara },
  [basket]: { heldBy: tom },
  [bread]: { inside: basket },
  [lantern]: { at: locationId("loc:tavern") },
};
const world = { placements };

describe("inventoryOf", () => {
  it("lists what an actor holds directly, sorted by id", () => {
    expect(inventoryOf(world, mara)).toEqual([key, rope]);
    expect(inventoryOf(world, tom)).toEqual([basket]);
  });

  it("leaves out items inside a held container and items lying somewhere", () => {
    expect(inventoryOf(world, tom)).not.toContain(bread);
    expect(inventoryOf(world, mara)).not.toContain(lantern);
  });

  it("is empty for an actor holding nothing, and works for the player", () => {
    expect(inventoryOf(world, PLAYER)).toEqual([]);
    expect(inventoryOf({ placements: { [rope]: { heldBy: PLAYER } } }, PLAYER)).toEqual([rope]);
  });

  it("is derived: changing a placement changes the inventory", () => {
    const given = { placements: { ...placements, [rope]: { heldBy: tom } } };
    expect(inventoryOf(given, mara)).toEqual([key]);
    expect(inventoryOf(given, tom)).toEqual([basket, rope]);
  });
});

describe("isHolding", () => {
  it("is true only for the holder", () => {
    expect(isHolding(world, mara, rope)).toBe(true);
    expect(isHolding(world, tom, rope)).toBe(false);
    expect(isHolding(world, tom, bread)).toBe(false);
    expect(isHolding(world, mara, lantern)).toBe(false);
    expect(isHolding(world, mara, objectId("obj:ghost"))).toBe(false);
  });
});

describe("canCarryMore", () => {
  const holding = (count: number): Placements => {
    const result: Record<ObjectId, { heldBy: typeof mara }> = {};
    for (let i = 0; i < count; i++) result[objectId(`obj:thing-${i}`)] = { heldBy: mara };
    return result;
  };

  it("uses a limit of six", () => {
    expect(CARRY_LIMIT).toBe(6);
  });

  it("is true below the limit and false at it", () => {
    expect(canCarryMore({ placements: holding(0) }, mara)).toBe(true);
    expect(canCarryMore({ placements: holding(CARRY_LIMIT - 1) }, mara)).toBe(true);
    expect(canCarryMore({ placements: holding(CARRY_LIMIT) }, mara)).toBe(false);
    expect(canCarryMore({ placements: holding(CARRY_LIMIT + 1) }, mara)).toBe(false);
  });

  it("counts only the asking actor's items", () => {
    expect(canCarryMore({ placements: holding(CARRY_LIMIT) }, tom)).toBe(true);
  });
});
