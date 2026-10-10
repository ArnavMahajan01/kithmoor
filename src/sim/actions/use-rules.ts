import { z } from "zod";
import { PropertyNameSchema, propertyValueFits } from "../properties";

// Data-driven outcomes for `use`. A rule says: when an object (and maybe a target) looks like this, using it does
// that. Rules are content, not code: a new outcome is a new entry in src/content/use-rules.ts. Matching is in
// use-match.ts and applying a rule is in use.ts.

const PropertyValueSchema = z.union([z.boolean(), z.number()]);
const PropertiesSchema = z.partialRecord(PropertyNameSchema, PropertyValueSchema);
const TagsSchema = z.array(z.string().trim().min(1));

/** Where an effect lands. `here` means every object lying at the user's place that has the property set. */
export const EFFECT_TARGETS = ["object", "target", "here"] as const;

/** Set one property from the closed vocabulary to a value. */
export const PropertyEffectSchema = z.strictObject({
  on: z.enum(EFFECT_TARGETS),
  set: PropertyNameSchema,
  value: PropertyValueSchema,
});

/** What the object and the target must be like. Every listed tag must be present and every listed value equal. */
export const UseConditionSchema = z.strictObject({
  objectTags: TagsSchema.optional(),
  objectProps: PropertiesSchema.optional(),
  targetTags: TagsSchema.optional(),
  targetProps: PropertiesSchema.optional(),
});

/** Changes to the user's own needs, in points (negative lowers). Only villagers have needs. */
export const NeedsEffectSchema = z
  .strictObject({
    hunger: z.number().int().min(-100).max(100).optional(),
    energy: z.number().int().min(-100).max(100).optional(),
  })
  .refine((needs) => needs.hunger !== undefined || needs.energy !== undefined, {
    message: "needs must change hunger or energy",
  });

const PLACEHOLDER = /\{([^{}]*)\}/g;
const KNOWN_PLACEHOLDERS = new Set(["object", "target"]);

export const UseRuleSchema = z
  .strictObject({
    /** A short name, e.g. `light-source-on`. Unique among rules. */
    id: z.string().regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, "use lowercase words joined by dashes"),
    when: UseConditionSchema,
    effects: z.array(PropertyEffectSchema),
    /** Changes to the user's hunger and energy. */
    needs: NeedsEffectSchema.optional(),
    /** The used object is used up and leaves the world. */
    consumes: z.boolean().optional(),
    /** How long the user is busy afterwards. */
    minutes: z.number().int().nonnegative(),
    /** What happened, in the user's words. `{object}` and `{target}` become the names involved. */
    message: z.string().trim().min(1),
  })
  .superRefine((rule, ctx) => {
    rule.effects.forEach((effect, index) => {
      if (!propertyValueFits(effect.set, effect.value)) {
        ctx.addIssue({
          code: "custom",
          path: ["effects", index, "value"],
          message: `${effect.set} needs a ${typeof effect.value === "boolean" ? "number" : "flag (true or false)"}`,
        });
      }
    });
    for (const key of ["objectProps", "targetProps"] as const) {
      for (const [name, value] of Object.entries(rule.when[key] ?? {})) {
        const parsed = PropertyNameSchema.safeParse(name);
        if (parsed.success && !propertyValueFits(parsed.data, value)) {
          ctx.addIssue({
            code: "custom",
            path: ["when", key, name],
            message: `${name} has the wrong kind of value`,
          });
        }
      }
    }
    for (const match of rule.message.matchAll(PLACEHOLDER)) {
      if (!KNOWN_PLACEHOLDERS.has(match[1] ?? "")) {
        ctx.addIssue({
          code: "custom",
          path: ["message"],
          message: `unknown placeholder {${match[1]}} (use {object} or {target})`,
        });
      }
    }
  });

export type PropertyEffect = z.infer<typeof PropertyEffectSchema>;
export type UseRule = z.infer<typeof UseRuleSchema>;
