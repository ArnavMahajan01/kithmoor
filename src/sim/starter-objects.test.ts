import { describe, expect, it } from "vitest";
import type { LocationId, NpcId, ObjectId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { starterLocationEdges, starterLocations } from "@content/locations";
import { STARTER_NPCS } from "@content/npcs";
import {
  CHAPEL_KEY,
  RELIC,
  RELIQUARY,
  RING,
  ROPE,
  starterObjects,
  starterPlacements,
} from "@content/objects";
import { buildLocationGraph } from "./locations";
import { isClosed, ObjectSchema, type WorldObject } from "./objects";
import { missingPlacements, validatePlacements } from "./placement";

// Checks the content data in src/content/objects.ts against the sim schemas and placement rules.

const objects: Record<ObjectId, WorldObject> = {};
for (const object of starterObjects) objects[object.id] = object;

const graph = buildLocationGraph(starterLocations, starterLocationEdges);
if (!graph.ok) throw new Error(graph.error.join("\n"));
const locations: Record<LocationId, unknown> = graph.value.locations;

describe("starter objects", () => {
  it("has about 15 objects with unique ids", () => {
    expect(starterObjects).toHaveLength(15);
    expect(Object.keys(objects)).toHaveLength(starterObjects.length);
  });

  it("passes ObjectSchema", () => {
    for (const object of starterObjects) {
      expect(ObjectSchema.safeParse(object).error, object.id).toBeUndefined();
    }
  });

  it("includes every object the spec names", () => {
    for (const id of [
      "obj:relic",
      "obj:reliquary",
      "obj:fishing-rod",
      "obj:rope",
      "obj:bucket",
      "obj:lantern",
      "obj:bread",
      "obj:ale-mug",
      "obj:shovel",
      "obj:ring",
      "obj:chapel-key",
    ]) {
      expect(sortedKeys(objects)).toContain(id);
    }
  });

  it("gives the spec's properties to the objects that need them", () => {
    expect(objects[ROPE]?.properties).toMatchObject({ tieable: true, length_m: 3 });
    expect(objects[RELIQUARY]?.tags).toContain("container");
    expect(objects[RELIQUARY]?.properties.locked).toBe(true);
    expect(objects[RELIC]?.properties.value).toBeGreaterThan(0);
    expect(objects["obj:lantern" as ObjectId]?.properties.flammable).toBe(true);
    expect(objects["obj:bread" as ObjectId]?.properties.edible).toBe(true);
  });
});

describe("starter placements", () => {
  it("gives every object exactly one placement and every placement an object", () => {
    expect(missingPlacements(objects, starterPlacements)).toEqual([]);
    expect(sortedKeys(starterPlacements)).toEqual(sortedKeys(objects));
  });

  it("points every location, container, and holder at something that exists", () => {
    const npcs: Record<NpcId, unknown> = {};
    for (const npc of STARTER_NPCS) npcs[npc.id] = npc;
    expect(validatePlacements(objects, starterPlacements, { locations, npcs })).toEqual({
      ok: true,
      value: undefined,
    });
  });

  it("keeps the relic locked inside the chapel reliquary, and the key with Mara", () => {
    expect(starterPlacements[RELIC]).toEqual({ inside: RELIQUARY });
    expect(starterPlacements[RELIQUARY]).toEqual({ at: "loc:chapel" });
    expect(starterPlacements[CHAPEL_KEY]).toEqual({ heldBy: "npc:mara" });
    expect(isClosed(objects[RELIQUARY] as WorldObject)).toBe(true);
  });

  it("hides the lost ring in the river until something reveals it", () => {
    expect(starterPlacements[RING]).toEqual({ at: "loc:river" });
    expect(objects[RING]?.properties.hidden).toBe(true);
  });
});

describe("starter object aliases", () => {
  it("are valid, and no name or alias is shared by two objects (so none is ambiguous)", () => {
    const owners = new Map<string, string>();
    for (const object of starterObjects) {
      for (const text of [object.name, ...(object.aliases ?? [])]) {
        const key = text.toLowerCase().replace(/^the /, "");
        const owner = owners.get(key);
        expect(
          owner === undefined || owner === object.id,
          `${text} belongs to ${owner} and ${object.id}`,
        ).toBe(true);
        owners.set(key, object.id);
      }
    }
  });
});
