import { describe, expect, expectTypeOf, it } from "vitest";
import { toJsonSchema } from "@brain/schema";
import { PROPERTY_NAMES } from "@sim/properties";
import {
  MAX_PROPERTY_CHANGES,
  MAX_VERDICT_STEPS,
  PropertyChangeSchema,
  RefereeVerdictSchema,
  type PropertyChange,
  type RefereeVerdict,
} from "./schema";

const good = {
  possible: true,
  reason: "The river is shallow enough to wade into.",
  steps: [{ type: "move_to", place: "the river" }],
  propertyChanges: [{ object: "basket", property: "wet", value: true }],
  narration: "Mara wades in, and the water soaks her basket.",
};
const parse = (overrides: Record<string, unknown>) =>
  RefereeVerdictSchema.safeParse({ ...good, ...overrides });

describe("RefereeVerdictSchema", () => {
  it("accepts a possible verdict with steps and a property change", () => {
    expect(RefereeVerdictSchema.safeParse(good).data).toEqual(good);
  });

  it("accepts an impossible verdict with nothing else", () => {
    const no = {
      possible: false,
      reason: "People cannot fly.",
      steps: [],
      propertyChanges: [],
      narration: "",
    };
    expect(RefereeVerdictSchema.safeParse(no).data).toEqual(no);
  });

  it("rejects a property name that is not in the vocabulary", () => {
    const result = parse({
      propertyChanges: [{ object: "basket", property: "soggy", value: true }],
    });
    expect(result.success).toBe(false);
  });

  it("accepts every property in the vocabulary, with a value of the right kind", () => {
    for (const property of PROPERTY_NAMES) {
      const value = ["length_m", "uses_left", "value"].includes(property) ? 3 : true;
      expect(PropertyChangeSchema.safeParse({ object: "rope", property, value }).success).toBe(
        true,
      );
    }
  });

  it("rejects a value of the wrong kind for the property", () => {
    expect(
      PropertyChangeSchema.safeParse({ object: "rope", property: "wet", value: 3 }).success,
    ).toBe(false);
    expect(
      PropertyChangeSchema.safeParse({ object: "rope", property: "length_m", value: true }).success,
    ).toBe(false);
    expect(
      PropertyChangeSchema.safeParse({ object: "rope", property: "value", value: "ten" }).success,
    ).toBe(false);
  });

  it("limits the reason and the narration to 160 characters", () => {
    expect(parse({ reason: "x".repeat(160) }).success).toBe(true);
    expect(parse({ reason: "x".repeat(161) }).success).toBe(false);
    expect(parse({ narration: "x".repeat(160) }).success).toBe(true);
    expect(parse({ narration: "x".repeat(161) }).success).toBe(false);
  });

  it("needs a reason but allows an empty narration", () => {
    expect(parse({ reason: "  " }).success).toBe(false);
    expect(parse({ narration: "" }).success).toBe(true);
  });

  it("allows at most three steps and three property changes", () => {
    const step = { type: "wait", minutes: 5 };
    const change = { object: "basket", property: "wet", value: true };
    expect(MAX_VERDICT_STEPS).toBe(3);
    expect(MAX_PROPERTY_CHANGES).toBe(3);
    expect(parse({ steps: Array.from({ length: 3 }, () => step) }).success).toBe(true);
    expect(parse({ steps: Array.from({ length: 4 }, () => step) }).success).toBe(false);
    expect(parse({ propertyChanges: Array.from({ length: 3 }, () => change) }).success).toBe(true);
    expect(parse({ propertyChanges: Array.from({ length: 4 }, () => change) }).success).toBe(false);
  });

  it("checks steps with the same schema a decision's plan uses", () => {
    expect(parse({ steps: [{ type: "fly", where: "up" }] }).success).toBe(false);
  });

  it("needs every field and rejects unknown ones", () => {
    const missing: Record<string, unknown> = { ...good };
    delete missing["narration"];
    expect(RefereeVerdictSchema.safeParse(missing).success).toBe(false);
    expect(parse({ mood: "happy" }).success).toBe(false);
  });

  it("converts to a JSON Schema whose property field lists exactly the vocabulary", () => {
    const schema = toJsonSchema(RefereeVerdictSchema);
    const text = JSON.stringify(schema);
    expect(schema).toMatchObject({ type: "object", additionalProperties: false });
    for (const name of PROPERTY_NAMES) expect(text).toContain(`"${name}"`);
    expect(text).not.toContain("$ref");
  });

  it("exports its inferred types", () => {
    expectTypeOf<RefereeVerdict["possible"]>().toEqualTypeOf<boolean>();
    expectTypeOf<PropertyChange["value"]>().toEqualTypeOf<boolean | number>();
  });
});
