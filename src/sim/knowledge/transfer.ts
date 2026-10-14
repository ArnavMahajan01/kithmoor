import type { FactId, LocationId, NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import type { ActorId } from "../actors";
import { relationshipOf } from "../relationships";
import type { WorldState } from "../world";
import { learn } from "./knowledge";

// Facts move by speech (spec 150). When a claim checks out, everyone who heard it learns the fact from the speaker.
// Whether they believe it depends on how far they trust the speaker. Nobody can tell a lie from the truth here: lies
// are never valid claims, so they never reach this code.

/** Trust at or above this means a listener believes what they are told. */
export const BELIEF_TRUST_THRESHOLD = 0;

/**
 * Who hears speech at `locationId`: every villager there except the speaker, in id order. Whoever is there when it is
 * checked counts, as with memories (memory/observe.ts). The player joins the listeners in the player phase. O(N log N).
 */
export function listenersAt(world: WorldState, locationId: LocationId, speaker: ActorId): NpcId[] {
  return sortedKeys(world.npcs).filter(
    (id) => id !== speaker && world.npcs[id]?.location === locationId,
  );
}

/**
 * Returns a new world where each listener holds `fact`, learned from `speaker`, believed when their trust in the
 * speaker is at least `BELIEF_TRUST_THRESHOLD`. A listener who already holds it keeps what they had. O(L * cost of
 * `learn`) for L listeners.
 */
export function transferFact(
  world: WorldState,
  fact: FactId,
  speaker: ActorId,
  listeners: readonly NpcId[],
): WorldState {
  let next = world;
  for (const listener of listeners) {
    if (listener === speaker) continue;
    const believed = relationshipOf(next, listener, speaker).trust >= BELIEF_TRUST_THRESHOLD;
    next = learn(next, listener, fact, speaker, believed);
  }
  return next;
}
