import { guardrailBlock } from "./blocks/guardrails";
import { fitToBudget, type PromptBlock } from "@brain/tokens";
import type { ChatMessage } from "@brain/types";
import type { MemoryRecord } from "@sim/memory/types";
import type { NpcProfile, RoutineEntry } from "@sim/npc-profile";
import type { NpcState } from "@sim/npc-state";
import type { Perception } from "@sim/perception";
import type { NameLookup } from "@sim/perception-text";
import type { RelationshipsOf } from "@sim/relationships";
import { goalsBlock } from "./blocks/goals";
import { GROUNDING_RULE } from "./blocks/known-facts";
import { memoryBlock } from "./blocks/memories";
import { perceptionBlock } from "./blocks/perception";
import { personaProfileBlock, personaStateBlock } from "./blocks/persona";
import { relationshipBlock } from "./blocks/relationships";
import { worldRulesBlock } from "./blocks/world-rules";
import { block, joinBlocks } from "./helpers";

// The prompt that asks a villager what to do next. Change the wording and you must bump PROMPT_VERSION, and compare
// harness runs on the same seed before and after (the `prompt-change` skill).

// decision@2 added the memories the villager recalls (spec 130); decision@3 how they feel about the people here (spec 138);
// decision@4 what they know and the grounding rule (spec 145); decision@5 that they may deny a `will_lie` secret (151);
// decision@6 the mystery's note on the villager in the persona, such as the culprit's guilt (spec 175).
export const PROMPT_VERSION = "decision@9";

/**
 * The most tokens the whole prompt (system and user message together) may take. A 4k-window model keeps about
 * 2,000 for the reply and its own overhead. Whole blocks are dropped, lowest priority first, to fit.
 */
export const DEFAULT_PROMPT_BUDGET_TOKENS = 2000;

export interface DecisionPromptContext {
  readonly mildLanguage?: boolean | undefined;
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
  /** The memories the villager brought to mind (see minds/memory/recall.ts); left out when empty. */
  readonly memories?: readonly MemoryRecord[] | undefined;
  /** How the villager feels about each person; only the people they can see are shown. */
  readonly relationships?: RelationshipsOf | undefined;
  /** The "What you know" block (`knownFactsBlock`), already written; left out when empty. */
  readonly knownFacts?: string | undefined;
  /** The running mystery's line on this villager (`personaNoteOf`, spec 175); left out when empty. */
  readonly personaNote?: string | undefined;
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
 * Blocks that do not fit `budgetTokens` are dropped lowest priority first (memories first, then feelings about the people
 * here, what they know, goals, notices, and the persona); the
 * role-play, reply format, perception, and question are never the first to go.
 *
 * Pure: the same context always gives the same prompt. Time O(size of the prompt), space the same.
 */
export function buildDecisionPrompt(context: DecisionPromptContext): DecisionPrompt {
  const { profile, state, perception, names } = context;

  const all = [
    {
      part: "system",
      name: "guardrails",
      priority: 110,
      text: guardrailBlock(context.mildLanguage),
    },
    {
      part: "system",
      name: "framing",
      priority: 100,
      text: `You are ${profile.name}, a villager in a small village. Stay in character. You know only what is written below: you cannot read anyone's mind or see other places. ${GROUNDING_RULE}`,
    },
    { part: "system", name: "rules", priority: 90, text: worldRulesBlock(context.placeNames) },
    { part: "system", name: "persona", priority: 85, text: personaProfileBlock(profile) },
    { part: "system", name: "format", priority: 100, text: REPLY_FORMAT },
    {
      part: "user",
      name: "persona state",
      priority: 85,
      text: personaStateBlock(state, context.personaNote),
    },
    { part: "user", name: "goals", priority: 60, text: goalsBlock(state, context.habit) },
    { part: "user", name: "known facts", priority: 55, text: context.knownFacts ?? "" },
    {
      part: "user",
      name: "memories",
      priority: 30,
      text: memoryBlock(context.memories ?? [], perception.time),
    },
    { part: "user", name: "perception", priority: 95, text: perceptionBlock(perception, names) },
    {
      part: "user",
      name: "relationships",
      priority: 50,
      text: relationshipBlock(
        context.relationships,
        perception.actorsHere.map(({ id }) => id),
        names,
      ),
    },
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
