import type { NpcId } from "@shared/ids";
import { MAX_PLAN_STEPS, setPlan } from "@sim/actions/plan-state";
import { clipText } from "@sim/actions/common";
import type { Action } from "@sim/actions/types";
import { appendEvent } from "@sim/event-log";
import type { PlanStepReport } from "@sim/events";
import { scheduleNextThink } from "@sim/think-schedule";
import type { WorldState } from "@sim/world";
import type { Cast } from "../cast";
import { describeProposedStep, mapPlan } from "./map-plan";
import { precheckPlan } from "./precheck";
import { rememberIntent } from "./repeat-guard";
import type { Decision } from "./schema";

// Turning a validated decision into changes in the world. The decision is only a proposal: its plan is mapped to
// actions and pre-checked against the world's rules, and only the part that can work is kept. What cannot be done is
// recorded in the thought event and otherwise ignored (the referee, a later phase, will get to judge it).

/** The reason shown for a step that was not tried because an earlier one failed. */
export const SKIPPED_REASON = "an earlier step could not be done";

/** The reason shown for a step that fits the rules but not the five-step plan limit. */
export const NO_ROOM_REASON = "no room left in the plan";

/**
 * How each proposed step fared, in order. A step is fine (✓) if it is in the valid prefix and fits the plan; the
 * first one that could not be understood or that the world would refuse says why; the rest were never tried.
 */
function reportSteps(
  decision: Decision,
  valid: number,
  kept: number,
  firstProblem: string | null,
): PlanStepReport[] {
  return decision.plan.map((step, index) => {
    const text = describeProposedStep(step);
    if (index < kept) return { text, ok: true };
    if (index < valid) return { text, ok: false, reason: NO_ROOM_REASON };
    if (index === valid && firstProblem !== null) return { text, ok: false, reason: firstProblem };
    return { text, ok: false, reason: SKIPPED_REASON };
  });
}

/**
 * Applies a decision to a villager:
 * 1. their last thought, current intent, and recent intents are updated, and a `thought` event records the thought,
 *    the intent, and how each planned step fared;
 * 2. the plan is mapped to actions and pre-checked; the part before the first step that cannot be done is kept;
 * 3. if they said something aloud, a `say` action goes first in the plan, so the next advance of the clock makes the
 *    `said` event (the plan holds five steps in all, so a say leaves room for four of the planned steps);
 * 4. the plan is set. If it ended up empty, they think again after the usual gap rather than straight away.
 *
 * Throws if the villager is not in the world or the cast. Time O(S * cost of an action) for S planned steps.
 */
export function applyDecision(
  world: WorldState,
  npcId: NpcId,
  decision: Decision,
  cast: Cast,
): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);

  const mapped = mapPlan(decision.plan, world, npcId, cast);
  const checked = precheckPlan(world, npcId, mapped.actions);
  const aloud = decision.say === null ? "" : clipText(decision.say, 280);
  const room = MAX_PLAN_STEPS - (aloud === "" ? 0 : 1);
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
    steps: reportSteps(decision, checked.valid.length, kept.length, problem),
  });

  const plan: Action[] = [
    ...(aloud === "" ? [] : [{ type: "say" as const, text: aloud }]),
    ...kept,
  ];
  const planned = setPlan(recorded, npcId, plan);
  return plan.length === 0 ? scheduleNextThink(planned, npcId, "thought") : planned;
}
