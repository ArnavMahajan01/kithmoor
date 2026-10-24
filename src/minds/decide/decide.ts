import type { MemoryRecord } from "@sim/memory/types";
import type { Brain } from "@brain/types";
import type { BrainError } from "@brain/errors";
import type { Priority } from "@brain/types";
import type { NpcId } from "@shared/ids";
import { entriesOf } from "@shared/records";
import type { Result } from "@shared/result";
import { perceive, type Perception } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import { currentRoutine } from "@sim/routine";
import type { WorldState } from "@sim/world";
import { castList, profileOf, type Cast } from "../cast";
import { recall, type RecallOptions } from "../memory/recall";
import { personaNoteOf } from "@sim/mystery/persona";
import { knownFactsBlock } from "../prompts/blocks/known-facts";
import { buildDecisionPrompt, PROMPT_VERSION } from "../prompts/decision";
import { isRepeating, REPEAT_WARNING } from "./repeat-guard";
import { DecisionSchema, type Decision } from "./schema";

// Asking a model what one villager does next. This builds the prompt and makes the call; it changes nothing in the
// world. Applying the answer is apply.ts, and what happens when there is no answer is fallback.ts.

/** What the model call is called in the call log and in mock scripts. */
export const DECISION_PURPOSE = "decision";

/** Room for a short thought, an intent, something to say, and five steps. */
export const DECISION_MAX_TOKENS = 450;

export interface DecisionDebug {
  readonly prompt: string;
  readonly raw: string;
  readonly latencyMs: number;
  readonly promptVersion: string;
}

export interface DecideContext {
  readonly onDebug?: ((id: NpcId, debug: DecisionDebug) => void) | undefined;
  readonly onMemories?: ((npcId: NpcId, memories: readonly MemoryRecord[]) => void) | undefined;
  readonly cast: Cast;
  /** Who is waiting on the answer. Defaults to `far` until distance priority exists. */
  readonly priority?: Priority | undefined;
  readonly signal?: AbortSignal | undefined;
  /**
   * What the villager perceives. The mind loop takes it before marking the speech as heard, so it must be passed in;
   * without it, `decide` looks at the world as it is now.
   */
  readonly perception?: Perception | undefined;
  /**
   * How the villager recalls memories: the vector store and how many to bring to mind (`recall`). Without it they still
   * recall, by recency and importance alone.
   */
  readonly memory?: Omit<RecallOptions, "signal"> | undefined;
}

/**
 * Recalls the villager's memories that fit the moment (`recall`), builds the decision prompt with them, with how the
 * villager feels about the people here, and with the facts they know (`knownFactsBlock`), and asks the brain, validating the reply against `DecisionSchema`.
 * Returns the decision, or the brain's error (timeout, invalid output after the retry, a server problem). Throws if the
 * villager is not in the world or the cast, which is a setup bug. Does not change the world.
 * Time O(size of the world's names + prompt + M log M for M memories) plus the model call and any embedding.
 */
export async function decide(
  world: WorldState,
  npcId: NpcId,
  brain: Brain,
  context: DecideContext,
): Promise<Result<Decision, BrainError>> {
  const state = world.npcs[npcId];
  if (!state) throw new RangeError(`Unknown villager ${npcId}`);
  const profile = profileOf(context.cast, npcId);
  const perception = context.perception ?? perceive(world, npcId);
  const names = buildNames(world, castList(context.cast));
  const memories = await recall(world, npcId, perception, names, {
    ...context.memory,
    signal: context.signal,
  });

  const prompt = buildDecisionPrompt({
    profile,
    state,
    perception,
    names,
    memories,
    relationships: world.relationships[npcId],
    knownFacts: knownFactsBlock(world, npcId),
    personaNote: personaNoteOf(world, npcId),
    placeNames: entriesOf(world.graph.locations)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([, location]) => location.name),
    habit: currentRoutine(profile, perception.timeOfDay),
    notes: isRepeating(state) ? [REPEAT_WARNING] : [],
  });

  context.onMemories?.(npcId, prompt.dropped.includes("memories") ? [] : memories);

  const result = await brain.think({
    purpose: DECISION_PURPOSE,
    promptVersion: PROMPT_VERSION,
    system: prompt.system,
    messages: prompt.messages,
    schema: DecisionSchema,
    priority: context.priority ?? "far",
    signal: context.signal,
    maxTokens: DECISION_MAX_TOKENS,
  });
  context.onDebug?.(npcId, {
    prompt: [prompt.system, ...prompt.messages.map((message) => message.content)].join("\n\n"),
    raw: result.ok ? result.value.raw : (result.error.raw ?? result.error.message),
    latencyMs: result.ok ? result.value.latencyMs : 0,
    promptVersion: PROMPT_VERSION,
  });
  return result.ok ? { ok: true, value: result.value.value } : result;
}
