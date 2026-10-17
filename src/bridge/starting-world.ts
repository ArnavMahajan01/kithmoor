import { starterLocationEdges, starterLocations } from "@content/locations";
import { MYSTERIES } from "@content/mysteries";
import { STARTER_NPCS } from "@content/npcs";
import { starterObjects, starterPlacements } from "@content/objects";
import { starterUseRules } from "@content/use-rules";
import { applyMysterySeed } from "@sim/mystery/apply";
import { createWorld, type WorldState } from "@sim/world";

// The world a game starts from (spec 200): the starter village made from content, with a mystery applied. The worker
// is the first runtime code to put content and the sim together; the tools share `createStarterWorld` from here.

/** The phase 0 village as a fresh world. Time O(size of the content). */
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

/** The starter village with the mystery `mystery` (an id from `MYSTERIES`) applied, or none. Throws on an unknown id. */
export function startingWorld(seed: number, mystery: string | null): WorldState {
  const world = createStarterWorld(seed);
  if (mystery === null) return world;
  const seedData = MYSTERIES[mystery];
  if (!seedData) throw new Error(`Unknown mystery "${mystery}"`);
  return applyMysterySeed(world, seedData);
}
