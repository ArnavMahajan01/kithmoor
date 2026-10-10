import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId, type ObjectId } from "@shared/ids";
import type { WorldObject } from "./objects";
import { PLAYER } from "./actors";
import {
  contentsOf,
  locationOf,
  missingPlacements,
  PlacementSchema,
  validatePlacements,
  type PlacementWorld,
  type Placements,
} from "./placement";

const square = locationId("loc:square");
const tavern = locationId("loc:tavern");
const mara = npcId("npc:mara");
const cart = objectId("obj:cart");
const box = objectId("obj:box");
const coin = objectId("obj:coin");
const ring = objectId("obj:ring");
const rope = objectId("obj:rope");

const thing = (id: ObjectId, extra: Partial<WorldObject> = {}): WorldObject => ({
  id,
  name: id,
  description: `The ${id}.`,
  tags: [],
  properties: {},
  ...extra,
});
const container = (id: ObjectId, capacity?: number): WorldObject =>
  thing(id, capacity === undefined ? { tags: ["container"] } : { tags: ["container"], capacity });

const objects: Readonly<Record<ObjectId, WorldObject>> = {
  [cart]: container(cart),
  [box]: container(box, 2),
  [coin]: thing(coin),
  [ring]: thing(ring),
  [rope]: thing(rope),
};

// A coin in a box in a cart at the square; Mara (at the tavern) holds the ring; the player holds the rope.
const world: PlacementWorld = {
  placements: {
    [cart]: { at: square },
    [box]: { inside: cart },
    [coin]: { inside: box },
    [ring]: { heldBy: mara },
    [rope]: { heldBy: PLAYER },
  },
  npcs: { [mara]: { location: tavern } },
  player: { location: square },
};

describe("locationOf", () => {
  it("resolves two levels of nesting", () => {
    expect(locationOf(world, coin)).toEqual({ ok: true, value: square });
    expect(locationOf(world, box)).toEqual({ ok: true, value: square });
  });

  it("resolves held items to the holder's location", () => {
    expect(locationOf(world, ring)).toEqual({ ok: true, value: tavern });
    expect(locationOf(world, rope)).toEqual({ ok: true, value: square });
  });

  it("resolves an item inside a container that someone holds", () => {
    const held = { ...world, placements: { ...world.placements, [cart]: { heldBy: mara } } };
    expect(locationOf(held, coin)).toEqual({ ok: true, value: tavern });
  });

  it("returns an error for an unplaced object, an unknown holder, or a cycle", () => {
    expect(locationOf(world, objectId("obj:ghost"))).toEqual({
      ok: false,
      error: "obj:ghost has no placement",
    });
    const unknownHolder = { ...world, placements: { [ring]: { heldBy: npcId("npc:nobody") } } };
    expect(locationOf(unknownHolder, ring).ok).toBe(false);
    const looped = { ...world, placements: { [box]: { inside: cart }, [cart]: { inside: box } } };
    expect(locationOf(looped, box).ok).toBe(false);
  });
});

describe("contentsOf", () => {
  it("lists what is directly inside, sorted by id", () => {
    const placements = { ...world.placements, [ring]: { inside: box } };
    expect(contentsOf({ placements }, box)).toEqual([coin, ring]);
    expect(contentsOf(world, cart)).toEqual([box]);
  });

  it("returns an empty list for an empty or unknown container", () => {
    expect(contentsOf(world, rope)).toEqual([]);
    expect(contentsOf(world, objectId("obj:ghost"))).toEqual([]);
  });
});

