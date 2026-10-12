import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { TimeOfDaySchema } from "./clock";
import { LocationIdSchema } from "./locations";
import { RelationshipSchema } from "./relationships";

// The fixed personality of a villager. It never changes during a run; what changes lives in NpcState
// (npc-state.ts). `relationships` is only where they start; how they feel later lives in the world (relationships.ts).

/** Profile text goes into every decision prompt, so it stays short. */
export const BACKSTORY_MAX_CHARS = 600;
export const TRAITS_MAX = 6;

/** The most goals a villager can hold at once. */
export const GOALS_MAX = 5;

/**
 * A habit: from this part of the day on, the villager usually does this. It is shown to them as a habit, never
 * enforced. `activity` is the label used when they have to do something simple in its place ("fishing").
 */
export const RoutineEntrySchema = z.strictObject({
  from: TimeOfDaySchema,
  hint: z.string().trim().min(1),
  activity: z.string().trim().min(1).optional(),
});

export type RoutineEntry = z.infer<typeof RoutineEntrySchema>;

export const NpcProfileSchema = z.strictObject({
  id: idSchema("npc"),
  name: z.string().trim().min(1),
  age: z.number().int().positive().max(120),
  role: z.string().trim().min(1),
  traits: z.array(z.string().trim().min(1)).max(TRAITS_MAX),
  speechStyle: z.string().trim().min(1),
  backstory: z.string().trim().min(1).max(BACKSTORY_MAX_CHARS),
  homeId: LocationIdSchema,
  startingGoals: z.array(z.string().trim().min(1)).max(GOALS_MAX),
  /** Habits through the day, in any order. Optional: a villager without one has no daily routine. */
  routine: z.array(RoutineEntrySchema).optional(),
  /**
   * How they feel about others at the start, by actor id (another villager or `player`). Optional: anyone not listed
   * starts neutral, and the player starts as a stranger.
   */
  relationships: z.record(z.string(), RelationshipSchema).optional(),
});

export type NpcProfile = z.infer<typeof NpcProfileSchema>;
