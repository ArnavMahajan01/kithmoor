import { describe, expect, it } from "vitest";
import { z } from "zod";
import { toJsonSchema } from "./schema";
import { TestDecisionSchema } from "./test-support";

describe("toJsonSchema", () => {
  it("converts a decision-shaped schema without errors", () => {
    const schema = toJsonSchema(TestDecisionSchema);
    expect(schema).toMatchObject({
      type: "object",
      additionalProperties: false,
      required: ["thought", "intent", "plan"],
      properties: {
        thought: { type: "string", maxLength: 200 },
        intent: { type: "string", maxLength: 80 },
        plan: {
          type: "array",
          maxItems: 5,
          items: { enum: ["move_to", "pick_up", "say", "wait"] },
        },
      },
    });
  });

  it("removes $schema and keeps descriptions", () => {
    const schema = toJsonSchema(z.object({ say: z.string().describe("What to say out loud") }));
    expect(schema).not.toHaveProperty("$schema");
    expect(schema).toMatchObject({ properties: { say: { description: "What to say out loud" } } });
  });

  it("describes the input side: a field with a default is optional for the model", () => {
    const schema = toJsonSchema(z.object({ mood: z.string().default("calm"), intent: z.string() }));
    expect(schema).toMatchObject({ required: ["intent"] });
  });

  it("inlines a schema that is used twice instead of using $ref", () => {
    const place = z.enum(["loc:square", "loc:chapel"]);
    const schema = toJsonSchema(z.object({ from: place, to: place }));
    expect(JSON.stringify(schema)).not.toContain("$ref");
    expect(schema).toMatchObject({ properties: { to: { enum: ["loc:square", "loc:chapel"] } } });
  });

  it("does not strip a property that is named like a stripped keyword", () => {
    const schema = toJsonSchema(z.object({ examples: z.string(), $id: z.string() }));
    expect(schema).toMatchObject({
      properties: { examples: { type: "string" }, $id: { type: "string" } },
    });
  });

  it("keeps enum values that look like keywords", () => {
    const schema = toJsonSchema(z.object({ kind: z.enum(["$ref", "examples"]) }));
    expect(schema).toMatchObject({ properties: { kind: { enum: ["$ref", "examples"] } } });
  });

  it("throws for things JSON Schema cannot express", () => {
    expect(() => toJsonSchema(z.object({ at: z.date() }))).toThrow();
    expect(() => toJsonSchema(z.object({ n: z.bigint() }))).toThrow();
    expect(() => toJsonSchema(z.object({ ids: z.set(z.string()) }))).toThrow();
  });

  it("sends the input side of a transform and leaves the check to parsing", () => {
    const schema = toJsonSchema(z.object({ n: z.string().transform((s) => s.length) }));
    expect(schema).toMatchObject({ properties: { n: { type: "string" } } });
  });

  it("throws for a recursive schema", () => {
    interface Tree {
      children: Tree[];
    }
    const tree: z.ZodType<Tree> = z.object({ children: z.lazy(() => z.array(tree)) });
    expect(() => toJsonSchema(tree)).toThrow();
  });

  it("returns the same object for the same schema (cached)", () => {
    expect(toJsonSchema(TestDecisionSchema)).toBe(toJsonSchema(TestDecisionSchema));
  });
});
