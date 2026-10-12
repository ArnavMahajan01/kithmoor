// Test helper: a starter village with Mara, Tom and Elda placed by hand, the display names, and a quick way to make a
// memory. Not used by production code.

import { STARTER_NPCS } from "@content/npcs";
import { FARM } from "@content/locations";
import { npcId, type NpcId } from "@shared/ids";
import { placeActor } from "../actions/test-support";
import type { GameTime } from "../clock";
import { buildNames, type NameLookup } from "../perception-text";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import type { NewMemory } from "./types";

export const mara = npcId("npc:mara");
export const tom = npcId("npc:tom");
export const elda = npcId("npc:elda");

/** The starter world with Mara and Tom at the farm, where the rope is. Elda stays at home. */
export function farmScene(seed = 1): WorldState {
  return placeActor(placeActor(starterWorld(seed), mara, FARM), tom, FARM);
}

export function namesOf(world: WorldState): NameLookup {
  return buildNames(world, STARTER_NPCS);
}

/** A plain observation for `npc` at `time`, with any field overridden. */
export function newMemory(
  npc: NpcId,
  time: GameTime,
  overrides: Partial<NewMemory> = {},
): NewMemory {
  return {
    npcId: npc,
    time,
    kind: "observation",
    text: "Something happened.",
    importance: 3,
    subjects: [],
    sourceEventIds: [],
    ...overrides,
  };
}
