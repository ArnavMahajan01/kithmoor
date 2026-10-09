import { describe, expect, it } from "vitest";
import {
  isKnownProperty,
  PROPERTY_NAMES,
  PROPERTY_VOCABULARY,
  propertyKind,
  type PropertyName,
} from "./properties";

describe("property vocabulary", () => {
  it("has the starting flags and numbers, each with a one-line meaning", () => {
    const flags = PROPERTY_VOCABULARY.filter((p) => p.kind === "flag").map((p) => p.name);
    const numbers = PROPERTY_VOCABULARY.filter((p) => p.kind === "number").map((p) => p.name);
    expect(flags).toEqual([
      "wet",
      "lit",
      "broken",
      "open",
      "locked",
      "hidden",
      "edible",
      "heavy",
      "tieable",
      "flammable",
      "sharp",
      "dirty",
    ]);
    expect(numbers).toEqual(["length_m", "uses_left", "value"]);
    for (const { name, meaning } of PROPERTY_VOCABULARY) {
      expect(meaning, name).toMatch(/^[^\n]+$/);
    }
  });

  it("has no duplicate names", () => {
    expect(new Set(PROPERTY_NAMES).size).toBe(PROPERTY_NAMES.length);
  });

  it("recognizes known names and rejects unknown ones", () => {
    expect(isKnownProperty("wet")).toBe(true);
    expect(isKnownProperty("length_m")).toBe(true);
    expect(isKnownProperty("shiny")).toBe(false);
    expect(isKnownProperty("Wet")).toBe(false);
    expect(isKnownProperty("toString")).toBe(false);
  });

  it("rejects unknown names at compile time", () => {
    const known: PropertyName = "locked";
    // @ts-expect-error "shiny" is not in the vocabulary
    const unknown: PropertyName = "shiny";
    expect([known, unknown]).toHaveLength(2);
  });

  it("reports each property's kind", () => {
    expect(propertyKind("wet")).toBe("flag");
    expect(propertyKind("value")).toBe("number");
  });
});
