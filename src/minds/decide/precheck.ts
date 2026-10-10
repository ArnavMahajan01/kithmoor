import type { NpcId } from "@shared/ids";
import { completeAction } from "@sim/actions/complete";
import { compareTime } from "@sim/clock";
import { performAction } from "@sim/actions/executor";
import type { Rejection } from "@sim/actions/rejection";
import type { Action } from "@sim/actions/types";
import type { WorldState } from "@sim/world";

// Catching impossible plans before they run. The plan is tried out, one step at a time, on a throwaway copy of the
// world (worlds are immutable, so the real one is never touched). A step is allowed only if the world's own rules
// accept it given what the earlier steps would have done, so "walk to the chapel, then pick up the candle" is judged
// with the villager standing in the chapel.

/**
 * The villager's current action finished on the copy: the copy's clock moves up to the moment it ends (only on the
 * copy), so what comes next is stamped after it, and then the action is completed. O(1).
 */
function finishOwnAction(world: WorldState, npcId: NpcId): WorldState {
  const busyUntil = world.npcs[npcId]?.busyUntil ?? null;
  const caughtUp =
    busyUntil !== null && compareTime(busyUntil, world.time) > 0
      ? { ...world, time: busyUntil }
      : world;
  return completeAction(caughtUp, npcId);
}

export interface PlanFailure {
  /** Position of the failing step in the plan, from 0. */
  readonly index: number;
  readonly action: Action;
  readonly rejection: Rejection;
}

export interface PrecheckResult {
  /** The steps before the first failure, or all of them. */
  readonly valid: readonly Action[];
  /** The first step the world would refuse, and why; null if the whole plan is possible. */
  readonly failure: PlanFailure | null;
}

/**
 * Tries the actions in order as `npcId` on a copy of the world. Between steps the villager's own action is finished
 * at once (a walk ends where it was going, a wait ends, and the copy's clock moves up to that moment), because the
 * real plan runs step after step as they become free. Time passing for everyone else is ignored, so this is a prediction by the rules, not a promise.
 *
 * Stops at the first refusal and returns the steps before it plus that step and the world's reason. Never changes the
 * world it is given and never involves a model. Time O(S * cost of an action) for S steps.
 */
export function precheckPlan(
  world: WorldState,
  npcId: NpcId,
  actions: readonly Action[],
): PrecheckResult {
  let copy = finishOwnAction(world, npcId);
  const valid: Action[] = [];
  for (const [index, action] of actions.entries()) {
    const outcome = performAction(copy, npcId, action);
    if (outcome.rejection) {
      return { valid, failure: { index, action, rejection: outcome.rejection } };
    }
    valid.push(action);
    copy = finishOwnAction(outcome.world, npcId);
  }
  return { valid, failure: null };
}
