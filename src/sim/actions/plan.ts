import type { NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { scheduleNextThink } from "../think-schedule";
import type { WorldState } from "../world";
import { checkCanAct } from "./common";
import { performAction } from "./executor";
import { withPlan } from "./plan-state";

// Running a villager's plan: the tick calls `advancePlans`, and the villager does not think again until it is over.
// Setting a plan is in plan-state.ts (kept separate so interrupt.ts can clear a plan without a circular import).

/**
 * Runs the villager's plan as far as it can right now: while they are free and have steps left, performs the next
 * step. A step that takes time leaves them busy, so the rest waits for a later tick; steps that take no time run
 * straight away one after another.
 *
 * If the world refuses a step, the rest of the plan is thrown away (the refusal is recorded as an
 * `action_rejected` event). Either when the plan runs out or when a step is refused, the villager is set to think
 * again as soon as they are free.
 * Time O(S * cost of an action) for S steps run.
 */
export function advancePlan(world: WorldState, npcId: NpcId): WorldState {
  let current = world;
  for (;;) {
    const npc = current.npcs[npcId];
    if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
    const [step, ...rest] = npc.plan;
    if (!step || checkCanAct(current, npc)) return current;

    const outcome = performAction(withPlan(current, npcId, rest), npcId, step);
    if (outcome.rejection) {
      return scheduleNextThink(withPlan(outcome.world, npcId, []), npcId, "plan_finished");
    }
    current = outcome.world;
    if (rest.length === 0) return scheduleNextThink(current, npcId, "plan_finished");
  }
}

/** Advances every villager's plan, in id order. Time O(N + steps run). */
export function advancePlans(world: WorldState): WorldState {
  let next = world;
  for (const id of sortedKeys(world.npcs)) {
    if ((next.npcs[id]?.plan.length ?? 0) > 0) next = advancePlan(next, id);
  }
  return next;
}
