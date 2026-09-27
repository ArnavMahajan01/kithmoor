import { z } from "zod";
import { isId, type LocationId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";

// Places in the world, as nodes of the location graph. Content data is validated with these schemas.
// No map coordinates: the renderer maps Tiled zones onto these ids later.

export const LocationIdSchema = z.custom<LocationId>(
  (value) => typeof value === "string" && isId("loc", value),
  { message: 'Expected a location id like "loc:square"' },
);

export const LocationSchema = z.strictObject({
  id: LocationIdSchema,
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1)),
  indoors: z.boolean(),
});

export type Location = z.infer<typeof LocationSchema>;

/** A two-way connection between two locations, walkable in `minutes`. */
export const LocationEdgeSchema = z.strictObject({
  from: LocationIdSchema,
  to: LocationIdSchema,
  minutes: z.number().int().nonnegative(),
});

export type LocationEdge = z.infer<typeof LocationEdgeSchema>;

export interface Neighbor {
  readonly to: LocationId;
  readonly minutes: number;
}

export interface LocationGraph {
  readonly locations: ReadonlyMap<LocationId, Location>;
  /** Every location has an entry; neighbors are sorted by id so iteration order is stable. */
  readonly neighbors: ReadonlyMap<LocationId, readonly Neighbor[]>;
}

/**
 * Builds the adjacency structure. Returns every problem found instead of stopping at the first.
 * Time O(L + E log E), space O(L + E) for L locations and E edges. The sort keeps neighbor order stable.
 */
export function buildLocationGraph(
  locations: readonly Location[],
  edges: readonly LocationEdge[],
): Result<LocationGraph, string[]> {
  const problems: string[] = [];
  const byId = new Map<LocationId, Location>();
  const neighbors = new Map<LocationId, Neighbor[]>();

  for (const location of locations) {
    if (byId.has(location.id)) {
      problems.push(`duplicate location ${location.id}`);
      continue;
    }
    byId.set(location.id, location);
    neighbors.set(location.id, []);
  }

  const seen = new Set<string>();
  for (const { from, to, minutes } of edges) {
    const label = `edge ${from} <-> ${to}`;
    const fromList = neighbors.get(from);
    const toList = neighbors.get(to);
    if (!fromList) problems.push(`${label}: unknown location ${from}`);
    if (!toList) problems.push(`${label}: unknown location ${to}`);
    if (from === to) problems.push(`${label}: an edge must join two different locations`);
    if (!Number.isInteger(minutes) || minutes < 0) {
      problems.push(`${label}: minutes must be a whole number >= 0, got ${minutes}`);
    }
    const key = from < to ? `${from}|${to}` : `${to}|${from}`;
    if (seen.has(key)) problems.push(`${label}: duplicate edge`);
    seen.add(key);
    if (!fromList || !toList || problems.length > 0) continue;
    fromList.push({ to, minutes });
    toList.push({ to: from, minutes });
  }

  if (problems.length > 0) return err(problems);
  for (const list of neighbors.values()) {
    list.sort((a, b) => (a.to < b.to ? -1 : a.to > b.to ? 1 : 0));
  }
  return ok({ locations: byId, neighbors });
}
