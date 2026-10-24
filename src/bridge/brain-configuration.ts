import { z } from "zod";
/** No provider secrets cross the browser/worker boundary. Cloud remains unavailable until its proxy phase. */
export const BrainConfigurationSchema = z.strictObject({
  provider: z.enum(["ollama", "cloud"]),
  ollamaUrl: z
    .url()
    .refine(
      (value) => ["http:", "https:"].includes(new URL(value).protocol),
      "Use an HTTP or HTTPS address",
    ),
  ollamaModel: z.string().trim().min(1).max(200),
});
export type BrainConfiguration = z.infer<typeof BrainConfigurationSchema>;
export const CLOUD_AVAILABLE = false;
