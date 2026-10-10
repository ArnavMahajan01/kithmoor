import { describe, expect, expectTypeOf, it } from "vitest";
import { toJsonSchema } from "@brain/schema";
import { DecisionSchema, ProposedStepSchema, type Decision, type ProposedStep } from "./schema";

const good = { thought: "Bread is rising.", intent: "bake", say: null, plan: [] };
const parse = (overrides: Record<string, unknown>) =>
  DecisionSchema.safeParse({ ...good, ...overrides });

describe("DecisionSchema", () => {
  it("accepts a decision with a thought, an intent, no speech, and no plan", () => {
    expect(DecisionSchema.safeParse(good).data).toEqual(good);
  });

  it("accepts something to say and a plan of names", () => {
    const decision = {
      ...good,
      say: "Good morning, Tom.",
      plan: [
        { type: "move_to", place: "the chapel" },
        { type: "pick_up", object: "rope" },
      ],
    };
    expect(DecisionSchema.safeParse(decision).data).toEqual(decision);
  });

  it("limits the thought and the intent to 200 characters and the speech to 280", () => {
    expect(parse({ thought: "x".repeat(200) }).success).toBe(true);
    expect(parse({ thought: "x".repeat(201) }).success).toBe(false);
    expect(parse({ intent: "x".repeat(200) }).success).toBe(true);
    expect(parse({ intent: "x".repeat(201) }).success).toBe(false);
    expect(parse({ say: "x".repeat(280) }).success).toBe(true);
    expect(parse({ say: "x".repeat(281) }).success).toBe(false);
  });

  it("needs a thought and an intent that are not blank", () => {
    expect(parse({ thought: "" }).success).toBe(false);
    expect(parse({ thought: "   " }).success).toBe(false);
    expect(parse({ intent: "" }).success).toBe(false);
  });

  it("needs say to be present: text or null, not missing", () => {
    const withoutSay: Record<string, unknown> = { ...good };
    delete withoutSay["say"];
    expect(DecisionSchema.safeParse(withoutSay).success).toBe(false);
    expect(parse({ say: 5 }).success).toBe(false);
  });

  it("allows at most five steps", () => {
    const step = { type: "wait", minutes: 10 };
    expect(parse({ plan: Array.from({ length: 5 }, () => step) }).success).toBe(true);
    expect(parse({ plan: Array.from({ length: 6 }, () => step) }).success).toBe(false);
  });

  it("rejects unknown fields", () => {
    expect(parse({ mood: "happy" }).success).toBe(false);
  });

  it("exports its inferred type", () => {
    expectTypeOf<Decision["say"]>().toEqualTypeOf<string | null>();
    expectTypeOf<Decision["plan"]>().toEqualTypeOf<ProposedStep[]>();
  });
});

describe("ProposedStepSchema", () => {
  it("has one shape per action primitive, written with names", () => {
    const steps: unknown[] = [
      { type: "move_to", place: "The Chapel" },
      { type: "pick_up", object: "rope" },
      { type: "drop", object: "rope" },
      { type: "drop", object: "rope", into: "basket" },
      { type: "give", object: "bread", to: "Tom" },
      { type: "say", text: "Hello." },
      { type: "say", text: "Hello.", to: "Tom" },
      { type: "use", object: "bucket" },
      { type: "use", object: "bucket", on: "the well" },
      { type: "wait", minutes: 30 },
      { type: "wait", minutes: 30, activity: "fishing" },
    ];
    for (const step of steps)
      expect(ProposedStepSchema.safeParse(step).success, JSON.stringify(step)).toBe(true);
  });

  it("rejects ids-style fields, missing names, unknown types, and bad minutes", () => {
    for (const step of [
      { type: "move_to" },
      { type: "move_to", to: "loc:chapel" },
      { type: "pick_up", objectId: "obj:rope" },
      { type: "give", object: "bread" },
      { type: "fly", place: "moon" },
      { type: "wait", minutes: 0 },
      { type: "wait", minutes: 241 },
      { type: "wait", minutes: 2.5 },
      { type: "say", text: "" },
      { type: "move_to", place: "x".repeat(61) },
    ]) {
      expect(ProposedStepSchema.safeParse(step).success, JSON.stringify(step)).toBe(false);
    }
  });
});

describe("the decision schema as JSON Schema", () => {
  it("converts without errors and keeps the limits", () => {
    const schema = toJsonSchema(DecisionSchema);
    expect(schema).toMatchObject({
      type: "object",
      additionalProperties: false,
      required: ["thought", "intent", "say", "plan"],
      properties: {
        thought: { type: "string", maxLength: 200 },
        intent: { type: "string", maxLength: 200 },
        plan: { type: "array", maxItems: 5 },
      },
    });
    expect(JSON.stringify(schema)).not.toContain("$ref");
  });

  it("describes all seven step types", () => {
    const text = JSON.stringify(toJsonSchema(DecisionSchema));
    for (const type of ["move_to", "pick_up", "drop", "give", "say", "use", "wait"]) {
      expect(text, type).toContain(`"const":"${type}"`);
    }
  });
});
