import { z } from "zod";
import { PrioritySchema } from "@brain/types";

/** Development-only counters, containing no memories, prompts or secret world state. Null means no queue stats. */
export const WorkerPerformanceSchema = z.strictObject({
  queued: z.record(PrioritySchema, z.number().int().nonnegative()).nullable(),
  inFlight: z.number().int().nonnegative().nullable(),
  averageLatencyMs: z.number().nonnegative().nullable(),
  callsThisHour: z.number().int().nonnegative(),
  hourBudget: z.number().int().positive(),
  fallbacks: z.number().int().nonnegative(),
});
export type WorkerPerformance = z.infer<typeof WorkerPerformanceSchema>;
