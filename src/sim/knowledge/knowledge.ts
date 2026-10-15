import { z } from "zod";
import type { FactId } from "@shared/ids";
import { compareStrings, sortedKeys } from "@shared/records";
import { PLAYER, type ActorId } from "../actors";
import { GameTimeSchema } from "../clock";
import type { WorldState } from "../world";
import type { Fact } from "./facts";
import { addClue } from "../player/journal";
import { discoverLies } from "./lies";
import { KnowledgeSourceSchema, type KnowledgeSource } from "./source";

// Who knows which fact (spec 142): for each actor, the facts they hold, when they learned each, from whom, and whether
// they believe it. Only code adds to it: the mystery seed (`seed`), seeing it happen (`witnessed`, spec 144), or being
// told by someone whose claim checked out (spec 150). Rumors never enter it.

export { KnowledgeSourceSchema, type KnowledgeSource } from "./source";

export const KnownFactSchema = z.strictObject({
  learnedAt: GameTimeSchema,
  source: KnowledgeSourceSchema,
  /** False when they heard it from someone they do not trust: they hold it but do not act on it. */
  believed: z.boolean(),
});
export type KnownFact = z.infer<typeof KnownFactSchema>;

/** The facts one actor holds, by fact id. */
export type KnowledgeOf = Readonly<Partial<Record<FactId, KnownFact>>>;

/** Everyone's knowledge, by actor id (villagers and the player). */
export type Knowledge = Readonly<Partial<Record<ActorId, KnowledgeOf>>>;

/** How `actor` holds `fact`, or undefined if they do not. O(1). */
export function knownFact(
  world: Pick<WorldState, "knowledge">,
  actor: ActorId,
  fact: FactId,
): KnownFact | undefined {
  return world.knowledge[actor]?.[fact];
}

/** True if `actor` holds `fact`, believed or not. O(1). */
export function knows(world: Pick<WorldState, "knowledge">, actor: ActorId, fact: FactId): boolean {
  return knownFact(world, actor, fact) !== undefined;
}

/** True if `actor` holds `fact` and believes it. O(1). */
export function believes(
  world: Pick<WorldState, "knowledge">,
  actor: ActorId,
  fact: FactId,
): boolean {
  return knownFact(world, actor, fact)?.believed === true;
}

/**
 * Returns a new world where `actor` holds `fact`, learned now from `source`. Learning a fact twice keeps the first
 * entry (its time, source, and belief) and changes nothing. Learning something new may expose a lie they were told
 * (`discoverLies`), and a clue the player learns goes into their journal (`addClue`, spec 171). Throws if the fact does
 * not exist, which is a bug in the caller. O(A + K + X + C) for A actors with knowledge, K facts the actor holds, X lies,
 * and C clues (records are copied).
 */
export function learn(
  world: WorldState,
  actor: ActorId,
  fact: FactId,
  source: KnowledgeSource,
  believed = true,
): WorldState {
  if (!world.facts[fact]) throw new RangeError(`Unknown fact ${fact}`);
  if (knows(world, actor, fact)) return world;
  const entry: KnownFact = { learnedAt: world.time, source, believed };
  const next: WorldState = {
    ...world,
    knowledge: { ...world.knowledge, [actor]: { ...world.knowledge[actor], [fact]: entry } },
  };
  const found = discoverLies(next, actor, fact);
  return actor === PLAYER ? addClue(found, fact, source) : found;
}

/**
 * The facts `actor` believes, most important first (then by id), with how they hold each. Time O(K log K), space O(K).
 */
export function believedFacts(
  world: Pick<WorldState, "knowledge" | "facts">,
  actor: ActorId,
): { fact: Fact; known: KnownFact }[] {
  const own = world.knowledge[actor] ?? {};
  const result: { fact: Fact; known: KnownFact }[] = [];
  for (const id of sortedKeys(own)) {
    const known = own[id];
    const fact = world.facts[id];
    if (known?.believed && fact) result.push({ fact, known });
  }
  return result.sort(
    (a, b) => b.fact.importance - a.fact.importance || compareStrings(a.fact.id, b.fact.id),
  );
}
