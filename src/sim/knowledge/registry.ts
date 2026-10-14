import type { FactId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import type { WorldState } from "../world";
import { FactSchema, type Fact } from "./facts";

// Every fact in the world, by id (`WorldState.facts`). Facts are added once and never removed or replaced: who knows
// them, who lied about them, and the mystery's solution all point at them by id.

/** All facts by id. */
export type Facts = Readonly<Partial<Record<FactId, Fact>>>;

/**
 * Returns a new world with the fact added. The fact is validated with `FactSchema`. Throws if it is invalid or its id
 * is already taken, which is a bug in the content, not something to recover from. O(F) for F facts (the record is
 * copied).
 */
export function addFact(world: WorldState, fact: Fact): WorldState {
  const parsed = FactSchema.parse(fact);
  if (world.facts[parsed.id]) throw new RangeError(`Fact ${parsed.id} already exists`);
  return { ...world, facts: { ...world.facts, [parsed.id]: parsed } };
}

/** The fact with this id, or undefined. O(1). */
export function factOf(world: Pick<WorldState, "facts">, id: FactId): Fact | undefined {
  return world.facts[id];
}

/** Every fact, in id order. Time O(F log F), space O(F). */
export function allFacts(world: Pick<WorldState, "facts">): Fact[] {
  return sortedKeys(world.facts)
    .map((id) => world.facts[id])
    .filter((fact): fact is Fact => fact !== undefined);
}
