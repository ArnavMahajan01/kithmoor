import { z } from "zod";
/** Code-owned provenance, never requested from a model. Null means no logged call (for example scripted brains). */
export const GenerationSchema = z.strictObject({
  promptVersion: z.string().min(1).max(100),
  callId: z
    .string()
    .regex(/^call:\d+$/)
    .nullable(),
});
export type Generation = z.infer<typeof GenerationSchema>;
export type Generated<T> = T & { readonly generation?: Generation | undefined };
