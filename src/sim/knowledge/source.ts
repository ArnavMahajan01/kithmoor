import { z } from "zod";
import { ActorIdSchema } from "../actors";

// Where a fact was learned. Its own file so the journal and the knowledge map can both use it without importing each
// other.

/** From someone (their actor id), from the mystery seed, or by seeing it happen. */
export const KnowledgeSourceSchema = z.union([
  ActorIdSchema,
  z.literal("seed"),
  z.literal("witnessed"),
]);
export type KnowledgeSource = z.infer<typeof KnowledgeSourceSchema>;
