import { describe, expect, it } from "vitest";
import { locationId, type LocationId } from "@shared/ids";
import {
  CHAPEL,
  COTTAGE_ELDA,
  FOREST_EDGE,
  RIVER,
  SQUARE,
  WELL,
  starterLocationEdges,
  starterLocations,
} from "@content/locations";
import { buildLocationGraph, type Location, type LocationGraph } from "./locations";
import { findRoute } from "./pathing";

function graphOf(
  locations: readonly Location[],
  edges: Parameters<typeof buildLocationGraph>[1],
): LocationGraph {
  const result = buildLocationGraph(locations, edges);
  if (!result.ok) throw new Error(result.error.join("\n"));
  return result.value;
}

const village = graphOf(starterLocations, starterLocationEdges);

/** Independent check: Floyd–Warshall over the starter village. O(L³), fine for 10 locations. */
function allPairsMinutes(graph: LocationGraph): Map<string, number> {
  const ids = Object.keys(graph.locations) as LocationId[];
  const dist = new Map<string, number>();
  const key = (a: LocationId, b: LocationId) => `${a}|${b}`;
  for (const a of ids) {
    for (const b of ids) dist.set(key(a, b), a === b ? 0 : Infinity);
    for (const { to, minutes } of graph.neighbors[a] ?? []) dist.set(key(a, to), minutes);
  }
  for (const k of ids) {
    for (const a of ids) {
      for (const b of ids) {
        const through = (dist.get(key(a, k)) ?? Infinity) + (dist.get(key(k, b)) ?? Infinity);
        if (through < (dist.get(key(a, b)) ?? Infinity)) dist.set(key(a, b), through);
      }
    }
  }
  return dist;
}

describe("findRoute on the starter village", () => {
  it("finds the hand-computed shortest route from river to chapel", () => {
    // river -> well (10) -> square (5) -> chapel (8) = 23; via forest edge and farm it's 45.
    expect(findRoute(village, RIVER, CHAPEL)).toEqual({
      ok: true,
      value: { steps: [RIVER, WELL, SQUARE, CHAPEL], minutes: 23 },
    });
  });

  it("gives the same time in both directions", () => {
    const there = findRoute(village, FOREST_EDGE, COTTAGE_ELDA);
    const back = findRoute(village, COTTAGE_ELDA, FOREST_EDGE);
    expect(there.ok && back.ok && there.value.minutes === back.value.minutes).toBe(true);
    expect(back.ok && back.value.steps).toEqual(there.ok && [...there.value.steps].reverse());
  });

  it("matches an all-pairs shortest-path check for every pair", () => {
    const expected = allPairsMinutes(village);
    for (const a of starterLocations) {
      for (const b of starterLocations) {
        const route = findRoute(village, a.id, b.id);
        expect(route.ok && route.value.minutes, `${a.id} -> ${b.id}`).toBe(
          expected.get(`${a.id}|${b.id}`),
        );
      }
    }
  });

  it("returns routes whose steps are real edges adding up to the total", () => {
    const route = findRoute(village, COTTAGE_ELDA, FOREST_EDGE);
    if (!route.ok) throw new Error(route.error);
    let total = 0;
    const { steps } = route.value;
    for (let i = 1; i < steps.length; i++) {
      const step = steps[i];
      const edge = (village.neighbors[steps[i - 1] ?? SQUARE] ?? []).find((n) => n.to === step);
      expect(edge).toBeDefined();
      total += edge?.minutes ?? 0;
    }
    expect(total).toBe(route.value.minutes);
  });

  it("returns a zero-minute route to the same place", () => {
    expect(findRoute(village, SQUARE, SQUARE)).toEqual({
      ok: true,
      value: { steps: [SQUARE], minutes: 0 },
    });
  });
});

describe("findRoute errors and ties", () => {
  const place = (id: string): Location => ({
    id: locationId(id),
    name: id,
    description: `The ${id}.`,
    tags: [],
    indoors: false,
  });
  const a = locationId("loc:a");
  const b = locationId("loc:b");
  const c = locationId("loc:c");
  const d = locationId("loc:d");

  it("returns an error when the destination is unreachable", () => {
    const graph = graphOf([place("loc:a"), place("loc:b")], []);
    expect(findRoute(graph, a, b)).toEqual({ ok: false, error: "no route from loc:a to loc:b" });
  });

  it("returns an error for an unknown location", () => {
    const graph = graphOf([place("loc:a")], []);
    expect(findRoute(graph, a, locationId("loc:nowhere"))).toEqual({
      ok: false,
      error: "unknown location loc:nowhere",
    });
  });

  it("breaks ties between equal routes the same way regardless of edge order", () => {
    const places = [place("loc:a"), place("loc:b"), place("loc:c"), place("loc:d")];
    const edges = [
      { from: a, to: c, minutes: 5 },
      { from: c, to: d, minutes: 5 },
      { from: a, to: b, minutes: 5 },
      { from: b, to: d, minutes: 5 },
    ];
    const forward = findRoute(graphOf(places, edges), a, d);
    const reversed = findRoute(graphOf(places, [...edges].reverse()), a, d);
    expect(forward).toEqual({ ok: true, value: { steps: [a, b, d], minutes: 10 } });
    expect(reversed).toEqual(forward);
  });
});