describe("validatePlacements", () => {
  it("accepts consistent placements", () => {
    expect(validatePlacements(objects, world.placements)).toEqual({ ok: true, value: undefined });
  });

  it("rejects a box inside itself with a clear error", () => {
    const placements: Placements = { [box]: { inside: box } };
    expect(validatePlacements(objects, placements)).toEqual({
      ok: false,
      error: ["placement cycle: obj:box is inside obj:box"],
    });
  });

  it("rejects a box inside its own contents, reporting the cycle once", () => {
    const placements: Placements = {
      [cart]: { inside: box },
      [box]: { inside: cart },
      [coin]: { inside: box },
    };
    expect(validatePlacements(objects, placements)).toEqual({
      ok: false,
      error: ["placement cycle: obj:box is inside obj:cart is inside obj:box"],
    });
  });

  it("rejects placing something inside a non-container or an unknown object", () => {
    const placements: Placements = {
      [coin]: { inside: rope },
      [ring]: { inside: objectId("obj:ghost") },
    };
    expect(validatePlacements(objects, placements)).toEqual({
      ok: false,
      error: [
        "obj:coin is inside obj:rope, which is not a container",
        "obj:ring is inside unknown object obj:ghost",
      ],
    });
  });

  it("rejects an over-full container and a placement for an unknown object", () => {
    const placements: Placements = {
      [coin]: { inside: box },
      [ring]: { inside: box },
      [rope]: { inside: box },
      [objectId("obj:ghost")]: { at: square },
    };
    expect(validatePlacements(objects, placements)).toEqual({
      ok: false,
      error: [
        "obj:ghost is placed but is not a known object",
        "obj:box holds 3 objects but its capacity is 2",
      ],
    });
  });
});

describe("validatePlacements with targets", () => {
  const targets = { locations: { [square]: true, [tavern]: true }, npcs: { [mara]: true } };

  it("accepts placements that point at real locations and villagers", () => {
    expect(validatePlacements(objects, world.placements, targets)).toEqual({
      ok: true,
      value: undefined,
    });
  });

  it("rejects an unknown location and an unknown holder, but never the player", () => {
    const placements: Placements = {
      [cart]: { at: locationId("loc:nowhere") },
      [ring]: { heldBy: npcId("npc:nobody") },
      [rope]: { heldBy: PLAYER },
    };
    expect(validatePlacements(objects, placements, targets)).toEqual({
      ok: false,
      error: [
        "obj:cart is at unknown location loc:nowhere",
        "obj:ring is held by unknown npc:nobody",
      ],
    });
  });
});

describe("missingPlacements", () => {
  it("lists objects without a placement, sorted by id", () => {
    const rest: Placements = { ...world.placements };
    delete (rest as Record<ObjectId, unknown>)[rope];
    delete (rest as Record<ObjectId, unknown>)[box];
    expect(missingPlacements(objects, rest)).toEqual([
      "obj:box has no placement",
      "obj:rope has no placement",
    ]);
    expect(missingPlacements(objects, world.placements)).toEqual([]);
  });
});

describe("a placement of gone", () => {
  it("is accepted by the schema, but only as { gone: true }", () => {
    expect(PlacementSchema.safeParse({ gone: true }).success).toBe(true);
    expect(PlacementSchema.safeParse({ gone: false }).success).toBe(false);
    expect(PlacementSchema.safeParse({ gone: true, at: "loc:square" }).success).toBe(false);
  });

  it("means the object is nowhere: locationOf says so", () => {
    const used: PlacementWorld = {
      ...world,
      placements: { ...world.placements, [coin]: { gone: true } },
    };
    expect(locationOf(used, coin)).toEqual({ ok: false, error: "obj:coin is gone" });
  });

  it("is valid, and not counted as inside, held by, or at anything", () => {
    const placements: Placements = { ...world.placements, [coin]: { gone: true } };
    expect(validatePlacements(objects, placements)).toEqual({ ok: true, value: undefined });
    expect(contentsOf({ placements }, box)).toEqual([]);
    expect(missingPlacements(objects, placements)).toEqual([]);
  });
});

describe("PlacementSchema", () => {
  it("accepts the three placement shapes", () => {
    expect(PlacementSchema.safeParse({ at: "loc:square" }).success).toBe(true);
    expect(PlacementSchema.safeParse({ heldBy: "npc:mara" }).success).toBe(true);
    expect(PlacementSchema.safeParse({ heldBy: "player" }).success).toBe(true);
    expect(PlacementSchema.safeParse({ inside: "obj:box" }).success).toBe(true);
  });

  it("rejects wrong id kinds and mixed shapes", () => {
    expect(PlacementSchema.safeParse({ at: "obj:box" }).success).toBe(false);
    expect(PlacementSchema.safeParse({ heldBy: "mara" }).success).toBe(false);
    expect(PlacementSchema.safeParse({ at: "loc:square", inside: "obj:box" }).success).toBe(false);
  });
});

describe("placement data", () => {
  it("is plain JSON", () => {
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
  });
});
