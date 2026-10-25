import { inspectNpcOutput } from "@safety/npc-output";
import type { FilterObserver } from "@safety/types";
import type { BrainError } from "@brain/errors";
import type { Brain, Priority } from "@brain/types";
import type { NpcId } from "@shared/ids";
import type { Result } from "@shared/result";
import { perceive, type Perception } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import { castList, profileOf, type Cast } from "../cast";
import { buildRefereePrompt, REFEREE_PROMPT_VERSION } from "../prompts/referee";
import type { RefereeRequest } from "./request";
import { RefereeVerdictSchema, type RefereeVerdict } from "./schema";

// Asking the referee about one step a villager's plan could not settle. This builds the prompt and makes the call; it
// changes nothing in the world, not even the call count (the caller records that, so a call that is never made is
// never counted). Applying the verdict is apply.ts.

/** What the model call is called in the call log and in mock scripts. */
export const REFEREE_PURPOSE = "referee";

/** Room for a reason, three steps, three property changes, and a sentence of narration. */
export const REFEREE_MAX_TOKENS = 350;

export interface RefereeContext {
  readonly mildLanguage?: boolean | undefined;
  readonly onFilterHit?: FilterObserver | undefined;
  readonly cast: Cast;
  /** The priority of the villager's own decision, so a referee call is served as soon as the decision was. Default `far`. */
  readonly priority?: Priority | undefined;
  readonly signal?: AbortSignal | undefined;
  /** What the villager perceives. Without it, the referee looks at the world as it is now. */
  readonly perception?: Perception | undefined;
}

/**
 * Asks the brain whether `request.step` (part of what `npcId` intends) is physically possible, and returns the verdict
 * checked against `RefereeVerdictSchema`, or the brain's error. Throws if the villager is not in the world or the cast,
 * which is a setup bug. Does not change the world. Time O(size of the world's names + prompt) plus the model call.
 */
export async function referee(
  world: WorldState,
  npcId: NpcId,
  request: RefereeRequest,
  brain: Brain,
  context: RefereeContext,
): Promise<Result<RefereeVerdict, BrainError>> {
  const state = world.npcs[npcId];
  if (!state) throw new RangeError(`Unknown villager ${npcId}`);
  const profile = profileOf(context.cast, npcId);
  const perception = context.perception ?? perceive(world, npcId);

  const prompt = buildRefereePrompt({
    mildLanguage: context.mildLanguage,
    profile,
    perception,
    names: buildNames(world, castList(context.cast)),
    placeName: world.graph.locations[state.location]?.name ?? "somewhere",
    request,
  });

  const result = await brain.think({
    purpose: REFEREE_PURPOSE,
    promptVersion: REFEREE_PROMPT_VERSION,
    system: prompt.system,
    messages: prompt.messages,
    schema: RefereeVerdictSchema,
    priority: context.priority ?? "far",
    signal: context.signal,
    maxTokens: REFEREE_MAX_TOKENS,
  });
  if (result.ok) {
    const verdict = inspectNpcOutput(result.value.value, profile, {
      onFilterHit: context.onFilterHit,
    });
    if (!verdict.allowed)
      return {
        ok: true,
        value: {
          possible: false,
          reason: verdict.replacement ?? "Hmm. Never mind.",
          steps: [],
          propertyChanges: [],
          narration: "",
        },
      };
  }
  return result.ok ? { ok: true, value: result.value.value } : result;
}
