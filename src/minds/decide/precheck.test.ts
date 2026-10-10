import { describe, expect, it } from "vitest";
import { locationId, objectId } from "@shared/ids";
import type { Action } from "@sim/actions/types";
import { precheckPlan } from "./precheck";
import { mara, world } from "../test-support";

const w = world();
const farm = locationId("loc:farm");
const chapel = locationId("loc:chapel");
const rope = objectId("obj:rope");
const candle = objectId("obj:candle");

describe("precheckPlan", () => {
  it('rejects "pick up rope" at the wrong location at step 1 with not_here', () => {
    const result = precheckPlan(w, mara, [{ type: "pick_up", objectId: rope }]);
    expect(result.valid).toEqual([]);
    expect(result.failure?.index).toBe(0);
    expect(result.failure?.rejection.code).toBe("not_here");
    expect(result.failure?.action).toEqual({ type: "pick_up", objectId: rope });
  });

  it("accepts a plan that walks to where the thing is first", () => {
    const plan: Action[] = [
      { type: "move_to", to: farm },
      { type: "pick_up", objectId: rope },
    ];
    expect(precheckPlan(w, mara, plan)).toEqual({ valid: plan, failure: null });
  });

  it("keeps the valid prefix and reports the first failing step", () => {
    const plan: Action[] = [
      { type: "move_to", to: chapel },
      { type: "pick_up", objectId: candle },
      { type: "pick_up", objectId: rope },
      { type: "wait", minutes: 10 },
    ];
    const result = precheckPlan(w, mara, plan);
    expect(result.valid).toEqual(plan.slice(0, 2));
    expect(result.failure?.index).toBe(2);
    expect(result.failure?.rejection.message).toBe("The rope isn't here.");
  });

  it("tracks what earlier steps do: give what was picked up, then it is gone", () => {
    const plan: Action[] = [
      { type: "move_to", to: chapel },
      { type: "pick_up", objectId: candle },
      { type: "drop", objectId: candle },
      { type: "drop", objectId: candle },
    ];
    const result = precheckPlan(w, mara, plan);
    expect(result.valid).toHaveLength(3);
    expect(result.failure?.rejection.code).toBe("not_holding");
  });

  it("refuses a walk to the place the villager is already at", () => {
    const result = precheckPlan(w, mara, [{ type: "move_to", to: locationId("loc:cottage-mara") }]);
    expect(result.failure?.rejection.code).toBe("already_there");
  });

  it("accepts speech and waiting, which have no preconditions", () => {
    const plan: Action[] = [
      { type: "say", text: "Hello" },
      { type: "wait", minutes: 30, activity: "praying" },
    ];
    expect(precheckPlan(w, mara, plan).failure).toBeNull();
  });

  it("accepts an empty plan", () => {
    expect(precheckPlan(w, mara, [])).toEqual({ valid: [], failure: null });
  });

  it("does not change the world it is given", () => {
    const copy = structuredClone(w);
    precheckPlan(w, mara, [
      { type: "move_to", to: chapel },
      { type: "pick_up", objectId: candle },
    ]);
    expect(w).toEqual(copy);
  });

  it("finishes a villager's own busy walk first, as the real plan would wait for it", () => {
    const walking = {
      ...w,
      npcs: {
        ...w.npcs,
        [mara]: {
          ...w.npcs[mara]!,
          activity: "walking to The Chapel",
          busyUntil: { day: 1, minute: 6 * 60 + 5 },
          pending: { type: "move_to" as const, from: locationId("loc:cottage-mara"), to: chapel },
        },
      },
    };
    const result = precheckPlan(walking, mara, [{ type: "pick_up", objectId: candle }]);
    expect(result.failure).toBeNull();
  });
});
