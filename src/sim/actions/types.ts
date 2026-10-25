import { GenerationSchema } from "@shared/generation";
import { z } from "zod";
import { ActorIdSchema } from "../actors";
import type { WorldEvent } from "../events";
import { LocationIdSchema } from "../locations";
import { ObjectIdSchema } from "../objects";
import type { WorldState } from "../world";
import type { Result } from "@shared/result";
import type { Rejection } from "./rejection";

// The closed set of things the world can do. They are physics, not a menu: a villager can *want* anything, and
// these are the only ways the world lets it happen. The actor performing an action is not part of the action.

export const ActionSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("move_to"), to: LocationIdSchema }),
  z.strictObject({ type: z.literal("pick_up"), objectId: ObjectIdSchema }),
  z.strictObject({
    type: z.literal("drop"),
    objectId: ObjectIdSchema,
    /** A container to put it in; left out means on the ground here. */
    into: ObjectIdSchema.optional(),
  }),
  z.strictObject({ type: z.literal("give"), objectId: ObjectIdSchema, to: ActorIdSchema }),
  z.strictObject({
    type: z.literal("say"),
    generation: GenerationSchema.optional(),
    text: z.string().trim().min(1),
    to: ActorIdSchema.optional(),
  }),
  z.strictObject({
    type: z.literal("use"),
    objectId: ObjectIdSchema,
    targetId: z.union([ObjectIdSchema, ActorIdSchema]).optional(),
  }),
  z.strictObject({
    type: z.literal("wait"),
    minutes: z.number().int().positive(),
    /** What they do while waiting, e.g. "fishing". Left out means "waiting". */
    activity: z.string().trim().min(1).optional(),
  }),
]);

export type Action = z.infer<typeof ActionSchema>;
export type ActionType = Action["type"];

/** Every action type, in the order the spec lists them. */
export const ACTION_TYPES = [
  "move_to",
  "pick_up",
  "drop",
  "give",
  "say",
  "use",
  "wait",
] as const satisfies readonly ActionType[];

/** What a successful action leaves behind: the new world, and the events it emitted (already in the world's log). */
export interface ActionOutcome {
  readonly world: WorldState;
  readonly events: readonly WorldEvent[];
}

/** Either the action happened, or the world says no and why. */
export type ActionResult = Result<ActionOutcome, Rejection>;
