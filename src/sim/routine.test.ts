import { describe, expect, it } from "vitest";
import { TIME_OF_DAY_ORDER, TimeOfDaySchema, type TimeOfDay } from "./clock";
import type { NpcProfile } from "./npc-profile";
import { currentRoutine } from "./routine";

const routine: NpcProfile["routine"] = [
  { from: "midday", hint: "selling fish" },
  { from: "dawn", hint: "fishing", activity: "fishing" },
  { from: "night", hint: "asleep", activity: "sleeping" },
];

describe("currentRoutine", () => {
  it("gives the entry whose phase has most recently begun, whatever order they are listed in", () => {
    const hint = (phase: TimeOfDay) => currentRoutine({ routine }, phase)?.hint;
    expect(hint("dawn")).toBe("fishing");
    expect(hint("morning")).toBe("fishing");
    expect(hint("midday")).toBe("selling fish");
    expect(hint("afternoon")).toBe("selling fish");
    expect(hint("evening")).toBe("selling fish");
    expect(hint("night")).toBe("asleep");
  });

  it("carries the night over into the early part of the next day", () => {
    const lateStart: NpcProfile["routine"] = [
      { from: "morning", hint: "working" },
      { from: "night", hint: "asleep" },
    ];
    expect(currentRoutine({ routine: lateStart }, "dawn")?.hint).toBe("asleep");
  });

  it("is null for a villager with no routine", () => {
    expect(currentRoutine({ routine: [] }, "dawn")).toBeNull();
    expect(currentRoutine({}, "dawn")).toBeNull();
  });

  it("returns the entry itself, including its activity", () => {
    expect(currentRoutine({ routine }, "dawn")).toEqual({
      from: "dawn",
      hint: "fishing",
      activity: "fishing",
    });
  });

  it("does not change the routine", () => {
    const copy = structuredClone(routine);
    currentRoutine({ routine }, "evening");
    expect(routine).toEqual(copy);
  });
});

describe("TimeOfDaySchema", () => {
  it("lists the phases in the order a day runs through them", () => {
    expect([...TIME_OF_DAY_ORDER]).toEqual([
      "dawn",
      "morning",
      "midday",
      "afternoon",
      "evening",
      "night",
    ]);
    expect(TimeOfDaySchema.safeParse("dawn").success).toBe(true);
    expect(TimeOfDaySchema.safeParse("noon").success).toBe(false);
  });
});
