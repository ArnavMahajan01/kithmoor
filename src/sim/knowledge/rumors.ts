import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { nextId, type FactId, type RumorId } from "@shared/ids";
import { compareStrings } from "@shared/records";
import { ActorIdSchema, PLAYER, type ActorId } from "../actors";
import { addHeardRumor } from "../player/journal";
import { GameTimeSchema } from "../clock";
import type { WorldState } from "../world";
import { RumorCategorySchema, type RumorCategory } from "./claim-category";
import { FACT_STATEMENT_MAX_CHARS, FactIdSchema } from "./facts";

// Things said that the speaker did not hold (spec 149): hallucinated, mistaken, and unverified claims. A rumor records
// what was said, who first said it, and who has heard it. Rumors never enter the knowledge map, so they can never
// become clues; a listener who hears one learns nothing they can claim as known.

export const RumorSchema = z.strictObject({
  id: idSchema("rumor"),
  statement: z.string().trim().min(1).max(FACT_STATEMENT_MAX_CHARS),
  /** Who first said it. */
  origin: ActorIdSchema,
  /** Everyone who has heard it, sorted. Never the one saying it. */
  heardBy: z.array(ActorIdSchema),
  /** What the claim that started it was. */
  category: RumorCategorySchema,
  /** The fact it was about, when it named one (a hallucinated or mistaken claim); null when it matched none. */
  factId: FactIdSchema.nullable(),
  /** When it was first said. */
  time: GameTimeSchema,
});

export type Rumor = z.infer<typeof RumorSchema>;

export interface RumorInput {
  readonly speaker: ActorId;
  readonly statement: string;
  readonly factId: FactId | null;
  readonly category: RumorCategory;
  readonly listeners: readonly ActorId[];
}

/** Statements that differ only in case, spacing, or end punctuation are the same rumor. O(length). */
export function normalizeStatement(statement: string): string {
  return statement
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\s.!?]+$/, "")
    .trim();
}

/** The existing rumor this claim repeats: the same fact, or for a claim with no fact the same statement. O(R). */
function findRumor(world: Pick<WorldState, "rumors">, input: RumorInput): number {
  if (input.factId !== null)
    return world.rumors.findIndex((rumor) => rumor.factId === input.factId);
  const key = normalizeStatement(input.statement);
  return world.rumors.findIndex(
    (rumor) => rumor.factId === null && normalizeStatement(rumor.statement) === key,
  );
}

/**
 * Starts a rumor, or extends the one this claim repeats by adding its listeners to `heardBy`. The speaker is never
 * added. Returns the new world and the rumor's id (`rumor:N` from the counters for a new one).
 * Time O(R * S + H log H) for R rumors of statement length S and H people who heard it.
 */
export function spreadRumor(
  world: WorldState,
  input: RumorInput,
): { world: WorldState; rumorId: RumorId } {
  const listeners = input.listeners.filter((id) => id !== input.speaker);
  const index = findRumor(world, input);
  const existing = world.rumors[index];
  if (existing) {
    const heardBy = [...new Set([...existing.heardBy, ...listeners])].sort(compareStrings);
    const rumors = world.rumors.slice();
    rumors[index] = { ...existing, heardBy };
    return {
      world: journalIfHeard({ ...world, rumors }, existing.id, input),
      rumorId: existing.id,
    };
  }
  const { id, counters } = nextId("rumor", world.counters);
  const rumor: Rumor = {
    id,
    statement: input.statement.trim().slice(0, FACT_STATEMENT_MAX_CHARS).trim(),
    origin: input.speaker,
    heardBy: [...new Set(listeners)].sort(compareStrings),
    category: input.category,
    factId: input.factId,
    time: world.time,
  };
  return {
    world: journalIfHeard({ ...world, rumors: [...world.rumors, rumor], counters }, id, input),
    rumorId: id,
  };
}

/** If the player heard it, it goes into their journal (spec 171). */
function journalIfHeard(world: WorldState, rumorId: RumorId, input: RumorInput): WorldState {
  return input.listeners.includes(PLAYER) && input.speaker !== PLAYER
    ? addHeardRumor(world, rumorId, input.speaker)
    : world;
}
