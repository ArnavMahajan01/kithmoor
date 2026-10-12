import type { ChatMessage } from "@brain/types";
import type { NpcProfile } from "@sim/npc-profile";
import { block, joinBlocks } from "./helpers";
import { personaLine } from "./blocks/persona";

// The prompt that asks how much each of a few memories matters to a villager, on the Generative Agents scale: 1 for
// the everyday (brushing teeth), 10 for the life-changing (a death, a betrayal). Change the wording and bump the version
// (the `prompt-change` skill).

export const IMPORTANCE_PROMPT_VERSION = "importance@1";

export interface ImportancePromptContext {
  readonly profile: NpcProfile;
  /** The memory texts to score, in order. At most `IMPORTANCE_BATCH_SIZE` (minds/memory/importance.ts). */
  readonly texts: readonly string[];
}

export interface ImportancePrompt {
  readonly system: string;
  readonly messages: readonly ChatMessage[];
}

const SYSTEM = joinBlocks([
  "You rate how much memories matter to one villager in a small village, from their point of view.",
  block("Scale", [
    "1 is completely ordinary, like eating breakfast or seeing someone walk by.",
    "5 is worth mentioning to a friend.",
    "10 is life-changing, like a death, a betrayal, or a great discovery.",
  ]),
  block("How to reply", [
    'Reply with one JSON object and nothing else: {"importance": [<number>, ...]}',
    "Give one whole number from 1 to 10 for each memory, in the same order as the memories.",
  ]),
]);

/**
 * Builds the importance prompt: who the villager is in one line, then the memories numbered from 1. Pure. Time O(size
 * of the prompt).
 */
export function buildImportancePrompt(context: ImportancePromptContext): ImportancePrompt {
  const memories = context.texts.map((text, index) => `${index + 1}. ${text}`);
  const user = joinBlocks([
    block("Who you are rating for", [personaLine(context.profile)]),
    block(`Memories (${context.texts.length})`, memories),
    `How much does each memory matter to ${context.profile.name}?`,
  ]);
  return { system: SYSTEM, messages: [{ role: "user", content: user }] };
}
