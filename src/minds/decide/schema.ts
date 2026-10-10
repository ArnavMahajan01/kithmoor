import { z } from "zod";
import { MAX_PLAN_STEPS } from "@sim/actions/plan-state";
import { SAY_MAX_CHARS } from "@sim/actions/say";

// The exact JSON a villager's mind returns. The model only ever sees names ("the rope", "the chapel"), never ids,
// so a step names things in words; resolve-names.ts and map-plan.ts turn the words into ids afterwards. Nothing in a
// decision changes the world: it is a proposal that code checks and carries out.

export const THOUGHT_MAX_CHARS = 200;
export const INTENT_MAX_CHARS = 200;
const NAME_MAX_CHARS = 60;
const ACTIVITY_MAX_CHARS = 60;
/** The longest single wait a step can ask for, in minutes (the world's own limit is 240). */
const WAIT_MAX_MINUTES = 240;

const name = (what: string) => z.string().min(1).max(NAME_MAX_CHARS).describe(what);
const optionalName = (what: string) =>
  z.string().min(1).max(NAME_MAX_CHARS).optional().describe(what);

/**
 * One step of a plan, mirroring the seven action primitives. Optional fields are left out when not needed.
 * `use` with no `on` uses the thing on the place where the villager is.
 */
export const ProposedStepSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("move_to"), place: name("the place to walk to") }),
  z.strictObject({ type: z.literal("pick_up"), object: name("the thing to pick up") }),
  z.strictObject({
    type: z.literal("drop"),
    object: name("the thing to put down"),
    into: optionalName("a container to put it into, if not on the ground"),
  }),
  z.strictObject({
    type: z.literal("give"),
    object: name("the thing to hand over"),
    to: name("who to give it to"),
  }),
  z.strictObject({
    type: z.literal("say"),
    text: z.string().min(1).max(SAY_MAX_CHARS).describe("the words to say aloud"),
    to: optionalName("who it is for, if not everyone"),
  }),
  z.strictObject({
    type: z.literal("use"),
    object: name("the thing to use"),
    on: optionalName("what to use it on: another thing, a person, or yourself"),
  }),
  z.strictObject({
    type: z.literal("wait"),
    minutes: z.number().int().min(1).max(WAIT_MAX_MINUTES).describe("how many minutes"),
    activity: z
      .string()
      .min(1)
      .max(ACTIVITY_MAX_CHARS)
      .optional()
      .describe("what you do meanwhile"),
  }),
]);

export type ProposedStep = z.infer<typeof ProposedStepSchema>;

export const DecisionSchema = z.strictObject({
  thought: z.string().trim().min(1).max(THOUGHT_MAX_CHARS).describe("what you think, privately"),
  intent: z.string().trim().min(1).max(INTENT_MAX_CHARS).describe("what you are trying to do now"),
  say: z
    .string()
    .max(SAY_MAX_CHARS)
    .nullable()
    .describe("something to say aloud right now, or null for silence"),
  plan: z.array(ProposedStepSchema).max(MAX_PLAN_STEPS).describe("the steps, in order"),
});

export type Decision = z.infer<typeof DecisionSchema>;
