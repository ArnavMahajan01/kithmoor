import { describe, expect, it } from "vitest";
import { brainError } from "../errors";
import { GOOD_DECISION, TestDecisionSchema, expectErr, expectOk } from "../test-support";
import type { ThinkRequest } from "../types";
import { createMockBrain, mockFailure, mockRaw, MOCK_MODEL } from "./mock";

const ask = (purpose = "decision"): ThinkRequest<typeof GOOD_DECISION> => ({
  purpose,
  system: "You are Mara.",
  messages: [{ role: "user", content: "What now?" }],
  schema: TestDecisionSchema,
  priority: "near",
});

const second = { ...GOOD_DECISION, intent: "sleep" };

describe("createMockBrain with a script", () => {
  it("scripts a sequence of decisions, one per call", async () => {
    const brain = createMockBrain({ decision: [GOOD_DECISION, second] });
    expect(expectOk(await brain.think(ask())).value).toEqual(GOOD_DECISION);
    expect(brain.remaining("decision")).toBe(1);
    expect(expectOk(await brain.think(ask())).value).toEqual(second);
    expect(brain.remaining("decision")).toBe(0);
  });

  it("keeps a separate queue per purpose", async () => {
    const brain = createMockBrain({
      decision: [GOOD_DECISION],
      other: [{ thought: "t", intent: "i", plan: [] }],
    });
    expect(expectOk(await brain.think(ask("other"))).value.intent).toBe("i");
    expect(expectOk(await brain.think(ask("decision"))).value.intent).toBe("bake");
  });

  it("returns a config error when nothing is left for a purpose", async () => {
    const brain = createMockBrain({ decision: [GOOD_DECISION] });
    await brain.think(ask());
    const error = expectErr(await brain.think(ask()));
    expect(error.kind).toBe("config");
    expect(error.message).toContain("decision");
    expect(expectErr(await brain.think(ask("unknown"))).kind).toBe("config");
  });

  it("does not use up the caller's script array", async () => {
    const replies = [GOOD_DECISION];
    const brain = createMockBrain({ decision: replies });
    await brain.think(ask());
    expect(replies).toHaveLength(1);
  });

  it("reports itself as the mock model, with estimated tokens, and no network", async () => {
    const brain = createMockBrain({ decision: [GOOD_DECISION] });
    const result = expectOk(await brain.think(ask()));
    expect(result.model).toBe(MOCK_MODEL);
    expect(result.tokens.prompt).toBeGreaterThan(0);
    expect(result.tokens.completion).toBeGreaterThan(0);
    expect(result.raw).toBe(JSON.stringify(GOOD_DECISION));
  });

  it("validates replies against the request's schema, like a real adapter", async () => {
    const brain = createMockBrain({ decision: [{ nonsense: true }, { nonsense: true }] });
    const error = expectErr(await brain.think(ask()));
    expect(error.kind).toBe("invalid_output");
  });

  it("simulates bad output followed by good output: the retry fixes it", async () => {
    const brain = createMockBrain({ decision: [mockRaw("Sure, she should bake!"), GOOD_DECISION] });
    const result = expectOk(await brain.think(ask()));
    expect(result.attempts).toBe(2);
    expect(result.value).toEqual(GOOD_DECISION);
    expect(brain.calls).toHaveLength(2);
    expect(brain.calls[1]?.messages.at(-1)?.content).toContain("Reply with valid JSON only.");
  });

  it("fails after two bad replies in a row", async () => {
    const brain = createMockBrain({
      decision: [mockRaw("no"), mockRaw("still no"), GOOD_DECISION],
    });
    expect(expectErr(await brain.think(ask())).kind).toBe("invalid_output");
    expect(brain.remaining("decision")).toBe(1);
  });

  it("can script a failed call", async () => {
    const brain = createMockBrain({ decision: [mockFailure(brainError("timeout", "slow"))] });
    expect(expectErr(await brain.think(ask())).kind).toBe("timeout");
  });

  it("records every model call, including the system message", async () => {
    const brain = createMockBrain({ decision: [GOOD_DECISION] });
    await brain.think(ask());
    expect(brain.calls).toEqual([
      {
        purpose: "decision",
        messages: [
          { role: "system", content: "You are Mara." },
          { role: "user", content: "What now?" },
        ],
      },
    ]);
  });
});

describe("createMockBrain with a handler", () => {
  it("answers each call by asking the handler", async () => {
    const brain = createMockBrain((call) => ({ ...GOOD_DECISION, intent: call.purpose }));
    expect(expectOk(await brain.think(ask("walk"))).value.intent).toBe("walk");
    expect(expectOk(await brain.think(ask("talk"))).value.intent).toBe("talk");
  });

  it("treats undefined from the handler as no reply", async () => {
    const brain = createMockBrain(() => undefined);
    expect(expectErr(await brain.think(ask())).kind).toBe("config");
  });
});

describe("determinism", () => {
  it("gives identical results for identical scripts", async () => {
    const run = async () => {
      const brain = createMockBrain({ decision: [GOOD_DECISION, second] }, { now: () => 0 });
      return [await brain.think(ask()), await brain.think(ask())];
    };
    expect(await run()).toEqual(await run());
  });
});
