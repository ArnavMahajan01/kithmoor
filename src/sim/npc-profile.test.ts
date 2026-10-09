import { describe, expect, expectTypeOf, it } from "vitest";
import type { LocationId, NpcId } from "@shared/ids";
import { BACKSTORY_MAX_CHARS, NpcProfileSchema, TRAITS_MAX, type NpcProfile } from "./npc-profile";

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

  it("rejects blank text and unknown keys such as secrets and relationships", () => {
    expect(parse({ name: " " }).success).toBe(false);
    expect(parse({ role: "" }).success).toBe(false);
    expect(parse({ traits: [""] }).success).toBe(false);
    expect(parse({ secrets: ["took the relic"] }).success).toBe(false);
    expect(parse({ relationships: {} }).success).toBe(false);
  });

  it("types ids and lists", () => {
    expectTypeOf<NpcProfile["id"]>().toEqualTypeOf<NpcId>();
    expectTypeOf<NpcProfile["homeId"]>().toEqualTypeOf<LocationId>();
    expectTypeOf<NpcProfile["traits"]>().toEqualTypeOf<string[]>();
  });
});
