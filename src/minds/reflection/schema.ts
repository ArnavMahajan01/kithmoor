import { z } from "zod";
import { GOAL_MAX_CHARS, OPINION_MAX_CHARS } from "@sim/goals";
import { GOALS_MAX } from "@sim/npc-profile";
import { RELATIONSHIP_NOTE_MAX_CHARS } from "@sim/relationships";

// The exact JSON each step of a nightly reflection returns. Like every model answer, these are proposals: code decides
// what is stored, resolves names to ids, and keeps relationship changes small.

export const MAX_QUESTIONS = 3;
export const QUESTION_MAX_CHARS = 160;
export const MAX_INSIGHTS = 3;
export const INSIGHT_MAX_CHARS = 200;
export const MAX_RELATIONSHIP_CHANGES = 3;
const NAME_MAX_CHARS = 60;

/** Step 1: what is worth thinking about. */
export const ReflectionQuestionsSchema = z.strictObject({
  questions: z
    .array(z.string().trim().min(1).max(QUESTION_MAX_CHARS))
    .max(MAX_QUESTIONS)
    .describe("up to 3 questions about today worth thinking over"),
});

export type ReflectionQuestions = z.infer<typeof ReflectionQuestionsSchema>;

export const InsightSchema = z.strictObject({
  text: z
    .string()
    .trim()
    .min(1)
    .max(INSIGHT_MAX_CHARS)
    .describe("one belief in a sentence, in the villager's own words"),
  about: z
    .array(z.string().trim().min(1).max(NAME_MAX_CHARS))
    .max(5)
    .describe("the people or things it is about, named as written"),
});

export type Insight = z.infer<typeof InsightSchema>;

/** A nudge to how the villager feels about one person. Code keeps the total small (minds/reflection/apply.ts). */
export const RelationshipNudgeSchema = z.strictObject({
  person: z.string().trim().min(1).max(NAME_MAX_CHARS).describe("who, named as written"),
  trust: z.number().int().min(-10).max(10).optional().describe("-1, 0 or 1"),
  affection: z.number().int().min(-10).max(10).optional().describe("-1, 0 or 1"),
  note: z
    .string()
    .trim()
    .max(RELATIONSHIP_NOTE_MAX_CHARS)
    .optional()
    .describe("a short note on them in your own words"),
});

export type RelationshipNudge = z.infer<typeof RelationshipNudgeSchema>;

/** Step 2: answers become beliefs, and maybe small changes in how the villager feels about people (spec 137). */
export const ReflectionInsightsSchema = z.strictObject({
  insights: z.array(InsightSchema).max(MAX_INSIGHTS),
  relationshipChanges: z.array(RelationshipNudgeSchema).max(MAX_RELATIONSHIP_CHANGES).optional(),
});

export type ReflectionInsights = z.infer<typeof ReflectionInsightsSchema>;

/** Step 3: tomorrow's goals, and a line on the newcomer (spec 139). */
export const DayPlanSchema = z.strictObject({
  goals: z
    .array(z.string().trim().min(1).max(GOAL_MAX_CHARS))
    .max(GOALS_MAX)
    .describe("up to 5 short goals for tomorrow"),
  opinionOfPlayer: z
    .string()
    .trim()
    .min(1)
    .max(OPINION_MAX_CHARS)
    .describe("one line on what you make of the newcomer"),
});

export type DayPlan = z.infer<typeof DayPlanSchema>;
