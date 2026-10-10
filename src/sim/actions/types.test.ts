import { describe, expect, expectTypeOf, it } from "vitest";
import { assertNever } from "@shared/assert-never";
import type { LocationId } from "@shared/ids";
import { err, ok } from "@shared/result";
import { starterWorld } from "../test-world";
import { reject } from "./rejection";
import {
  ACTION_TYPES,
  ActionSchema,
  type Action,
  type ActionResult,
  type ActionType,
} from "./types";

const examples: Record<ActionType, Record<string, unknown>> = {
  move_to: { type: "move_to", to: "loc:chapel" },
  pick_up: { type: "pick_up", objectId: "obj:candle" },
  drop: { type: "drop", objectId: "obj:candle", into: "obj:basket" },
  give: { type: "give", objectId: "obj:candle", to: "npc:tom" },
  say: { type: "say", text: "Good morning.", to: "npc:tom" },
  use: { type: "use", objectId: "obj:chapel-key", targetId: "obj:reliquary" },
  wait: { type: "wait", minutes: 10, activity: "fishing" },
};

/** Exhaustive by construction: adding an action type without handling it here is a compile error. */
function name(action: Action): string {
  switch (action.type) {
    case "move_to":
    case "pick_up":
    case "drop":
    case "give":
    case "say":
    case "use":
    case "wait":
      return action.type;
    default:
      return assertNever(action);
  }
}

describe("ActionSchema", () => {
  it("accepts a valid example of every action type", () => {
    for (const type of ACTION_TYPES) {
      const result = ActionSchema.safeParse(examples[type]);
      expect(result.error, type).toBeUndefined();
      expect(result.data, type).toEqual(examples[type]);
    }
  });

  it("lists exactly the seven actions the spec names", () => {
    expect([...ACTION_TYPES]).toEqual(["move_to", "pick_up", "drop", "give", "say", "use", "wait"]);
    expectTypeOf<(typeof ACTION_TYPES)[number]>().toEqualTypeOf<ActionType>();
  });

  it("rejects unknown action types", () => {
    for (const type of ["fly", "teleport", "attack", "move", "MOVE_TO", ""]) {
      expect(ActionSchema.safeParse({ type, to: "loc:chapel" }).success, type).toBe(false);
    }
    expect(ActionSchema.safeParse({}).success).toBe(false);
    expect(ActionSchema.safeParse(null).success).toBe(false);
    expect(ActionSchema.safeParse("move_to").success).toBe(false);
  });

  it("allows the optional fields to be left out", () => {
    expect(ActionSchema.safeParse({ type: "say", text: "Hi" }).success).toBe(true);
    expect(ActionSchema.safeParse({ type: "use", objectId: "obj:rope" }).success).toBe(true);
    expect(ActionSchema.safeParse({ type: "drop", objectId: "obj:rope" }).success).toBe(true);
    expect(ActionSchema.safeParse({ type: "wait", minutes: 5 }).success).toBe(true);
  });

  it("rejects missing required fields and extra fields", () => {
    expect(ActionSchema.safeParse({ type: "move_to" }).success).toBe(false);
    expect(ActionSchema.safeParse({ type: "give", objectId: "obj:rope" }).success).toBe(false);
    expect(ActionSchema.safeParse({ ...examples.move_to, speed: "fast" }).success).toBe(false);
  });

  it("rejects ids of the wrong kind", () => {
    expect(ActionSchema.safeParse({ type: "move_to", to: "obj:chapel" }).success).toBe(false);
    expect(ActionSchema.safeParse({ type: "pick_up", objectId: "npc:tom" }).success).toBe(false);
    expect(
      ActionSchema.safeParse({ type: "give", objectId: "obj:rope", to: "loc:square" }).success,
    ).toBe(false);
    expect(ActionSchema.safeParse({ type: "move_to", to: "chapel" }).success).toBe(false);
    expect(
      ActionSchema.safeParse({ type: "drop", objectId: "obj:rope", into: "loc:chapel" }).success,
    ).toBe(false);
  });

  it("rejects blank speech and bad wait lengths", () => {
    expect(ActionSchema.safeParse({ type: "say", text: "   " }).success).toBe(false);
    for (const minutes of [0, -5, 1.5, "10", null]) {
      expect(ActionSchema.safeParse({ type: "wait", minutes }).success, String(minutes)).toBe(
        false,
      );
    }
  });

  it("trims speech", () => {
    expect(ActionSchema.parse({ type: "say", text: "  Hi  " })).toEqual({
      type: "say",
      text: "Hi",
    });
  });
});

describe("Action", () => {
  it("narrows by type", () => {
    const action = ActionSchema.parse(examples.move_to);
    expectTypeOf<Extract<Action, { type: "move_to" }>["to"]>().toEqualTypeOf<LocationId>();
    expectTypeOf<Extract<Action, { type: "wait" }>["minutes"]>().toEqualTypeOf<number>();
    expect(name(action)).toBe("move_to");
  });

  it("is handled by an exhaustive switch", () => {
    for (const type of ACTION_TYPES) expect(name(ActionSchema.parse(examples[type]))).toBe(type);
  });
});

describe("ActionResult", () => {
  it("is either the new world with its events, or a rejection", () => {
    const world = starterWorld();
    const success: ActionResult = ok({ world, events: [] });
    const failure: ActionResult = err(reject("hands_full", {}));
    expect(success.ok && success.value.world).toBe(world);
    expect(!failure.ok && failure.error.code).toBe("hands_full");
  });
});
