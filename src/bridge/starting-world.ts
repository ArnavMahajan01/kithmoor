import { ALL_LOCATION_EDGES, ALL_LOCATIONS } from "@content/locations";
import type { CastSelection } from "@shared/cast-selection";
import { FULL_CAST_RELATIONSHIPS } from "@content/relationships";
import { MYSTERIES, FULL_MYSTERIES } from "@content/mysteries";
import { STARTER_NPCS, ALL_NPCS } from "@content/npcs";
import { ALL_OBJECTS, ALL_PLACEMENTS } from "@content/objects";
import { ALL_USE_RULES } from "@content/use-rules";
import { applyMysterySeed } from "@sim/mystery/apply";
import { createWorld, type WorldState } from "@sim/world";

// The world a game starts from (spec 200): the starter village made from content, with a mystery applied. The worker
// is the first runtime code to put content and the sim together; the tools share `createStarterWorld` from here.

/** The phase 0 village as a fresh world. Time O(size of the content). */
export function createStarterWorld(seed: number): WorldState {
  return createGameWorld(seed, "starter");
}

/** Fresh content selected for a game or harness run. */
export function createGameWorld(seed: number, selection: CastSelection = "full"): WorldState {
  return createWorld({
    seed,
    locations: ALL_LOCATIONS,
    edges: ALL_LOCATION_EDGES,
    objects: ALL_OBJECTS,
    placements: ALL_PLACEMENTS,
    npcs:
      selection === "starter"
        ? STARTER_NPCS
        : ALL_NPCS.map((profile) => ({
            ...profile,
            relationships: { ...profile.relationships, ...FULL_CAST_RELATIONSHIPS[profile.id] },
          })),
    useRules: ALL_USE_RULES,
  });
}

/** The starter village with the mystery `mystery` (an id from `MYSTERIES`) applied, or none. Throws on an unknown id. */
export function startingWorld(
  seed: number,
  mystery: string | null,
  selection: CastSelection = "full",
): WorldState {
  const world = createGameWorld(seed, selection);
  if (mystery === null) return world;
  const seedData = (selection === "starter" ? MYSTERIES : FULL_MYSTERIES)[mystery];
  if (!seedData) throw new Error(`Unknown mystery "${mystery}"`);
  return applyMysterySeed(world, seedData);
}

/** Profiles for a restored world, including preserved starter saves. */
export function profilesForWorld(world: WorldState) {
  return ALL_NPCS.filter((profile) => world.npcs[profile.id] !== undefined);
}
