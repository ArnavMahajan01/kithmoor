import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { GameTimeSchema } from "../clock";

// One thing a villager remembers. Memories are plain data in the world (`WorldState.memories`), written by code from
// events (observations, refusals) or from the villager's own reflection. Their text is what goes into a prompt, so it
// is short, readable, and never contains raw ids.

/**
 * What kind of memory it is:
 * - `observation`: something the villager saw or heard happen where they were;
 * - `conversation`: something from a conversation (the conversation phase writes these);
 * - `reflection`: a belief the villager reached by thinking over their day;
 * - `rejection`: something they tried that the world refused ("You could not pick something up: …").
 */
export const MEMORY_KINDS = ["observation", "conversation", "reflection", "rejection"] as const;
export const MemoryKindSchema = z.enum(MEMORY_KINDS);
export type MemoryKind = z.infer<typeof MemoryKindSchema>;

export const IMPORTANCE_MIN = 1;
export const IMPORTANCE_MAX = 10;

/** Memory text goes into prompts, so it is kept short. Longer text is cut when the memory is made. */
export const MEMORY_TEXT_MAX_CHARS = 300;

export const ImportanceSchema = z.number().int().min(IMPORTANCE_MIN).max(IMPORTANCE_MAX);

export const MemoryRecordSchema = z.strictObject({
  id: idSchema("mem"),
  npcId: idSchema("npc"),
  /** When it happened. For a merged run of the same observation, when it last happened. */
  time: GameTimeSchema,
  kind: MemoryKindSchema,
  text: z.string().trim().min(1).max(MEMORY_TEXT_MAX_CHARS),
  /** How much it matters to the villager, 1 (mundane) to 10 (life-changing). */
  importance: ImportanceSchema,
  /** Ids of who and what it is about (actors, objects), sorted. Used to protect and find memories, never shown. */
  subjects: z.array(z.string().min(1)),
  /** The events it came from; empty for a reflection. */
  sourceEventIds: z.array(idSchema("evt")),
  /** How many times the same observation happened in a row (spec 124). Absent means once. */
  count: z.number().int().min(2).optional(),
  /** Set once the model has scored the importance (spec 126); absent while the score is code's own. */
  scoredBy: z.literal("model").optional(),
  /**
   * The conversation it is about: a participant's memory of the whole conversation (spec 160), or an overhearer's one
   * memory of it (spec 162). Absent otherwise.
   */
  conversationId: idSchema("conv").optional(),
});

export type MemoryRecord = z.infer<typeof MemoryRecordSchema>;

/** A memory before the store gives it an id. */
export type NewMemory = Omit<MemoryRecord, "id">;
