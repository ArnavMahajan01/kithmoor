import type { FactId, NpcId } from "@shared/ids";
import { PLAYER } from "../actors";
import { knows } from "../knowledge/knowledge";
import type { WorldState } from "../world";
import type { AccusationResult } from "./types";

// Judging the player's accusation against the seed's solution, by code only (spec 181, invariant 6): naming the
// culprit while holding every fact the solution needs solves it; naming the culprit without them is `suspected`, which
// the village hears about but which doesn't end anything; naming anyone else is `wrong`, and ends the run.

/**
 * What accusing `npc` comes to: `solved` (the culprit, and the player holds every required fact), `suspected` (the
 * culprit, but some required fact is missing), or `wrong`. The facts the player cites are recorded on the event but
 * don't decide it: what counts is what they actually hold. Null when there is no mystery. O(R).
 */
export function judgeAccusation(world: WorldState, npc: NpcId): AccusationResult | null {
  const mystery = world.mystery;
  if (mystery === null) return null;
  if (npc !== mystery.solution.culprit) return "wrong";
  return mystery.solution.requiredFactIds.every((id) => knows(world, PLAYER, id))
    ? "solved"
    : "suspected";
}

/** The required facts the player doesn't hold yet. O(R). */
export function missingEvidence(world: WorldState): FactId[] {
  return (world.mystery?.solution.requiredFactIds ?? []).filter((id) => !knows(world, PLAYER, id));
}
