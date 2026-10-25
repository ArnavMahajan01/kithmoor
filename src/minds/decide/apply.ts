import { guardSecretSpeech } from "../secret-speech";
import type { Generated } from "@shared/generation";
import type { NpcId } from "@shared/ids";
import { MAX_PLAN_STEPS, setPlan } from "@sim/actions/plan-state";
import { clipText } from "@sim/actions/common";
import type { Action } from "@sim/actions/types";
import { appendEvent } from "@sim/event-log";
import type { PlanStepReport } from "@sim/events";
import { scheduleNextThink } from "@sim/think-schedule";
import type { WorldState } from "@sim/world";
import type { Cast } from "../cast";
import { applyVerdict, CANT_MANAGE_MESSAGE, verdictActions } from "../referee/apply";
import type { IgnoredChange } from "../referee/apply";
import { refereeRequestFor } from "../referee/request";
import type { RefereeVerdict } from "../referee/schema";
import { refereeTrigger, type RefereeTrigger } from "../referee/trigger";
import { describeProposedStep, mapPlan, type MappedPlan } from "./map-plan";
import { precheckPlan, type PrecheckResult } from "./precheck";
import { rememberIntent } from "./repeat-guard";
import type { Decision } from "./schema";

// Turning a validated decision into changes in the world. The decision is only a proposal: its plan is mapped to
// actions and pre-checked against the world's rules, and only the part that can work is kept. What cannot be done is
// recorded in the thought event and otherwise ignored, unless the referee was asked about the step the rules could not
// settle (see referee/trigger.ts): then its verdict adds steps, changes things, or says no.

/** The reason shown for a step that was not tried because an earlier one failed. */
export const SKIPPED_REASON = "an earlier step could not be done";

/** The reason shown for a step that fits the rules but not the five-step plan limit. */
export const NO_ROOM_REASON = "no room left in the plan";

/** The reason shown for the steps after one the referee judged: the villager thinks again once that is done. */
export const AFTER_JUDGED_REASON = "left until the judged step is done";

/** The referee's answer about a decision, or `null` when it could not be asked (over budget) or did not answer. */
export interface RefereeAnswer {
  readonly verdict: RefereeVerdict | null;
}

/**
 * What a decision's plan came to before the world changes: the words mapped to actions, the actions pre-checked against
 * the rules, and whether the step the rules could not settle is one for the referee (`refereeTrigger`). The mind loop
 * uses it to decide whether to ask. Pure. Time O(S * cost of an action) for S steps.
 */
export function analyzeDecision(
  world: WorldState,
  npcId: NpcId,
  decision: Generated<Decision>,
  cast: Cast,
): { mapped: MappedPlan; checked: PrecheckResult; trigger: RefereeTrigger | null } {
  const mapped = mapPlan(decision.plan, world, npcId, cast);
  const checked = precheckPlan(world, npcId, mapped.actions);
  return { mapped, checked, trigger: refereeTrigger(decision.plan, mapped, checked) };
}

/**
 * How each proposed step fared, in order. A step is fine (✓) if it is in the valid prefix and fits the plan; the
 * first one that could not be understood or that the world would refuse says why (or, if the referee judged it, what
 * the referee said); the rest were never tried.
 */
function reportSteps(
  decision: Generated<Decision>,
  valid: number,
  kept: number,
  firstProblem: string | null,
  judged: RefereeAnswer | null,
): PlanStepReport[] {
  return decision.plan.map((step, index) => {
    const text = describeProposedStep(step);
    if (index < kept) return { text, ok: true };
    if (index < valid) return { text, ok: false, reason: NO_ROOM_REASON };
    if (judged !== null && index === valid) {
      const { verdict } = judged;
      if (verdict === null) return { text, ok: false, reason: CANT_MANAGE_MESSAGE };
      return verdict.possible
        ? { text, ok: true, reason: `judged possible: ${verdict.reason}` }
        : { text, ok: false, reason: verdict.reason };
    }
    if (judged !== null) return { text, ok: false, reason: AFTER_JUDGED_REASON };
    if (index === valid && firstProblem !== null) return { text, ok: false, reason: firstProblem };
    return { text, ok: false, reason: SKIPPED_REASON };
  });
}

