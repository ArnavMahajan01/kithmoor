import type { NpcId } from "@shared/ids";
import type { WorldEvent } from "../events";
import type { WorldState } from "../world";
import { matchesPattern } from "./facts";
import { learn } from "./knowledge";
import { allFacts } from "./registry";

// Seeing is knowing (spec 144). A fact may name events that show it (`witnessedBy`); when one happens, everyone who
// sees it learns the fact with source `witnessed`. No inference: only the events a fact names count.

/**
 * Returns a new world where every one of `witnesses` holds each fact that `event` shows, believed, learned now.
 * Facts are tried in id order. Time O(F * P + T) for F facts with P patterns each and T new things learned.
 */
export function learnWitnessedFacts(
  world: WorldState,
  event: WorldEvent,
  witnesses: readonly NpcId[],
): WorldState {
  if (witnesses.length === 0) return world;
  let next = world;
  for (const fact of allFacts(world)) {
    if (!fact.witnessedBy?.some((pattern) => matchesPattern(pattern, event))) continue;
    for (const witness of witnesses) next = learn(next, witness, fact.id, "witnessed");
  }
  return next;
}
