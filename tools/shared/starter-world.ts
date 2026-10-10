import { starterLocationEdges, starterLocations } from "@content/locations";
import { STARTER_NPCS } from "@content/npcs";
import { starterObjects, starterPlacements } from "@content/objects";
import { starterUseRules } from "@content/use-rules";
import { createWorld, type WorldState } from "@sim/world";

/** The phase 0 village as a fresh world. Shared by the demo and, later, the sim harness. */
export function createStarterWorld(seed: number): WorldState {
  return createWorld({
    seed,
    locations: starterLocations,
    edges: starterLocationEdges,
    objects: starterObjects,
    placements: starterPlacements,
    npcs: STARTER_NPCS,
    useRules: starterUseRules,
  });
}