export interface ApplyOptions {
  readonly thinkGapMinutes?: number | undefined;
  /**
   * The referee's answer for this decision. Used only if the plan really has a step for the referee; otherwise
   * ignored. Without it, an unsettled step is just shown as ✗.
   */
  readonly referee?: RefereeAnswer | undefined;
  /** Called for each property change the referee asked for that was not applied (unknown or out-of-reach thing). */
  readonly onIgnored?: ((ignored: IgnoredChange) => void) | undefined;
}

/**
 * Applies a decision to a villager:
 * 1. their last thought, current intent, and recent intents are updated, and a `thought` event records the thought,
 *    the intent, and how each planned step fared;
 * 2. the plan is mapped to actions and pre-checked; the part before the first step that cannot be done is kept;
 * 3. if they said something aloud, a `say` action goes first in the plan, so the next advance of the clock makes the
 *    `said` event (the plan holds five steps in all, so a say leaves room for four of the planned steps);
 * 4. if the referee judged the step the rules could not settle (`options.referee`), its verdict is applied after the
 *    thought: the steps it adds go after the kept ones, its narration and allowed property changes become events, and a
 *    "no" becomes an `action_rejected` event; later steps of the decision are left out;
 * 5. the plan is set. If it ended up empty, they think again after the usual gap rather than straight away.
 *
 * Throws if the villager is not in the world or the cast. Time O(S * cost of an action) for S planned steps.
 */
export function applyDecision(
  world: WorldState,
  npcId: NpcId,
  decision: Generated<Decision>,
  cast: Cast,
  options: ApplyOptions = {},
): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);

  const { mapped, checked, trigger } = analyzeDecision(world, npcId, decision, cast);
  const judged = trigger !== null && options.referee !== undefined ? options.referee : null;
  const aloud = decision.say === null ? "" : clipText(decision.say, 280);
  const spoken = aloud === "" ? 0 : 1;
  const room = MAX_PLAN_STEPS - spoken;
  const kept = checked.valid.slice(0, room);

  // The first problem is whichever came first: the world refusing a mapped step, or a step that was not understood.
  const problem = checked.failure ? checked.failure.rejection.message : mapped.problem;

  const intent = decision.intent.trim();
  const thought = decision.thought.trim();
  const remembered: WorldState = {
    ...world,
    npcs: {
      ...world.npcs,
      [npcId]: {
        ...npc,
        lastThought: thought,
        currentIntent: intent,
        recentIntents: rememberIntent(npc.recentIntents, intent),
      },
    },
  };
  const recorded = appendEvent(remembered, {
    type: "thought",
    time: world.time,
    actorId: npcId,
    locationId: npc.location,
    text: thought,
    intent,
    steps: reportSteps(decision, checked.valid.length, kept.length, problem, judged),
  });

  let judgedWorld = recorded;
  let added: Action[] = [];
  if (judged !== null && trigger !== null) {
    const applied = applyVerdict(
      recorded,
      npcId,
      judged.verdict,
      refereeRequestFor(decision, trigger),
      cast,
    );
    judgedWorld = applied.world;
    for (const ignored of applied.ignored) options.onIgnored?.(ignored);
    // Steps from a verdict follow the kept ones, but only if all of those fit in the plan.
    if (judged.verdict !== null && checked.valid.length <= room) {
      added = verdictActions(world, npcId, checked.valid, judged.verdict, cast, spoken);
    }
  }

  const owned: Action[] = [
    ...(aloud === "" ? [] : [{ type: "say" as const, text: aloud }]),
    ...kept,
  ];
  const generation = decision.generation;
  const sourced = generation
    ? owned.map((action) => (action.type === "say" ? { ...action, generation } : action))
    : owned;
  // Referee-authored additions have a different source; do not attach the decision's call id to them.
  const plan: Action[] = [...sourced, ...added].map((action) =>
    action.type === "say"
      ? { ...action, text: guardSecretSpeech(judgedWorld, npcId, action.text, cast) }
      : action,
  );
  const planned = setPlan(judgedWorld, npcId, plan);
  return plan.length === 0
    ? scheduleNextThink(planned, npcId, "thought", options.thinkGapMinutes)
    : planned;
}
