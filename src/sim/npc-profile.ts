import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { LocationIdSchema } from "./locations";

// The fixed personality of a villager. It never changes during a run; what changes lives in NpcState
// (npc-state.ts). Relationships and secrets come later and are not part of the profile.

/** Profile text goes into every decision prompt, so it stays short. */
export const BACKSTORY_MAX_CHARS = 600;
export const TRAITS_MAX = 6;

export const NpcProfileSchema = z.strictObject({
  id: idSchema("npc"),
  name: z.string().trim().min(1),
  age: z.number().int().positive().max(120),
  role: z.string().trim().min(1),
  traits: z.array(z.string().trim().min(1)).max(TRAITS_MAX),
  speechStyle: z.string().trim().min(1),
  backstory: z.string().trim().min(1).max(BACKSTORY_MAX_CHARS),
  homeId: LocationIdSchema,
  startingGoals: z.array(z.string().trim().min(1)),
});

export type NpcProfile = z.infer<typeof NpcProfileSchema>;
