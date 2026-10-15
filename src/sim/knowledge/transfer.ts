import type { FactId, LocationId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { PLAYER, type ActorId } from "../actors";
import { relationshipOf } from "../relationships";
import type { WorldState } from "../world";
import { learn } from "./knowledge";

// Facts move by speech (spec 150). When a claim checks out, everyone who heard it learns the fact from the speaker.
// Whether they believe it depends on how far they trust the speaker. Nobody can tell a lie from the truth here: lies
// are never valid claims, so they never reach this code.

/** Trust at or above this means a listener believes what they are told. */
export const BELIEF_TRUST_THRESHOLD = 0;

/**
 * Who hears speech at `locationId`: every villager there except the speaker, in id order, then the player if they are
 * there and not the speaker (spec 170). Whoever is there when it is checked counts, as with memories
 * (memory/observe.ts). O(N log N).
 */
export function listenersAt(
  world: WorldState,
  locationId: LocationId,
  speaker: ActorId,
): ActorId[] {
  const listeners: ActorId[] = sortedKeys(world.npcs).filter(
    (id) => id !== speaker && world.npcs[id]?.location === locationId,
  );
  if (speaker !== PLAYER && world.player.location === locationId) listeners.push(PLAYER);
  return listeners;
}

/**
 * Returns a new world where each listener holds `fact`, learned from `speaker`. A villager believes it when their trust
 * in the speaker is at least `BELIEF_TRUST_THRESHOLD`; the player always holds it as believed (what to make of it is
 * the player's own judgement). A listener who already holds it keeps what they had. O(L * cost of `learn`) for L
 * listeners.
 */
export function transferFact(
  world: WorldState,
  fact: FactId,
  speaker: ActorId,
  listeners: readonly ActorId[],
): WorldState {
  let next = world;
  for (const listener of listeners) {
    if (listener === speaker) continue;
    const believed =
      listener === PLAYER ||
      relationshipOf(next, listener, speaker).trust >= BELIEF_TRUST_THRESHOLD;
    next = learn(next, listener, fact, speaker, believed);
  }
  return next;
}
