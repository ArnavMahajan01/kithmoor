import type { RoutineEntry } from "@sim/npc-profile";
import type { NpcState } from "@sim/npc-state";
import { block } from "../helpers";

// What the villager is trying to do today. Goals change only through reflection (the memory phase) or the mystery,
// never here. The routine is shown as a habit: a hint for the villager's own judgement, not an order.

export const NO_GOALS_LINE = "No particular plans.";

/**
 * The goals as a list, or "No particular plans." when there are none, followed by the current habit if there is one.
 * Time O(G) for G goals.
 */
export function goalsBlock(
  state: Pick<NpcState, "goals">,
  habit: Pick<RoutineEntry, "hint"> | null = null,
): string {
  const goals = state.goals.length === 0 ? [NO_GOALS_LINE] : state.goals.map((goal) => `- ${goal}`);
  return block("What you want to do today", [
    ...goals,
    habit === null ? "" : `Your habit at this time of day (not an order): ${habit.hint}.`,
  ]);
}
