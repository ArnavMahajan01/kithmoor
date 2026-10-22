import { z } from "zod";

const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const nodeChange = z.strictObject({
  node: z.string().min(1),
  rotation: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]).optional(),
  hidden: z.boolean().optional(),
});

/** Rendering metadata only; simulation rules never read these values. */
export const ObjectLooksSchema = z.strictObject({
  lit: z
    .strictObject({ colour, intensity: z.number().positive(), range: z.number().positive() })
    .optional(),
  wet: z.strictObject({ tint: colour, roughness: z.number().min(0).max(1) }).optional(),
  dirty: z.strictObject({ tint: colour }).optional(),
  open: nodeChange.optional(),
  broken: nodeChange.optional(),
});
export type ObjectLooks = z.infer<typeof ObjectLooksSchema>;

/** Validate rendering metadata at authoring boundaries. O(P), P is the five supported properties. */
export function parseObjectLooks(value: unknown) {
  return ObjectLooksSchema.safeParse(value);
}
