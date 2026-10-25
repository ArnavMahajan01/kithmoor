import type { FilterObserver } from "@safety/types";
import type { Brain, Priority } from "@brain/types";
import type { NpcId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import { recordObservations } from "@sim/memory/observe";
import { recordRefereeCall } from "@sim/referee-calls";
import { markPerceived, perceive, type Perception } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import { dueThinkers } from "@sim/scheduler";
import { finishThinking, startThinking } from "@sim/thinking";
import type { WorldState } from "@sim/world";
import { castList, type Cast } from "./cast";
import { analyzeDecision, applyDecision, type RefereeAnswer } from "./decide/apply";
import { decide, type DecideContext } from "./decide/decide";
import { applyFallback } from "./decide/fallback";
import type { RecallOptions } from "./memory/recall";
import { refereeCallsLeft, resolveRefereeConfig, type RefereeConfig } from "./referee/budget";
import { referee } from "./referee/referee";
import type { RefereeVerdict } from "./referee/schema";
import { refereeRequestFor } from "./referee/request";
import { onPrivateWorld, type WorldRef } from "./world-ref";

// Running the minds: every villager who is due to think gets one decision. The model calls go out together (the
// brain's queue decides the order they are served in), but the answers are applied one at a time in villager id order,
// so the same replies always give the same world however the calls happen to finish.

export interface MindStepOptions {
  readonly mildLanguage?: boolean | undefined;
  readonly onFilterHit?: FilterObserver | undefined;
  readonly thinkGapMinutes?: number | undefined;
  readonly allowThink?: ((world: WorldState, id: NpcId) => boolean) | undefined;
  readonly onDebug?: DecideContext["onDebug"];
  readonly onMemories?: DecideContext["onMemories"];
  readonly cast: Cast;
  /** Who is waiting on the answers. Defaults to `far` until distance priority exists. */
  readonly priority?: Priority | undefined;
  readonly signal?: AbortSignal | undefined;
  /**
   * Called once the due villagers are marked as thinking and before any answer comes back, with that world. It is how
   * a caller (the game, a test) sees who is waiting on the model.
   */
  readonly onThinking?: ((world: WorldState) => void) | undefined;
  /** Referee settings, such as the daily limit per villager. Defaults to `DEFAULT_REFEREE_CONFIG`. */
  readonly referee?: Partial<RefereeConfig> | undefined;
  /** Where referee problems are reported (a failed call, a property change that was ignored). Defaults to a `referee` logger. */
  readonly logger?: Logger | undefined;
  /** How villagers recall memories: the vector store and how many memories to bring to mind. */
  readonly memory?: Omit<RecallOptions, "signal"> | undefined;
}

/**
 * One round of thinking. First, everything that happened since the last round becomes memories for whoever saw it
 * (`recordObservations`). Then, for each villager due (`dueThinkers`, in id order):
 * 1. they perceive their surroundings, and the speech they heard is marked as heard;
 * 2. they are marked `thinking` (a `think_started` event), so they are not asked twice;
 * 3. their decision is requested from the brain, all together;
 * 4. then, in id order, each is no longer thinking (`think_finished`) and the decision is applied, or, if the model
 *    gave no usable answer, the fallback is;
 * 5. if a decision's plan has a step the rules could not settle (`refereeTrigger`), the referee is asked about it, one
 *    villager at a time, unless the villager has used up their referee calls for the day, in which case the step is
 *    refused ("You can't quite manage that."). Each call is counted in the world on the day it is made.
 * Last, what the round itself did (speech, steps started, refusals) becomes memories too. Each decision recalls the
 * villager's memories first (`recall`), so the round's prompts include what was remembered before it began.
 *
 * Returns the new world. Never throws because of a model failure. Time O(D * cost of one decision) for D due villagers,
 * plus one more model call for each decision that needs the referee and has calls left.
 */
export async function runMindStep(
  world: WorldState,
  brain: Brain,
  options: MindStepOptions,
): Promise<WorldState> {
  return onPrivateWorld(world, (ref) => runMindStepOn(ref, brain, options));
}

/**
 * `runMindStep` on the live world (spec 201): the same round, but the world may move on while the model answers. The
 * thinking marks are written to `ref` before the calls go out, and each answer is applied to the world as it is when
 * it comes back (a step the world no longer allows is refused by the usual checks). Never throws because of a model
 * failure. Same cost as `runMindStep`.
 */
export async function runMindStepOn(
  ref: WorldRef,
  brain: Brain,
  options: MindStepOptions,
): Promise<void> {
  const start = ref.get();
  const due: NpcId[] = dueThinkers(start).filter((id) => options.allowThink?.(start, id) ?? true);
  const config = resolveRefereeConfig(options.referee);
  const logger = options.logger ?? createLogger("referee");
  const perceptions = new Map<NpcId, Perception>();
  const names = buildNames(start, castList(options.cast));

  let marked = recordObservations(start, names);
  for (const id of due) {
    const perception = perceive(marked, id);
    perceptions.set(id, perception);
    marked = startThinking(markPerceived(marked, id, perception), id);
  }
  ref.set(marked);
  options.onThinking?.(marked);

  const asked = marked;
  const answers = await Promise.all(
    due.map((id) =>
      decide(asked, id, brain, {
        cast: options.cast,
        mildLanguage: options.mildLanguage,
        priority: options.priority,
        signal: options.signal,
        perception: perceptions.get(id),
        memory: options.memory,
        onMemories: options.onMemories,
        onDebug: options.onDebug,
        onFilterHit: options.onFilterHit,
      }),
    ),
  );

  for (const [index, id] of due.entries()) {
    const answer = answers[index];
    if (!answer) continue;
    let current = finishThinking(ref.get(), id, answer.ok);
    if (!answer.ok) {
      ref.set(applyFallback(current, id, options.cast));
      continue;
    }

    const decision = answer.value;
    const { trigger } = analyzeDecision(current, id, decision, options.cast);
    let judged: RefereeAnswer | undefined;
    if (trigger !== null) {
      // Over budget means not asked at all, and the step is refused like any the villager cannot manage.
      let verdict: RefereeVerdict | null = null;
      if (refereeCallsLeft(current, id, config) > 0) {
        current = recordRefereeCall(current, id);
        ref.set(current);
        const asked = await referee(current, id, refereeRequestFor(decision, trigger), brain, {
          cast: options.cast,
          mildLanguage: options.mildLanguage,
          onFilterHit: options.onFilterHit,
          priority: options.priority,
          signal: options.signal,
        });
        current = ref.get();
        if (asked.ok) verdict = asked.value;
        else
          logger.warn(
            `${id}: the referee could not answer (${asked.error.kind}): ${asked.error.message}`,
          );
      }
      judged = { verdict };
    }
    ref.set(
      applyDecision(current, id, decision, options.cast, {
        referee: judged,
        thinkGapMinutes: options.thinkGapMinutes,
        onIgnored: (ignored) =>
          logger.warn(
            `${id}: ignored the referee's change to "${ignored.change.object}": ${ignored.why}`,
          ),
      }),
    );
  }
  ref.set(recordObservations(ref.get(), names));
}
