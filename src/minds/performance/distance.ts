import type { LocationId, NpcId } from "@shared/ids";
import type { WorldState } from "@sim/world";
export type DistancePriority = "near" | "far";
/** Named place plus one graph edge, not renderer coordinates. Time/space O(player degree). Reuse once per round. */
export function nearbyLocations(
  world: Pick<WorldState, "player" | "graph">,
): ReadonlySet<LocationId> {
  return new Set([
    world.player.location,
    ...(world.graph.neighbors[world.player.location] ?? []).map((edge) => edge.to),
  ]);
}
/** O(1) with a round's precomputed nearby set; otherwise O(player degree). No world changes. */
export function npcPriority(
  world: Pick<WorldState, "player" | "graph" | "npcs">,
  id: NpcId,
  nearby = nearbyLocations(world),
): DistancePriority {
  const location = world.npcs[id]?.location;
  return location && nearby.has(location) ? "near" : "far";
}
