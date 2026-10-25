import { GenerationSchema } from "@shared/generation";
import { z } from "zod";
import { idSchema } from "@shared/id-schemas";
import { GameTimeSchema } from "@sim/clock";

export const REPORT_CATEGORIES = ["hate", "sexual", "harm", "out-of-character", "other"] as const;
export const ReportLineSchema = z.strictObject({
  generation: GenerationSchema.nullable().default(null),
  text: z.string().min(1),
  npcId: idSchema("npc"),
  eventId: idSchema("evt"),
  time: GameTimeSchema,
});
export type ReportLine = z.infer<typeof ReportLineSchema>;
export const LineReportSchema = z.strictObject({
  line: ReportLineSchema,
  category: z.enum(REPORT_CATEGORIES),
  note: z.string().trim().max(1000),
  reportedAt: z.iso.datetime(),
});
export type LineReport = z.infer<typeof LineReportSchema>;
