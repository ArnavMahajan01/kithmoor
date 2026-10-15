// Test helper: villagers placed together, ready to talk. Not used by production code.

import { locationId, npcId } from "@shared/ids";
import { placeActor } from "../actions/test-support";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";

export const MARA = npcId("npc:mara");
export const TOM = npcId("npc:tom");
export const ELDA = npcId("npc:elda");
export const CHAPEL = locationId("loc:chapel");
export const SQUARE = locationId("loc:square");

/** The starter world with these villagers at the chapel (the others stay home). */
export function atChapel(...ids: (typeof MARA)[]): WorldState {
  return ids.reduce((world, id) => placeActor(world, id, CHAPEL), starterWorld());
}
