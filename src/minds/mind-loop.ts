import type { Brain, Priority } from "@brain/types";
import type { NpcId } from "@shared/ids";
import { markPerceived, perceive, type Perception } from "@sim/perception";
import { dueThinkers } from "@sim/scheduler";
import { finishThinking, startThinking } from "@sim/thinking";
import type { WorldState } from "@sim/world";
import type { Cast } from "./cast";
import { applyDecision } from "./decide/apply";
import { decide } from "./decide/decide";
import { applyFallback } from "./decide/fallback";

// Running the minds: every villager who is due to think gets one decision. The model calls go out together (the
// brain's queue decides the order they are served in), but the answers are applied one at a time in villager id order,
// so the same replies always give the same world however the calls happen to finish.

export interface MindStepOptions {
  readonly cast: Cast;
  /** Who is waiting on the answers. Defaults to `far` until distance priority exists. */
  readonly priority?: Priority | undefined;
  readonly signal?: AbortSignal | undefined;
  /**
   * Called once the due villagers are marked as thinking and before any answer comes back, with that world. It is how
   * a caller (the game, a test) sees who is waiting on the model.
   */
  readonly onThinking?: ((world: WorldState) => void) | undefined;
}

/**
 * One round of thinking. For each villager due (`dueThinkers`, in id order):
 * 1. they perceive their surroundings, and the speech they heard is marked as heard;
 * 2. they are marked `thinking` (a `think_started` event), so they are not asked twice;
 * 3. their decision is requested from the brain, all together;
 * 4. then, in id order, each is no longer thinking (`think_finished`) and the decision is applied, or, if the model
 *    gave no usable answer, the fallback is.
 *
 * Returns the new world. Never throws because of a model failure. Time O(D * cost of one decision) for D due villagers.
 */
export async function runMindStep(
  world: WorldState,
  brain: Brain,
  options: MindStepOptions,
): Promise<WorldState> {
  const due: NpcId[] = dueThinkers(world);
  const perceptions = new Map<NpcId, Perception>();

  let current = world;
  for (const id of due) {
    const perception = perceive(current, id);
    perceptions.set(id, perception);
    current = startThinking(markPerceived(current, id, perception), id);
  }
  options.onThinking?.(current);

  const asked = current;
  const answers = await Promise.all(
    due.map((id) =>
      decide(asked, id, brain, {
        cast: options.cast,
        priority: options.priority,
        signal: options.signal,
        perception: perceptions.get(id),
      }),
    ),
  );

  for (const [index, id] of due.entries()) {
    const answer = answers[index];
    if (!answer) continue;
    current = finishThinking(current, id, answer.ok);
    current = answer.ok
      ? applyDecision(current, id, answer.value, options.cast)
      : applyFallback(current, id, options.cast);
  }
  return current;
}
