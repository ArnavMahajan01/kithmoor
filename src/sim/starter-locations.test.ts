import { describe, expect, it } from "vitest";
import type { LocationId } from "@shared/ids";
import { SQUARE, starterLocationEdges, starterLocations } from "@content/locations";
import {
  buildLocationGraph,
  LocationEdgeSchema,
  LocationSchema,
  type LocationGraph,
} from "./locations";

// Checks the content data in src/content/locations.ts against the sim schemas and graph rules.

function buildStarterGraph(): LocationGraph {
  const result = buildLocationGraph(starterLocations, starterLocationEdges);
  if (!result.ok) throw new Error(result.error.join("\n"));
  return result.value;
}

/** Breadth-first search. Time O(L + E), space O(L). */
function reachableFrom(graph: LocationGraph, start: LocationId): Set<LocationId> {
  const seen = new Set<LocationId>([start]);
  const queue: LocationId[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    if (current === undefined) break;
    for (const { to } of graph.neighbors[current] ?? []) {
      if (!seen.has(to)) {
        seen.add(to);
        queue.push(to);
      }
    }
  }
  return seen;
}

describe("starter village locations", () => {
  it("has exactly the ten phase 0 locations", () => {
    expect(starterLocations.map((location) => location.id).sort()).toEqual(
      [
        "loc:square",
        "loc:tavern",
        "loc:river",
        "loc:well",
        "loc:chapel",
        "loc:farm",
        "loc:forest-edge",
        "loc:cottage-mara",
        "loc:cottage-tom",
        "loc:cottage-elda",
      ].sort(),
    );
  });

  it("passes the sim schemas", () => {
    for (const location of starterLocations) {
      expect(LocationSchema.safeParse(location).error).toBeUndefined();
    }
    for (const edge of starterLocationEdges) {
      expect(LocationEdgeSchema.safeParse(edge).error).toBeUndefined();
    }
  });

  it("gives each location a one-sentence description", () => {
    for (const { id, description } of starterLocations) {
      expect(description, id).toMatch(/^[^.!?]+[.!?]$/);
    }
  });

  it("keeps every path between 5 and 20 minutes", () => {
    for (const { from, to, minutes } of starterLocationEdges) {
      expect(minutes, `${from} <-> ${to}`).toBeGreaterThanOrEqual(5);
      expect(minutes, `${from} <-> ${to}`).toBeLessThanOrEqual(20);
    }
  });

  it("builds a graph without errors", () => {
    expect(buildLocationGraph(starterLocations, starterLocationEdges).ok).toBe(true);
  });

  it("reaches every location from the square", () => {
    const graph = buildStarterGraph();
    expect(reachableFrom(graph, SQUARE).size).toBe(starterLocations.length);
  });
});

describe("starter location aliases", () => {
  it("are valid, and no name or alias is shared by two places (so none is ambiguous)", () => {
    const owners = new Map<string, string>();
    for (const location of starterLocations) {
      for (const text of [location.name, ...(location.aliases ?? [])]) {
        const key = text.toLowerCase().replace(/^the /, "");
        const owner = owners.get(key);
        expect(
          owner === undefined || owner === location.id,
          `${text} belongs to ${owner} and ${location.id}`,
        ).toBe(true);
        owners.set(key, location.id);
      }
    }
  });

  it("include the pub for the tavern, as the spec describes", () => {
    expect(starterLocations.find((l) => l.name === "The Tavern")?.aliases).toContain("pub");
  });
});
