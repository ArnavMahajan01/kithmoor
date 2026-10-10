import { describe, expect, it } from "vitest";
import type { WorldState } from "@sim/world";
import { mapPlan } from "../decide/map-plan";
import { precheckPlan } from "../decide/precheck";
import type { ProposedStep } from "../decide/schema";
import { cast, mara, world } from "../test-support";
import { refereeTrigger } from "./trigger";

const w = world();

/** The whole path a decision's plan takes before the referee could be asked: map it, pre-check it, then ask. */
function triggerFor(plan: readonly ProposedStep[], at: WorldState = w) {
  const mapped = mapPlan(plan, at, mara, cast);
  const checked = precheckPlan(at, mara, mapped.actions);
  return refereeTrigger(plan, mapped, checked);
}

describe("refereeTrigger", () => {
  describe("never for plans the rules settled", () => {
    const settled: Record<string, readonly ProposedStep[]> = {
      "an empty plan": [],
      "a walk and a wait": [
        { type: "move_to", place: "the chapel" },
        { type: "wait", minutes: 20, activity: "praying" },
      ],
      "a walk, then picking up what is there": [
        { type: "move_to", place: "chapel" },
        { type: "pick_up", object: "candle" },
      ],
      "words to someone": [{ type: "say", text: "Good morning.", to: "Tom" }],
      "a use that a rule covers": [
        { type: "move_to", place: "the chapel" },
        { type: "pick_up", object: "candle" },
        { type: "use", object: "candle" },
      ],
      "a typo the name matcher forgives": [
        { type: "move_to", place: "the chapel" },
        { type: "pick_up", object: "candlee" },
      ],
    };

    it.each(Object.entries(settled))("%s", (_name, plan) => {
      expect(triggerFor(plan)).toBeNull();
    });
  });

  it("is not triggered when the world's own rules refuse a step", () => {
    // The rope is on the farm, and Mara is at home: the rules say no, clearly. No judge needed.
    expect(triggerFor([{ type: "pick_up", object: "rope" }])).toBeNull();
  });

  it("is not triggered by a refusal even if a later step is not understood", () => {
    const plan: ProposedStep[] = [
      { type: "pick_up", object: "rope" },
      { type: "move_to", place: "the moon" },
    ];
    expect(triggerFor(plan)).toBeNull();
  });

  it("asks about the first step that could not be understood", () => {
    const plan: ProposedStep[] = [
      { type: "move_to", place: "the chapel" },
      { type: "move_to", place: "the moon" },
      { type: "pick_up", object: "candle" },
    ];
    expect(triggerFor(plan)).toEqual({
      reason: "unmapped",
      index: 1,
      step: { type: "move_to", place: "the moon" },
      problem: 'no place called "the moon"',
    });
  });

  it("asks when the first step is already unknown", () => {
    const plan: ProposedStep[] = [{ type: "pick_up", object: "dragon egg" }];
    expect(triggerFor(plan)).toMatchObject({ reason: "unmapped", index: 0 });
  });

  it("asks when a use is understood but no rule says what it does", () => {
    const plan: ProposedStep[] = [
      { type: "move_to", place: "the chapel" },
      { type: "use", object: "prayer book" },
    ];
    expect(triggerFor(plan)).toEqual({
      reason: "no_rule",
      index: 1,
      step: { type: "use", object: "prayer book" },
      problem: "Nothing happens.",
    });
  });

  it("prefers the no-rule use that comes before an unknown name", () => {
    const plan: ProposedStep[] = [
      { type: "move_to", place: "the chapel" },
      { type: "use", object: "prayer book" },
      { type: "move_to", place: "the moon" },
    ];
    expect(triggerFor(plan)).toMatchObject({ reason: "no_rule", index: 1 });
  });

  it("does not change the world", () => {
    const copy = structuredClone(w);
    triggerFor([{ type: "move_to", place: "the moon" }]);
    expect(w).toEqual(copy);
  });
});
