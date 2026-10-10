import { fitToBudget, type PromptBlock } from "@brain/tokens";
import type { ChatMessage } from "@brain/types";
import type { NpcProfile, RoutineEntry } from "@sim/npc-profile";
import type { NpcState } from "@sim/npc-state";
import type { Perception } from "@sim/perception";
import type { NameLookup } from "@sim/perception-text";
import { goalsBlock } from "./blocks/goals";
import { perceptionBlock } from "./blocks/perception";
import { personaBlock } from "./blocks/persona";
import { worldRulesBlock } from "./blocks/world-rules";
import { block, joinBlocks } from "./helpers";

// The prompt that asks a villager what to do next. Change the wording and you must bump PROMPT_VERSION, and compare
// harness runs on the same seed before and after (the `prompt-change` skill).

export const PROMPT_VERSION = "decision@1";

/**
 * The most tokens the whole prompt (system and user message together) may take. A 4k-window model keeps about
 * 2,000 for the reply and its own overhead. Whole blocks are dropped, lowest priority first, to fit.
 */
export const DEFAULT_PROMPT_BUDGET_TOKENS = 2000;

export interface DecisionPromptContext {
  readonly profile: NpcProfile;
  readonly state: NpcState;
  readonly perception: Perception;
  readonly names: NameLookup;
  /** Display names of every place, in a stable order. */
  readonly placeNames: readonly string[];
  /** The habit for this time of day, if the villager has one. */
  readonly habit: RoutineEntry | null;
  /** Extra one-line notices, such as the repeat warning. */
  readonly notes?: readonly string[] | undefined;
  /** What the villager remembers. Not used until the memory phase; left out when empty. */
  readonly memories?: readonly string[] | undefined;
  readonly budgetTokens?: number | undefined;
}

export interface DecisionPrompt {
  readonly system: string;
  readonly messages: readonly ChatMessage[];
  /** Estimated tokens of the prompt after fitting. */
  readonly tokens: number;
  /** Names of the blocks that had to be dropped to fit the budget, in the order they were dropped. */
  readonly dropped: readonly string[];
}

const REPLY_FORMAT = block("How to reply", [
  "Reply with one JSON object and nothing else, with these keys:",
  '- "thought": what you privately think, in a sentence or two',
  '- "intent": what you are trying to do now',
  '- "say": words you say aloud right now, or null to stay silent',
  '- "plan": up to 5 steps in order, each one of:',
  '  {"type":"move_to","place":"<place>"}',
  '  {"type":"pick_up","object":"<thing>"}',
  '  {"type":"drop","object":"<thing>","into":"<container, optional>"}',
  '  {"type":"give","object":"<thing>","to":"<person>"}',
  '  {"type":"say","text":"<words>","to":"<person, optional>"}',
  '  {"type":"use","object":"<thing>","on":"<thing or person, optional>"}',
  '  {"type":"wait","minutes":<number>,"activity":"<what you do, optional>"}',
]);

const QUESTION = "What do you do next?";

interface PartBlock extends PromptBlock {
  readonly part: "system" | "user";
}

/**
 * Builds the decision prompt. The system message sets the role-play, explains the world's rules, and says what to reply
 * with; the user message gives who the villager is, what they want, what they perceive, and asks what they do next.
 * Blocks that do not fit `budgetTokens` are dropped lowest priority first (memories first, then goals, notices, and the persona); the
 * role-play, reply format, perception, and question are never the first to go.
 *
 * Pure: the same context always gives the same prompt. Time O(size of the prompt), space the same.
 */
export function buildDecisionPrompt(context: DecisionPromptContext): DecisionPrompt {
  const { profile, state, perception, names } = context;

  const all = [
    {
      part: "system",
      name: "framing",
      priority: 100,
      text: `You are ${profile.name}, a villager in a small village. Stay in character. You know only what is written below: you cannot read anyone's mind or see other places.`,
    },
    { part: "system", name: "rules", priority: 90, text: worldRulesBlock(context.placeNames) },
    { part: "system", name: "format", priority: 100, text: REPLY_FORMAT },
    { part: "user", name: "persona", priority: 85, text: personaBlock(profile, state) },
    { part: "user", name: "goals", priority: 60, text: goalsBlock(state, context.habit) },
    {
      part: "user",
      name: "memories",
      priority: 30,
      text: block("What you remember", context.memories ?? []),
    },
    { part: "user", name: "perception", priority: 95, text: perceptionBlock(perception, names) },
    { part: "user", name: "notes", priority: 70, text: block("Notice", context.notes ?? []) },
    { part: "user", name: "question", priority: 100, text: QUESTION },
  ] satisfies PartBlock[];

  const fitted = fitToBudget(
    all.filter((entry) => entry.text !== ""),
    context.budgetTokens ?? DEFAULT_PROMPT_BUDGET_TOKENS,
  );
  const kept = fitted.kept;
  const textOf = (part: PartBlock["part"]) =>
    joinBlocks(kept.filter((entry) => entry.part === part).map((entry) => entry.text));

  return {
    system: textOf("system"),
    messages: [{ role: "user", content: textOf("user") }],
    tokens: fitted.tokens,
    dropped: fitted.dropped,
  };
}
