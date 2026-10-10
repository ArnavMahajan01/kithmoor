// Test helper: the starter village as a ready-made world. Not used by production code.

import { starterLocationEdges, starterLocations } from "@content/locations";
import { STARTER_NPCS } from "@content/npcs";
import { starterObjects, starterPlacements } from "@content/objects";
import { starterUseRules } from "@content/use-rules";
import { createWorld, type CreateWorldInput, type WorldState } from "./world";

export function starterWorldInput(seed = 1): CreateWorldInput {
  return {
    seed,
    locations: starterLocations,
    edges: starterLocationEdges,
    objects: starterObjects,
    placements: starterPlacements,
    npcs: STARTER_NPCS,
    useRules: starterUseRules,
  };
}

export function starterWorld(seed = 1): WorldState {
  return createWorld(starterWorldInput(seed));
}
