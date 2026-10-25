import { expect, it } from "vitest";
import { buildLocationGraph, LocationSchema, LocationEdgeSchema } from "@sim/locations";
import {
  ALL_LOCATIONS,
  ALL_LOCATION_EDGES,
  SQUARE,
  starterLocations,
  starterLocationEdges,
} from "@content/locations";
it("validates16 connected places with bidirectional paths, unique names and the preserved starter graph", () => {
  expect(ALL_LOCATIONS).toHaveLength(16);
  expect(ALL_LOCATIONS.slice(0, 10)).toEqual(starterLocations);
  expect(ALL_LOCATION_EDGES.slice(0, starterLocationEdges.length)).toEqual(starterLocationEdges);
  const names = new Map<string, string>();
  for (const location of ALL_LOCATIONS) {
    expect(LocationSchema.safeParse(location).success).toBe(true);
    for (const name of [location.name, ...(location.aliases ?? [])]) {
      const key = name.toLowerCase().replace(/^the /, "");
      expect(names.get(key) ?? location.id).toBe(location.id);
      names.set(key, location.id);
    }
  }
  for (const edge of ALL_LOCATION_EDGES)
    expect(LocationEdgeSchema.safeParse(edge).success).toBe(true);
  const result = buildLocationGraph(ALL_LOCATIONS, ALL_LOCATION_EDGES);
  if (!result.ok) throw Error(result.error.join("\n"));
  const seen = new Set([SQUARE]),
    queue = [SQUARE];
  for (let i = 0; i < queue.length; i++)
    for (const edge of result.value.neighbors[queue[i]!] ?? []) {
      expect(result.value.neighbors[edge.to]).toContainEqual({
        to: queue[i],
        minutes: edge.minutes,
      });
      if (!seen.has(edge.to)) {
        seen.add(edge.to);
        queue.push(edge.to);
      }
    }
  expect(seen.size).toBe(ALL_LOCATIONS.length);
});
