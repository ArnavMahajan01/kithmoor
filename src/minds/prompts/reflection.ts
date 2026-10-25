import { guardrailBlock } from "./blocks/guardrails";
import type { ChatMessage } from "@brain/types";
import type { GameTime } from "@sim/clock";
import type { MemoryRecord } from "@sim/memory/types";
import type { NpcProfile } from "@sim/npc-profile";
import { memoryLine } from "./blocks/memories";
import { personaLine, shortBackstory } from "./blocks/persona";
import { block, joinBlocks } from "./helpers";

// The three prompts of a villager's nightly reflection, after the Generative Agents paper: what is worth thinking about
// (questions), what they conclude (insights), and what they will do tomorrow (plan-day). Each has its own version; change
// the wording and bump it (the `prompt-change` skill). They are background prompts, kept short for small models.

export const REFLECT_QUESTIONS_PROMPT_VERSION = "reflect-questions@4";
/** reflect-insights@1 returned only insights (spec 134); @2 may also nudge relationships (spec 137). */
export const REFLECT_INSIGHTS_PROMPT_VERSION = "reflect-insights@5";
/** plan-day@1 returned only goals (spec 135); @2 also a line on the newcomer (spec 139). */
export const PLAN_DAY_PROMPT_VERSION = "plan-day@5";

export interface ReflectionPrompt {
  readonly system: string;
  readonly messages: readonly ChatMessage[];
}

const prompt = (
  profile: NpcProfile,
  system: string,
  user: string,
  mildLanguage = false,
): ReflectionPrompt => ({
  system: joinBlocks([guardrailBlock(mildLanguage), system, whoBlock(profile)]),
  messages: [{ role: "user", content: user }],
});

const framing = (profile: NpcProfile) =>
  `You are ${profile.name}, a villager in a small village, thinking quietly at the end of the day. Stay in character. You know only what is written below.`;

const whoBlock = (profile: NpcProfile) =>
  block("Who you are", [personaLine(profile), shortBackstory(profile.backstory)]);

type Remembered = Pick<MemoryRecord, "time" | "text" | "count">;

const memoryLines = (memories: readonly Remembered[], now: GameTime) =>
  memories.length === 0 ? ["Nothing much."] : memories.map((memory) => memoryLine(memory, now));

export interface QuestionsPromptContext {
  readonly mildLanguage?: boolean | undefined;
  readonly profile: NpcProfile;
  /** The day's memories that matter most, oldest first. */
  readonly memories: readonly MemoryRecord[];
  readonly now: GameTime;
}

/** Step 1: given today's memories, what is worth thinking about? Pure. Time O(size of the prompt). */
export function buildQuestionsPrompt(context: QuestionsPromptContext): ReflectionPrompt {
  return prompt(
    context.profile,
    joinBlocks([
      framing(context.profile),
      block("How to reply", [
        'Reply with one JSON object and nothing else: {"questions": ["<question>", ...]}',
        "Ask at most 3 short questions about today that are worth thinking over. [] if nothing is.",
      ]),
    ]),
    joinBlocks([
      block("What happened today", memoryLines(context.memories, context.now)),
      "Given only what happened today, what are the most important questions you could ask yourself?",
    ]),
    context.mildLanguage,
  );
}

export interface QuestionWithMemories {
  readonly question: string;
  /** The memories that fit the question best. */
  readonly memories: readonly MemoryRecord[];
}

export interface InsightsPromptContext {
  readonly mildLanguage?: boolean | undefined;
  readonly profile: NpcProfile;
  readonly questions: readonly QuestionWithMemories[];
  readonly now: GameTime;
}

/** Step 2: each question with the memories that fit it; what do you conclude? Pure. Time O(size of the prompt). */
export function buildInsightsPrompt(context: InsightsPromptContext): ReflectionPrompt {
  return prompt(
    context.profile,
    joinBlocks([
      framing(context.profile),
      block("How to reply", [
        "Reply with one JSON object and nothing else, with these keys:",
        '- "insights": at most 3 of {"text":"<one belief, in your own words>","about":["<person or thing>", ...]}',
        '- "relationshipChanges": optional, at most 3 of {"person":"<name>","trust":<-1, 0 or 1>,"affection":<-1, 0 or 1>,"note":"<a short note on them>"}, only if today changed how you feel',
        "Only conclude what your memories support. Name people and things as written.",
      ]),
    ]),
    joinBlocks([
      ...context.questions.map((entry, index) =>
        block(`Question ${index + 1}: ${entry.question}`, [
          "What you remember about it:",
          ...memoryLines(entry.memories, context.now),
        ]),
      ),
      "What do you conclude?",
    ]),
    context.mildLanguage,
  );
}

export interface PlanDayPromptContext {
  readonly mildLanguage?: boolean | undefined;
  readonly profile: NpcProfile;
  /** Goals they had today. */
  readonly goals: readonly string[];
  /** Goals they must keep whatever they decide. */
  readonly pinnedGoals: readonly string[];
  /** What they concluded, newest last: a few earlier reflections and tonight's insights. */
  readonly reflections: readonly Remembered[];
  /** What they made of the newcomer until now, or "" if nothing yet. */
  readonly opinionOfPlayer: string;
  readonly now: GameTime;
}

/** Step 3: from who you are and what you concluded, tomorrow's goals and a line on the newcomer. Pure. */
export function buildPlanDayPrompt(context: PlanDayPromptContext): ReflectionPrompt {
  return prompt(
    context.profile,
    joinBlocks([
      framing(context.profile),
      block("How to reply", [
        "Reply with one JSON object and nothing else, with these keys:",
        '- "goals": up to 5 short goals for tomorrow, in your own words',
        '- "opinionOfPlayer": one line on what you make of the newcomer who has come to the village',
      ]),
    ]),
    joinBlocks([
      block(
        "Your goals today",
        context.goals.length === 0
          ? ["No particular plans."]
          : context.goals.map((goal) => `- ${goal}`),
      ),
      block(
        "Goals you will keep no matter what",
        context.pinnedGoals.map((goal) => `- ${goal}`),
      ),
      block("What you have concluded", memoryLines(context.reflections, context.now)),
      block("What you made of the newcomer so far", [context.opinionOfPlayer]),
      "What will you try to do tomorrow, and what do you make of the newcomer?",
    ]),
    context.mildLanguage,
  );
}
