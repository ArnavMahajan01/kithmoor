import type { MappedPlan } from "../decide/map-plan";
import type { PrecheckResult } from "../decide/precheck";
import type { ProposedStep } from "../decide/schema";

// Deciding when the referee is worth asking. Rules answer almost everything: a plan that was fully understood and
// passed the pre-check needs no judge, and a plan the world's rules refused ("the rope isn't here") has its answer
// already. The referee is for the two things rules cannot answer: a step in words the code did not understand, and
// a `use` the world has no rule for.

/** Why the referee is being asked. */
export type RefereeReason =
  /** A step could not be turned into an action, such as walking "over the chapel roof". */
  | "unmapped"
  /** A `use` was understood, but no use rule says what happens. */
  | "no_rule";

export interface RefereeTrigger {
  readonly reason: RefereeReason;
  /** Position of the step to judge in the decision's plan, from 0. */
  readonly index: number;
  readonly step: ProposedStep;
  /** Why it was not settled by rules: the name that matched nothing, or the world's "Nothing happens." */
  readonly problem: string;
}

/**
 * Says whether the referee should be asked about a decision's plan, and about which step. Returns `null` (do not
 * ask) when:
 * - every step was understood and the pre-check passed;
 * - the world's own rules refused a step for a clear reason (not here, too heavy, hands full…). The plan was cut
 *   there, so anything after it is moot.
 *
 * Asks, at the first step that rules could not settle, when:
 * - that step is a `use` and the pre-check said `nothing_happens` (`no_rule`);
 * - otherwise the plan has steps the code could not understand (`unmapped`): the first of them.
 *
 * `proposed` is the decision's plan, `mapped` is `mapPlan` of it, and `checked` is `precheckPlan` of the mapped
 * actions. Pure: no model call, no change to the world, and counting the call is the caller's job
 * (`recordRefereeCall`). O(1).
 */
export function refereeTrigger(
  proposed: readonly ProposedStep[],
  mapped: MappedPlan,
  checked: PrecheckResult,
): RefereeTrigger | null {
  const { failure } = checked;
  if (failure !== null) {
    const step = proposed[failure.index];
    if (
      step !== undefined &&
      failure.action.type === "use" &&
      failure.rejection.code === "nothing_happens"
    ) {
      return {
        reason: "no_rule",
        index: failure.index,
        step,
        problem: failure.rejection.message,
      };
    }
    return null;
  }

  const [first] = mapped.unmapped;
  if (first === undefined) return null;
  return {
    reason: "unmapped",
    index: mapped.actions.length,
    step: first,
    problem: mapped.problem ?? "this step was not understood",
  };
}
