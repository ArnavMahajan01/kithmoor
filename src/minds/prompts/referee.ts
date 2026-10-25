import { guardrailBlock } from "./blocks/guardrails";
import { fitToBudget, type PromptBlock } from "@brain/tokens";
import type { ChatMessage } from "@brain/types";
import type { NpcProfile } from "@sim/npc-profile";
import type { Perception } from "@sim/perception";
import { renderPerception, type NameLookup } from "@sim/perception-text";
import { PROPERTY_VOCABULARY } from "@sim/properties";
import { describeProposedStep } from "../decide/map-plan";
import type { RefereeRequest } from "../referee/request";
import { block, joinBlocks } from "./helpers";

// The prompt that asks the referee whether something a villager wants is physically possible. The referee is a judge,
// not an actor: it sees the same surroundings the villager does, plus the one thing rules could not settle. Change the
// wording and you must bump REFEREE_PROMPT_VERSION (the `prompt-change` skill).

export const REFEREE_PROMPT_VERSION = "referee@4";

/** The most tokens the whole prompt may take. Smaller than a decision's: there is much less to say. */
export const REFEREE_PROMPT_BUDGET_TOKENS = 1500;

export interface RefereePromptContext {
  readonly mildLanguage?: boolean | undefined;
  readonly profile: NpcProfile;
  readonly perception: Perception;
  readonly names: NameLookup;
  /** Display name of the place the villager is at. */
  readonly placeName: string;
  readonly request: RefereeRequest;
  readonly budgetTokens?: number | undefined;
}

export interface RefereePrompt {
  readonly system: string;
  readonly messages: readonly ChatMessage[];
  readonly tokens: number;
  readonly dropped: readonly string[];
}

/** The closed list of properties, one per line, so the referee cannot name anything else. O(vocabulary). */
export function vocabularyLines(): string[] {
  return PROPERTY_VOCABULARY.map(
    (property) =>
      `- ${property.name} (${property.kind === "flag" ? "true or false" : "a number"}): ${property.meaning}`,
  );
}

const FRAMING =
  "You are the referee of a small village world. A villager wants to do something the ordinary rules do not cover, and you judge whether a person could physically do it here and now, and what would happen. Be strict about physics and fair about ordinary human effort: people cannot fly, break through walls, or work magic, but they can wade, dig, climb, carry, and make a mess. Judge the body and the world, not whether it is wise. Never invent people, places, or things that are not listed.";

const RULES = block("What you may decide", [
  "If it is possible, give the ordinary steps that carry it out (at most 3) and any changes to things (at most 3). Only things listed as here or carried can change, and only these properties can be changed:",
  ...vocabularyLines(),
  "You cannot create or destroy things, move people yourself, or change anything else. If it is not possible, say why in one short sentence, with no steps and no changes.",
  "Steps use the same words as the villager's plans: walk to a place, pick up, put down, give, say, use one thing on another, or wait while doing an activity. Name places and things exactly as written in the prompt.",
]);

const FORMAT = block("How to reply", [
  "Reply with one JSON object and nothing else, with these keys:",
  '- "possible": true or false',
  '- "reason": one short sentence saying why',
  '- "steps": up to 3 steps, each like {"type":"move_to","place":"<place>"}, {"type":"use","object":"<thing>","on":"<thing, optional>"}, {"type":"wait","minutes":<number>,"activity":"<optional>"}, or another plan step; [] if impossible',
  '- "propertyChanges": up to 3 of {"object":"<thing>","property":"<property>","value":<true, false, or a number>}; [] if nothing changes',
  '- "narration": one sentence telling what happens, for anyone watching; "" if nothing to tell',
]);

const QUESTION = "Is it possible, and what happens?";

interface PartBlock extends PromptBlock {
  readonly part: "system" | "user";
}

/**
 * Builds the referee prompt: the system message sets the judge's role, what it may decide, and the reply format; the
 * user message says who is trying what, where, what is around them, and the step the rules could not settle. Blocks
 * that do not fit are dropped lowest priority first; the role, format, and the question itself never go first.
 * Pure: the same context gives the same prompt. Time O(size of the prompt), space the same.
 */
export function buildRefereePrompt(context: RefereePromptContext): RefereePrompt {
  const { profile, perception, names, request } = context;

  const all = [
    {
      part: "system",
      name: "guardrails",
      priority: 110,
      text: guardrailBlock(context.mildLanguage),
    },
    { part: "system", name: "framing", priority: 100, text: FRAMING },
    { part: "system", name: "rules", priority: 95, text: RULES },
    { part: "system", name: "format", priority: 100, text: FORMAT },
    {
      part: "system",
      name: "who",
      priority: 90,
      text: block("Who is trying", [`${profile.name}, the ${profile.role.toLowerCase()}.`]),
    },
    {
      part: "user",
      name: "place",
      priority: 90,
      text: block("Where they are", [context.placeName]),
    },
    {
      part: "user",
      name: "perception",
      priority: 85,
      text: block("What is around them", [
        'Written as the villager sees it: "you" means them.',
        renderPerception(perception, names),
      ]),
    },
    {
      part: "user",
      name: "attempt",
      priority: 100,
      text: block("What they are attempting", [
        `They want to: ${request.intent}`,
        `The part the ordinary rules could not settle: ${describeProposedStep(request.step)}.`,
        `Why: ${request.problem}`,
      ]),
    },
    { part: "user", name: "question", priority: 100, text: QUESTION },
  ] satisfies PartBlock[];

  const fitted = fitToBudget(
    all.filter((entry) => entry.text !== ""),
    context.budgetTokens ?? REFEREE_PROMPT_BUDGET_TOKENS,
  );
  const textOf = (part: PartBlock["part"]) =>
    joinBlocks(fitted.kept.filter((entry) => entry.part === part).map((entry) => entry.text));

  return {
    system: textOf("system"),
    messages: [{ role: "user", content: textOf("user") }],
    tokens: fitted.tokens,
    dropped: fitted.dropped,
  };
}
