import { PLAYER } from "../actors";
import type { MysterySeed } from "./types";

// A static check that the clues can reach the player at all (spec 176), with no simulation: every fact the solution
// needs must start in some villager's head, or be shown by an event (its `witnessedBy` patterns), or be taught by a
// timeline event. It says nothing about whether a run will get there, only that it isn't impossible.

/**
 * Why the seed can't be solved: one line per required fact that no villager holds at the start, no event shows, and
 * no timeline event teaches. Empty when it can be. O(F + K + T) for the seed's facts, knowledge entries and timeline.
 */
export function checkSolvable(seed: MysterySeed): string[] {
  const held = new Set(
    seed.initialKnowledge.filter((entry) => entry.actor !== PLAYER).map((entry) => entry.factId),
  );
  const witnessable = new Set(
    seed.facts.filter((fact) => (fact.witnessedBy ?? []).length > 0).map((fact) => fact.id),
  );
  const taught = new Set(seed.timeline.flatMap((event) => event.teaches ?? []));
  return seed.solution.requiredFactIds
    .filter((id) => !held.has(id) && !witnessable.has(id) && !taught.has(id))
    .map(
      (id) =>
        `required fact ${id} can't reach the player: no villager holds it, no event shows it, no timeline event teaches it`,
    );
}
