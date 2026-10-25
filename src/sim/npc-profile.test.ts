import { describe, expect, expectTypeOf, it } from "vitest";
import type { LocationId, NpcId } from "@shared/ids";
import {
  BACKSTORY_MAX_CHARS,
  GOALS_MAX,
  NpcProfileSchema,
  RoutineEntrySchema,
  TRAITS_MAX,
  type NpcProfile,
} from "./npc-profile";

const mara = {
  id: "npc:mara",
  name: "Mara",
  age: 41,
  role: "Chapel keeper",
  traits: ["careful", "proud", "soft-spoken"],
  speechStyle: "Speaks quietly and chooses each word with care.",
  backstory: "Mara has kept the chapel for fifteen years.",
  homeId: "loc:cottage-mara",
  startingGoals: ["Keep the chapel tidy"],
};

const parse = (overrides: Record<string, unknown>) =>
  NpcProfileSchema.safeParse({ ...mara, ...overrides });

describe("NpcProfileSchema", () => {
  it("accepts a valid profile", () => {
    expect(NpcProfileSchema.safeParse(mara).data).toEqual(mara);
  });

  it("rejects an overlong backstory and accepts one at the limit", () => {
    expect(parse({ backstory: "x".repeat(BACKSTORY_MAX_CHARS + 1) }).success).toBe(false);
    expect(parse({ backstory: "x".repeat(BACKSTORY_MAX_CHARS) }).success).toBe(true);
    expect(BACKSTORY_MAX_CHARS).toBe(600);
  });

  it("accepts a look with an optional lowercase hex tint and refuses a bad one (238)", () => {
    expect(parse({ look: { modelKey: "villager-mara" } }).success).toBe(true);
    expect(parse({ look: { modelKey: "villager-mara", tint: "#a07bff" } }).success).toBe(true);
    expect(parse({ look: { modelKey: "villager-mara", tint: "red" } }).success).toBe(false);
    expect(parse({ look: { modelKey: "Villager Mara" } }).success).toBe(false);
    expect(parse({ look: { modelKey: "villager-mara", scale: 2 } }).success).toBe(false);
  });

  it("counts the backstory without surrounding spaces", () => {
    expect(parse({ backstory: ` ${"x".repeat(BACKSTORY_MAX_CHARS)} ` }).success).toBe(true);
  });

  it("rejects more than six traits and accepts six", () => {
    const traits = ["a", "b", "c", "d", "e", "f"];
    expect(TRAITS_MAX).toBe(6);
    expect(parse({ traits }).success).toBe(true);
    expect(parse({ traits: [...traits, "g"] }).success).toBe(false);
  });

  it("rejects a bad id, a non-location home, and bad ages", () => {
    expect(parse({ id: "mara" }).success).toBe(false);
    expect(parse({ id: "obj:mara" }).success).toBe(false);
    expect(parse({ homeId: "npc:mara" }).success).toBe(false);
    expect(parse({ age: 0 }).success).toBe(false);
    expect(parse({ age: 41.5 }).success).toBe(false);
  });

  it("rejects blank text and unknown keys such as secrets", () => {
    expect(parse({ name: " " }).success).toBe(false);
    expect(parse({ role: "" }).success).toBe(false);
    expect(parse({ traits: [""] }).success).toBe(false);
    expect(parse({ secrets: ["took the relic"] }).success).toBe(false);
  });

  it("accepts starting relationships with whole scores within -10–10 and a short note", () => {
    const fond = { trust: 3, affection: 5, note: "Drinks too much but means well" };
    expect(parse({ relationships: { "npc:tom": fond, player: fond } }).success).toBe(true);
    expect(parse({ relationships: { "npc:tom": { ...fond, trust: 11 } } }).success).toBe(false);
    expect(parse({ relationships: { "npc:tom": { ...fond, affection: 1.5 } } }).success).toBe(
      false,
    );
    expect(parse({ relationships: { "npc:tom": { trust: 1, affection: 1 } } }).success).toBe(false);
    expect(
      parse({ relationships: { "npc:tom": { ...fond, note: "x".repeat(121) } } }).success,
    ).toBe(false);
  });

  it("types ids and lists", () => {
    expectTypeOf<NpcProfile["id"]>().toEqualTypeOf<NpcId>();
    expectTypeOf<NpcProfile["homeId"]>().toEqualTypeOf<LocationId>();
    expectTypeOf<NpcProfile["traits"]>().toEqualTypeOf<string[]>();
  });
});

describe("goals and routine", () => {
  it("allows at most five starting goals", () => {
    expect(GOALS_MAX).toBe(5);
    expect(parse({ startingGoals: ["a", "b", "c", "d", "e"] }).success).toBe(true);
    expect(parse({ startingGoals: ["a", "b", "c", "d", "e", "f"] }).success).toBe(false);
  });

  it("accepts a routine of habits, and none at all", () => {
    expect(parse({ routine: [] }).success).toBe(true);
    expect(parse({}).success).toBe(true);
    expect(
      parse({
        routine: [
          { from: "dawn", hint: "usually fishing by now", activity: "fishing" },
          { from: "night", hint: "asleep" },
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects a habit with an unknown part of the day, a blank hint, or extra fields", () => {
    expect(RoutineEntrySchema.safeParse({ from: "noon", hint: "x" }).success).toBe(false);
    expect(RoutineEntrySchema.safeParse({ from: "dawn", hint: "  " }).success).toBe(false);
    expect(RoutineEntrySchema.safeParse({ from: "dawn", hint: "x", mood: "y" }).success).toBe(
      false,
    );
    expect(RoutineEntrySchema.safeParse({ from: "dawn", hint: "x", activity: "" }).success).toBe(
      false,
    );
  });
});

it("checks optional presentation-only voice pitches without requiring them in old profiles", () => {
  expect(parse({ voicePitch: 0.8 }).success).toBe(true);
  expect(parse({ voicePitch: 0.49 }).success).toBe(false);
  expect(parse({ voicePitch: 2.01 }).success).toBe(false);
  expect(parse({ voicePitch: Number.NaN }).success).toBe(false);
  expect(NpcProfileSchema.safeParse(mara).success).toBe(true);
});
