import type { LocationId, NpcId } from "@shared/ids";

// Villagers at the same place don't stand inside each other (spec 243). The villagers at a location (or walking to
// it) take its anchors in villager id order: the first id gets anchor 1, the next anchor 2, and so on. The same
// villagers at a place always get the same anchors, whatever order they arrived in. More villagers than anchors wrap
// round (the village has at least 4 anchors per outdoor place and 2 per indoor one, and 3 villagers).

export interface Occupant {
  readonly id: NpcId;
  /** Where they are, or where they are walking to. */
  readonly location: LocationId;
}

/**
 * Each villager's anchor, as an index into their location's anchors (0 = anchor 1). A location with no anchors gives
 * index 0. Time O(N log N) for N villagers (the sort), space O(N).
 */
export function assignAnchors(
  occupants: Iterable<Occupant>,
  anchorCount: (location: LocationId) => number,
): Map<NpcId, number> {
  const sorted = [...occupants].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const taken = new Map<LocationId, number>();
  const assigned = new Map<NpcId, number>();
  for (const { id, location } of sorted) {
    const order = taken.get(location) ?? 0;
    taken.set(location, order + 1);
    assigned.set(id, order % Math.max(1, anchorCount(location)));
  }
  return assigned;
}
