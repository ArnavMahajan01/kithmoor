import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { ActorIdSchema } from "../actors";
import { EVENT_TYPES, type WorldEvent } from "../events";
import { LocationIdSchema } from "../locations";
import { ImportanceSchema } from "../memory/types";
import { ObjectIdSchema } from "../objects";

// A fact is a statement about the world that the game itself knows to be true or false. Facts are the ground truth
// that what villagers say is checked against (claims.ts): a villager may only assert what they hold. The mystery seed
// defines them; nothing a model writes ever becomes one.

export const FactIdSchema = idSchema("fact");

export const FACT_STATEMENT_MAX_CHARS = 200;

/** The most cue words one fact may list. */
export const FACT_CUES_MAX = 20;

/** Who or what a fact is about: a villager, the player, an object, or a place. */
export const FactSubjectSchema = z.union([ActorIdSchema, ObjectIdSchema, LocationIdSchema]);
export type FactSubject = z.infer<typeof FactSubjectSchema>;

/**
 * An event that shows a fact to whoever sees it happen (spec 144): an event of `type`, and every other field given
 * must equal the event's own (`{ type: "picked_up", actorId: "npc:mara", objectId: "obj:relic" }`). Fields left out
 * match anything.
 */
export const WitnessPatternSchema = z.strictObject({
  type: z.enum(EVENT_TYPES),
  actorId: ActorIdSchema.optional(),
  locationId: LocationIdSchema.optional(),
  objectId: ObjectIdSchema.optional(),
  recipientId: ActorIdSchema.optional(),
  targetId: z.union([ObjectIdSchema, ActorIdSchema]).optional(),
});

export type WitnessPattern = z.infer<typeof WitnessPatternSchema>;

/** The event fields a pattern may name besides `type`. */
export const WITNESS_PATTERN_FIELDS = [
  "actorId",
  "locationId",
  "objectId",
  "recipientId",
  "targetId",
] as const satisfies readonly (keyof WitnessPattern)[];

export const FactSchema = z.strictObject({
  id: FactIdSchema,
  /** The fact in one plain sentence, such as "Mara took the relic from the chapel." */
  statement: z.string().trim().min(1).max(FACT_STATEMENT_MAX_CHARS),
  /** Who and what it is about. Used to find facts that matter to a moment, never shown as ids. */
  subjects: z.array(FactSubjectSchema).min(1),
  /** Whether it is true. A false fact is a statement someone might make that the world says is wrong. */
  truth: z.boolean(),
  /** How much it matters, 1 (trivia) to 10 (the heart of the mystery). Orders the known-facts block. */
  importance: ImportanceSchema,
  /** True for a fact that helps solve the mystery (the journal keeps these as clues). */
  clue: z.boolean(),
  /**
   * The true facts a false fact denies ("Mara never touched the relic" contradicts "Mara took the relic"). A speaker
   * who asserts it while believing one of these is lying (spec 148). Absent for a true fact.
   */
  contradicts: z.array(FactIdSchema).optional(),
  /** Events that show this fact to everyone who sees them (spec 144). */
  witnessedBy: z.array(WitnessPatternSchema).optional(),
  /**
   * Words that say what the fact says ("took", "stole", "stolen"), lowercase. A line of speech only asserts the fact
   * if it uses one of them (minds/claims/support.ts). Absent: the statement's own words, without names and small words.
   */
  cues: z
    .array(z.string().regex(/^[a-z][a-z']*$/, "one lowercase word"))
    .min(1)
    .max(FACT_CUES_MAX)
    .optional(),
});

export type Fact = z.infer<typeof FactSchema>;

/** True if `event` is what `pattern` describes. O(1). */
export function matchesPattern(pattern: WitnessPattern, event: WorldEvent): boolean {
  if (pattern.type !== event.type) return false;
  const fields = event as Readonly<Record<string, unknown>>;
  return WITNESS_PATTERN_FIELDS.every(
    (field) => pattern[field] === undefined || pattern[field] === fields[field],
  );
}
