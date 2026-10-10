import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { isKnownProperty, PropertyNameSchema, propertyKind } from "./properties";

// Things in the world, described by tags and properties from the closed vocabulary instead of scripted
// interactions. Where an object is lives in placements (placement.ts), not on the object.

export const ObjectIdSchema = idSchema("obj");

/** Tag that marks an object as able to hold other objects. */
export const CONTAINER_TAG = "container";

export const ObjectSchema = z
  .strictObject({
    id: ObjectIdSchema,
    name: z.string().trim().min(1),
    description: z.string().trim().min(1),
    tags: z.array(z.string().trim().min(1)),
    properties: z.partialRecord(PropertyNameSchema, z.union([z.boolean(), z.number()])),
    /** Containers only: the most objects that fit directly inside. No capacity means no limit. */
    capacity: z.number().int().positive().optional(),
    /** Other ways villagers might name this object ("key" for the Chapel Key). Used to understand a model's words. */
    aliases: z.array(z.string().trim().min(1)).optional(),
  })
  .superRefine((object, ctx) => {
    for (const [name, value] of Object.entries(object.properties)) {
      if (!isKnownProperty(name) || value === undefined) continue;
      const expected = propertyKind(name) === "flag" ? "boolean" : "number";
      if (typeof value !== expected) {
        ctx.addIssue({
          code: "custom",
          path: ["properties", name],
          message: `${name} is a ${propertyKind(name)} and needs a ${expected}, got ${JSON.stringify(value)}`,
        });
      }
    }
    if (object.capacity !== undefined && !object.tags.includes(CONTAINER_TAG)) {
      ctx.addIssue({
        code: "custom",
        path: ["capacity"],
        message: `capacity needs the "${CONTAINER_TAG}" tag`,
      });
    }
  });

export type WorldObject = z.infer<typeof ObjectSchema>;

/** O(T) for T tags. */
export function isContainer(object: WorldObject): boolean {
  return object.tags.includes(CONTAINER_TAG);
}

/**
 * A closed container hides what is inside. It is closed when `open` is false or it is `locked`; a container
 * with no `open` property (a basket, a cart) is always open.
 */
export function isClosed(object: WorldObject): boolean {
  return object.properties.open === false || object.properties.locked === true;
}
