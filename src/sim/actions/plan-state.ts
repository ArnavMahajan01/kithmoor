import type { NpcId } from "@shared/ids";
import type { WorldState } from "../world";
import type { Action } from "./types";

// A villager's plan: several actions proposed at once, run one after another (plan.ts runs them).

/** The most steps a plan can have. Longer plans are cut to this. */
export const MAX_PLAN_STEPS = 5;

export function withPlan(world: WorldState, npcId: NpcId, plan: readonly Action[]): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  return { ...world, npcs: { ...world.npcs, [npcId]: { ...npc, plan } } };
}

/**
 * Gives a villager a plan, replacing any they had. Only the first `MAX_PLAN_STEPS` steps are kept. An empty list
 * clears the plan. Throws if the id is not a villager in this world.
 */
export function setPlan(world: WorldState, npcId: NpcId, actions: readonly Action[]): WorldState {
  return withPlan(world, npcId, actions.slice(0, MAX_PLAN_STEPS));
}
