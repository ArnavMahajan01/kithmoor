import { z } from "zod";
export const PerformancePresetSchema = z.enum(["low", "medium", "high"]);
export type PerformancePreset = z.infer<typeof PerformancePresetSchema>;
export const PerformanceProfileSchema = z.strictObject({
  memories: z.number().int().min(1).max(16),
  thinkGapMinutes: z.number().min(1).max(120),
  conversationTurns: z.number().int().min(2).max(20),
  quickReplies: z.boolean(),
});
export type PerformanceProfile = z.infer<typeof PerformanceProfileSchema>;
export const PERFORMANCE_PROFILES: Readonly<Record<PerformancePreset, PerformanceProfile>> = {
  low: { memories: 4, thinkGapMinutes: 60, conversationTurns: 4, quickReplies: false },
  medium: { memories: 8, thinkGapMinutes: 30, conversationTurns: 8, quickReplies: true },
  high: { memories: 12, thinkGapMinutes: 15, conversationTurns: 12, quickReplies: true },
};
