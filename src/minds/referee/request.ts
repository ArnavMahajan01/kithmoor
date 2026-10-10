import type { Decision, ProposedStep } from "../decide/schema";
import type { RefereeTrigger } from "./trigger";

// What the referee is asked about: one step of a villager's plan that the world's rules could not settle.

export interface RefereeRequest {
  /** What the villager is trying to do, in their own words (the decision's intent). */
  readonly intent: string;
  /** The step to judge, in the villager's words. */
  readonly step: ProposedStep;
  /** Why rules could not settle it: a name that matched nothing, or "Nothing happens." */
  readonly problem: string;
}

/** The question to put to the referee for a decision whose plan tripped the trigger. O(1). */
export function refereeRequestFor(decision: Decision, trigger: RefereeTrigger): RefereeRequest {
  return { intent: decision.intent.trim(), step: trigger.step, problem: trigger.problem };
}
