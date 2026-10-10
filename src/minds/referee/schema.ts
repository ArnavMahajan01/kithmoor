import { z } from "zod";
import { PropertyNameSchema, propertyValueFits } from "@sim/properties";
import { ProposedStepSchema } from "../decide/schema";

// The exact JSON the referee returns. Like a decision, a verdict is only a proposal: the code maps its steps, checks
// them against the world's rules, and applies a property change only to something the villager can reach. What the
// schema does is keep the reply inside the world's vocabulary, so a property that does not exist cannot even be named.

export const REASON_MAX_CHARS = 160;
export const NARRATION_MAX_CHARS = 160;
/** The most steps a verdict can add to a plan. */
export const MAX_VERDICT_STEPS = 3;
/** The most property changes a verdict can make. */
export const MAX_PROPERTY_CHANGES = 3;
const NAME_MAX_CHARS = 60;

/** One change to a thing: which thing (by name), which property from the closed vocabulary, and its new value. */
export const PropertyChangeSchema = z
  .strictObject({
    object: z
      .string()
      .min(1)
      .max(NAME_MAX_CHARS)
      .describe("the thing that changes, named as written in the prompt"),
    property: PropertyNameSchema.describe("which property changes"),
    value: z
      .union([z.boolean(), z.number()])
      .describe("true or false for a flag property, a number for a numeric one"),
  })
  .superRefine((change, ctx) => {
    if (!propertyValueFits(change.property, change.value)) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: `${change.property} needs ${typeof change.value === "boolean" ? "a number" : "true or false"}, got ${JSON.stringify(change.value)}`,
      });
    }
  });

export type PropertyChange = z.infer<typeof PropertyChangeSchema>;

export const RefereeVerdictSchema = z.strictObject({
  possible: z.boolean().describe("whether a person could physically do this here and now"),
  reason: z
    .string()
    .trim()
    .min(1)
    .max(REASON_MAX_CHARS)
    .describe("one short sentence saying why, as the person would be told"),
  steps: z
    .array(ProposedStepSchema)
    .max(MAX_VERDICT_STEPS)
    .describe("the ordinary steps that carry it out; empty if impossible"),
  propertyChanges: z
    .array(PropertyChangeSchema)
    .max(MAX_PROPERTY_CHANGES)
    .describe("how things are changed by it; empty if nothing changes"),
  narration: z
    .string()
    .trim()
    .max(NARRATION_MAX_CHARS)
    .describe("one sentence telling what happens, for anyone watching; empty if nothing to tell"),
});

export type RefereeVerdict = z.infer<typeof RefereeVerdictSchema>;
