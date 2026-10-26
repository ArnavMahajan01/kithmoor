import { z } from "zod";
/** Selects content only; simulation rules are identical for both casts. */
export const CastSelectionSchema = z.enum(["starter", "full"]);
export type CastSelection = z.infer<typeof CastSelectionSchema>;
