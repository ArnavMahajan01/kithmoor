# Locations and Pathfinding

Covers: specs 028, 029, 030, 031. Files: [locations.ts](../../../src/sim/locations.ts), [pathing.ts](../../../src/sim/pathing.ts); data in [src/content/locations.ts](../../../src/content/locations.ts). Tests: [locations.test.ts](../../../src/sim/locations.test.ts), [pathing.test.ts](../../../src/sim/pathing.test.ts), [starter-locations.test.ts](../../../src/sim/starter-locations.test.ts). Last updated: 2026-10-10.

## What it is for

The village is a set of **places** joined by **paths** that take some number of minutes to walk. The world needs to know which places exist, which are directly connected, and how long it takes to get from any place to any other.

There are **no coordinates** here. The sim only knows "the well is 5 minutes from the square". Where things are *drawn* on a screen is the screen's business (the viewer has its own table, see [viewer.md](../dev-tools/viewer.md)).

## The data

### A place: `Location`

`LocationSchema` (in `locations.ts`) describes a place:

| Field | Meaning | Rule |
|---|---|---|
| `id` | e.g. `loc:square` | must start with `loc:` and use lowercase letters, digits, `_`, `-` |
| `name` | e.g. "Village Square" | not blank |
| `description` | one sentence | not blank |
| `tags` | e.g. `["public", "outdoors"]` | list of non-blank text |
| `indoors` | true/false | |

Unknown fields are rejected (`strictObject`). The `Location` type is **made from** the schema.

### A path: `LocationEdge`

```ts
{ from: "loc:square", to: "loc:well", minutes: 5 }
```

Paths work **both ways**: you write each one once. `minutes` must be a whole number, zero or more (`LocationEdgeSchema`).

## Building the graph: `buildLocationGraph(locations, edges)`

**Input:** the list of places and the list of paths. **Output:** a `Result` that is either the graph or a list of every problem found.

```ts
interface LocationGraph {
  locations: Record<LocationId, Location>;      // each place by id
  neighbors: Record<LocationId, Neighbor[]>;    // for each place: who is next door, and how far
}
// Neighbor = { to: LocationId, minutes: number }
```

For the start of the village, `neighbors["loc:square"]` is:

```
[ { to: "loc:chapel", minutes: 8 }, { to: "loc:farm", minutes: 15 },
  { to: "loc:tavern", minutes: 5 }, { to: "loc:well", minutes: 5 } ]
```

How it works, step by step:

1. **Index the places.** Put each one in `locations` and give it an empty neighbour list. A duplicate id is a problem.
2. **Go through the paths.** For each: check both ends exist, the two ends differ, the minutes are valid, and the same pair hasn't appeared already (in either direction). If the path is fine, add it to **both** ends' lists, because roads go both ways.
3. **If any problem was found,** return all of them (`{ ok: false, error: [...] }`). Otherwise **sort each neighbour list by id** and return the graph.

Why it works this way:

- **Neighbour list per place** (an "adjacency list") is the standard compact way to store a graph; asking "who is next to the square?" is instant.
- **Sorted by id** so that when pathfinding meets a tie, it always breaks it the same way (determinism).
- **Plain objects, not `Map`s**, so the graph can live inside the plain-JSON `WorldState`.
- **Collects every problem** so you fix all of them in one go.

Cost: time O(L + E log E), space O(L + E) for L places and E paths (the `log E` is the sorting).

## Finding a route: `findRoute(graph, from, to)`

Returns `{ ok: true, value: { steps, minutes } }` (`steps` includes both ends) or `{ ok: false, error }` for an unknown place or no route.

**The method is Dijkstra's algorithm.** In everyday words: keep a to-do list of places to visit, always taking the one that is **closest to the start so far**. Each time you reach a place, see whether going through it gives any neighbour a shorter trip than you knew, and if so remember the new shorter trip and which place you came from. The first time you take your destination off the list, you have the shortest route; follow the "came from" notes backwards to read it off.

The "to-do list that always hands over the closest one" is a **binary min-heap** (a priority queue), written by hand at the bottom of `pathing.ts` (`push`, `popMin`). It orders by minutes, then by id (the tie-break).

### Worked example: river → chapel

| Step | Take off the list | Distance so far | What it adds |
|---|---|---|---|
| 1 | river | 0 | well 10, Tom's cottage 5, forest edge 12 |
| 2 | Tom's cottage | 5 | well via cottage would be 13, worse than 10, ignored |
| 3 | well | 10 | square 15 |
| 4 | forest edge | 12 | farm 22 |
| 5 | square | 15 | chapel 23, tavern 20, farm via square would be 30, worse than 22, ignored |
| 6 | tavern | 20 | Elda's cottage 25 |
| 7 | farm | 22 | nothing better |
| 8 | **chapel** | **23** | destination reached |

Reading the "came from" notes backwards: chapel ← square ← well ← river. Result: **river → well → square → chapel, 23 minutes**. (The route through the forest edge and farm would take 45.) This exact route is one of the tests.

Cost: time O((L + E) log E), space O(L + E).

### How it was tested

[pathing.test.ts](../../../src/sim/pathing.test.ts) checks the hand-computed 23-minute route, and also compares `findRoute` against a completely different method (Floyd–Warshall, which computes every pair at once) for **every pair of the 10 places**. Two different algorithms agreeing is much stronger evidence than one.

## The starter village

See [10-starter-content.md](10-starter-content.md) for the actual 10 places and 11 paths and a map.
