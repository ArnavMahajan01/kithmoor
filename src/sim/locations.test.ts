import { describe, expect, expectTypeOf, it } from "vitest";
import { locationId, type LocationId } from "@shared/ids";
import {
  buildLocationGraph,
  LocationEdgeSchema,
  LocationIdSchema,
  LocationSchema,
  type Location,
  type LocationEdge,
} from "./locations";

const square = {
  id: "loc:square",
  name: "Village Square",
  description: "The cobbled heart of the village, where the notice board stands.",
  tags: ["outdoors", "public"],
  indoors: false,
};

describe("LocationSchema", () => {
  it("accepts a valid location", () => {
    const result = LocationSchema.safeParse(square);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(square);
  });

  it("rejects an id without the loc: prefix", () => {
    expect(LocationSchema.safeParse({ ...square, id: "square" }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...square, id: "obj:square" }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...square, id: "loc:Square" }).success).toBe(false);
  });

  it("rejects missing, blank, or wrongly typed fields", () => {
    expect(LocationSchema.safeParse({ ...square, description: undefined }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...square, name: "  " }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...square, tags: [""] }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...square, indoors: "no" }).success).toBe(false);
  });

  it("rejects unknown keys so content typos are caught", () => {
    expect(LocationSchema.safeParse({ ...square, x: 10 }).success).toBe(false);
  });

  it("types the id as a LocationId", () => {
    expectTypeOf<Location["id"]>().toEqualTypeOf<LocationId>();
    expect(LocationIdSchema.safeParse("loc:well").success).toBe(true);
  });
});

describe("buildLocationGraph", () => {
  const place = (id: string): Location => ({
    id: locationId(id),
    name: id,
    description: `The ${id}.`,
    tags: [],
    indoors: false,
  });
  const edge = (from: string, to: string, minutes: number): LocationEdge => ({
    from: locationId(from),
    to: locationId(to),
    minutes,
  });
  const places = [place("loc:square"), place("loc:well"), place("loc:tavern")];

  it("builds a two-way adjacency list sorted by id", () => {
    const result = buildLocationGraph(places, [
      edge("loc:square", "loc:well", 5),
      edge("loc:tavern", "loc:square", 10),
    ]);
    if (!result.ok) throw new Error(result.error.join("\n"));
    const { neighbors, locations } = result.value;
    expect(Object.keys(locations)).toHaveLength(3);
    expect(neighbors[locationId("loc:square")]).toEqual([
      { to: "loc:tavern", minutes: 10 },
      { to: "loc:well", minutes: 5 },
    ]);
    expect(neighbors[locationId("loc:well")]).toEqual([{ to: "loc:square", minutes: 5 }]);
    expect(neighbors[locationId("loc:tavern")]).toEqual([{ to: "loc:square", minutes: 10 }]);
  });

  it("gives an unconnected location an empty neighbor list", () => {
    const result = buildLocationGraph(places, []);
    expect(result.ok && result.value.neighbors[locationId("loc:well")]).toEqual([]);
  });

  it("returns an error result for a dangling edge", () => {
    const result = buildLocationGraph(places, [edge("loc:square", "loc:chapel", 5)]);
    expect(result).toEqual({
      ok: false,
      error: ["edge loc:square <-> loc:chapel: unknown location loc:chapel"],
    });
  });

  it("rejects negative or fractional minutes", () => {
    const result = buildLocationGraph(places, [
      edge("loc:square", "loc:well", -5),
      edge("loc:square", "loc:tavern", 2.5),
    ]);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toHaveLength(2);
  });

  it("rejects duplicate locations and duplicate edges", () => {
    const result = buildLocationGraph(
      [...places, place("loc:well")],
      [edge("loc:square", "loc:well", 5), edge("loc:well", "loc:square", 7)],
    );
    expect(!result.ok && result.error).toEqual([
      "duplicate location loc:well",
      "edge loc:well <-> loc:square: duplicate edge",
    ]);
  });

  it("rejects an edge from a location to itself", () => {
    const result = buildLocationGraph(places, [edge("loc:well", "loc:well", 0)]);
    expect(!result.ok && result.error).toEqual([
      "edge loc:well <-> loc:well: an edge must join two different locations",
    ]);
  });

  it("is plain JSON data", () => {
    const result = buildLocationGraph(places, [edge("loc:square", "loc:well", 5)]);
    if (!result.ok) throw new Error(result.error.join("\n"));
    expect(JSON.parse(JSON.stringify(result.value))).toEqual(result.value);
  });

  it("does not mutate its inputs", () => {
    const edges = [edge("loc:square", "loc:well", 5)];
    const before = structuredClone(edges);
    buildLocationGraph(places, edges);
    expect(edges).toEqual(before);
  });
});

describe("LocationEdgeSchema", () => {
  it("validates edge data from content", () => {
    expect(LocationEdgeSchema.safeParse({ from: "loc:a", to: "loc:b", minutes: 5 }).success).toBe(
      true,
    );
    expect(LocationEdgeSchema.safeParse({ from: "a", to: "loc:b", minutes: 5 }).success).toBe(
      false,
    );
    expect(LocationEdgeSchema.safeParse({ from: "loc:a", to: "loc:b", minutes: -1 }).success).toBe(
      false,
    );
  });
});

describe("location aliases", () => {
  it("are optional other names for the place", () => {
    expect(LocationSchema.safeParse(square).success).toBe(true);
    expect(LocationSchema.safeParse({ ...square, aliases: ["the green"] }).data).toMatchObject({
      aliases: ["the green"],
    });
    expect(LocationSchema.safeParse({ ...square, aliases: [] }).success).toBe(true);
  });

  it("must be non-blank text", () => {
    expect(LocationSchema.safeParse({ ...square, aliases: [""] }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...square, aliases: [5] }).success).toBe(false);
  });
});
