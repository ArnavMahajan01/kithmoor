import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseModelOutput } from "./parse";
import { GOOD_DECISION, TestDecisionSchema, expectErr, expectOk } from "./test-support";

const json = JSON.stringify(GOOD_DECISION);

describe("parseModelOutput", () => {
  it("parses plain JSON", () => {
    expect(expectOk(parseModelOutput(json, TestDecisionSchema))).toEqual(GOOD_DECISION);
  });

  it("parses JSON inside a code fence", () => {
    const fenced = "```json\n" + JSON.stringify(GOOD_DECISION, null, 2) + "\n```";
    expect(expectOk(parseModelOutput(fenced, TestDecisionSchema))).toEqual(GOOD_DECISION);
  });

  it("skips chatter before the object", () => {
    const text = `Sure! Here is what Mara does:\n${json}`;
    expect(expectOk(parseModelOutput(text, TestDecisionSchema))).toEqual(GOOD_DECISION);
  });

  it("ignores trailing text after the object", () => {
    const text = `${json}\n\nLet me know if you need anything else {really}.`;
    expect(expectOk(parseModelOutput(text, TestDecisionSchema))).toEqual(GOOD_DECISION);
  });

  it("handles braces and quotes inside strings", () => {
    const schema = z.object({ say: z.string() });
    const text = 'ok {"say": "she said \\"hi {friend}\\" and left"} done';
    expect(expectOk(parseModelOutput(text, schema))).toEqual({
      say: 'she said "hi {friend}" and left',
    });
  });

  it("ignores a thinking block that contains braces", () => {
    const text = `<think>maybe {"intent": "no"} hmm</think>${json}`;
    expect(expectOk(parseModelOutput(text, TestDecisionSchema))).toEqual(GOOD_DECISION);
  });

  it("applies schema defaults and transforms", () => {
    const schema = z.object({
      n: z.number().default(7),
      s: z.string().transform((s) => s.toUpperCase()),
    });
    expect(expectOk(parseModelOutput('{"s":"a"}', schema))).toEqual({ n: 7, s: "A" });
  });

  it("explains a reply with no object", () => {
    expect(expectErr(parseModelOutput("I cannot do that.", TestDecisionSchema))).toBe(
      "The reply contains no JSON object.",
    );
  });

  it("explains a reply that is cut off", () => {
    expect(expectErr(parseModelOutput('{"thought": "hm", "intent": "ba', TestDecisionSchema))).toBe(
      "The reply ends before its JSON object is closed.",
    );
  });

  it("explains JSON that does not parse", () => {
    const error = expectErr(parseModelOutput("{thought: 'hm'}", TestDecisionSchema));
    expect(error).toMatch(/^The reply is not valid JSON \(/);
  });

  it("explains a schema mismatch with field names", () => {
    const bad = JSON.stringify({ thought: "x", intent: 5, plan: ["fly"] });
    const error = expectErr(parseModelOutput(bad, TestDecisionSchema));
    expect(error).toMatch(/^The JSON does not match the required format: /);
    expect(error).toContain("intent");
    expect(error).toContain("plan.0");
    expect(error.split("\n")).toHaveLength(1);
  });

  it("limits how many problems it lists", () => {
    const schema = z.object({
      a: z.number(),
      b: z.number(),
      c: z.number(),
      d: z.number(),
      e: z.number(),
    });
    const error = expectErr(parseModelOutput("{}", schema));
    expect(error).toContain("and 2 more");
  });

  it("reports a missing field at the root path", () => {
    const error = expectErr(parseModelOutput("{}", TestDecisionSchema));
    expect(error).toContain("thought");
  });
});
