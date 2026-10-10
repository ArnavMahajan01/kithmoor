import { describe, expect, it } from "vitest";
import { err, ok } from "@shared/result";
import {
  createAdapterBrain,
  DEFAULT_MAX_TOKENS,
  DEFAULT_TEMPERATURE,
  MAX_ATTEMPTS,
  retryInstruction,
  type Completer,
  type CompletionCall,
} from "./adapter-base";
import { brainError } from "./errors";
import { combineSignals } from "./timeouts";
import { GOOD_DECISION, TestDecisionSchema, expectErr, expectOk } from "./test-support";
import type { ThinkRequest } from "./types";
import { z } from "zod";

const request: ThinkRequest<typeof GOOD_DECISION> = {
  purpose: "decision",
  system: "You are Mara.",
  messages: [{ role: "user", content: "What now?" }],
  schema: TestDecisionSchema,
  priority: "near",
};

const text = (value: unknown, tokens = { prompt: 10, completion: 5 }) =>
  ok({ text: typeof value === "string" ? value : JSON.stringify(value), tokens, model: "m" });

/** A completer that answers with the given texts in order and remembers what it was asked. */
function scripted(
  ...replies: (ReturnType<typeof text> | ReturnType<typeof err<ReturnType<typeof brainError>>>)[]
) {
  const calls: CompletionCall[] = [];
  const completer: Completer = (call) => {
    calls.push(call);
    const reply = replies[calls.length - 1];
    return Promise.resolve(reply ?? err(brainError("config", "ran out of replies")));
  };
  return { completer, calls };
}

describe("createAdapterBrain", () => {
  it("returns the validated value with raw text, tokens, model, and one attempt", async () => {
    const { completer } = scripted(text(GOOD_DECISION));
    let clock = 100;
    const brain = createAdapterBrain(completer, { now: () => (clock += 50) });
    const result = expectOk(await brain.think(request));
    expect(result).toEqual({
      value: GOOD_DECISION,
      raw: JSON.stringify(GOOD_DECISION),
      latencyMs: 50,
      tokens: { prompt: 10, completion: 5 },
      model: "m",
      attempts: 1,
    });
  });

  it("builds the messages: system first, then the conversation", async () => {
    const { completer, calls } = scripted(text(GOOD_DECISION));
    await createAdapterBrain(completer).think(request);
    expect(calls[0]?.messages).toEqual([
      { role: "system", content: "You are Mara." },
      { role: "user", content: "What now?" },
    ]);
    expect(calls[0]?.purpose).toBe("decision");
  });

  it("sends the JSON schema and the default temperature and token limit", async () => {
    const { completer, calls } = scripted(text(GOOD_DECISION));
    await createAdapterBrain(completer).think(request);
    expect(calls[0]?.jsonSchema).toMatchObject({
      type: "object",
      required: ["thought", "intent", "plan"],
    });
    expect(calls[0]?.temperature).toBe(DEFAULT_TEMPERATURE);
    expect(calls[0]?.maxTokens).toBe(DEFAULT_MAX_TOKENS);
  });

  it("uses the temperature and token limit the caller asked for", async () => {
    const { completer, calls } = scripted(text(GOOD_DECISION));
    await createAdapterBrain(completer).think({ ...request, temperature: 0, maxTokens: 64 });
    expect(calls[0]?.temperature).toBe(0);
    expect(calls[0]?.maxTokens).toBe(64);
  });

  it("accepts a reply wrapped in a code fence", async () => {
    const { completer } = scripted(text("```json\n" + JSON.stringify(GOOD_DECISION) + "\n```"));
    const result = expectOk(await createAdapterBrain(completer).think(request));
    expect(result.value).toEqual(GOOD_DECISION);
    expect(result.attempts).toBe(1);
  });

  describe("retry once", () => {
    it("retries with the bad reply and a correction, and succeeds on the second reply", async () => {
      const { completer, calls } = scripted(
        text("I think she should bake", { prompt: 10, completion: 6 }),
        text(GOOD_DECISION, { prompt: 30, completion: 5 }),
      );
      const result = expectOk(await createAdapterBrain(completer).think(request));

      expect(result.value).toEqual(GOOD_DECISION);
      expect(result.attempts).toBe(2);
      expect(result.raw).toBe(JSON.stringify(GOOD_DECISION));
      expect(result.tokens).toEqual({ prompt: 40, completion: 11 });

      expect(calls).toHaveLength(2);
      expect(calls[1]?.messages).toEqual([
        { role: "system", content: "You are Mara." },
        { role: "user", content: "What now?" },
        { role: "assistant", content: "I think she should bake" },
        { role: "user", content: retryInstruction("The reply contains no JSON object.") },
      ]);
      expect(calls[1]?.messages.at(-1)?.content).toBe(
        "The reply contains no JSON object. Reply with valid JSON only.",
      );
    });

    it("returns invalid_output after a second bad reply, with the raw text, and never tries a third", async () => {
      const { completer, calls } = scripted(
        text('{"thought": "x"}'),
        text('{"thought": "y", "intent": 4}'),
        text(GOOD_DECISION),
      );
      const error = expectErr(await createAdapterBrain(completer).think(request));
      expect(error.kind).toBe("invalid_output");
      expect(error.raw).toBe('{"thought": "y", "intent": 4}');
      expect(error.message).toContain("intent");
      expect(calls).toHaveLength(MAX_ATTEMPTS);
      expect(MAX_ATTEMPTS).toBe(2);
    });

    it("does not repeat a very long bad reply in full", async () => {
      const { completer, calls } = scripted(text("x".repeat(5000)), text(GOOD_DECISION));
      await createAdapterBrain(completer).think(request);
      const echoed = calls[1]?.messages.find((m) => m.role === "assistant")?.content ?? "";
      expect(echoed.length).toBeLessThanOrEqual(600);
    });

    it("does not retry a failed call (network, http, timeout)", async () => {
      for (const kind of ["network", "http", "timeout"] as const) {
        const { completer, calls } = scripted(err(brainError(kind, "down")), text(GOOD_DECISION));
        const error = expectErr(await createAdapterBrain(completer).think(request));
        expect(error.kind).toBe(kind);
        expect(calls).toHaveLength(1);
      }
    });

    it("returns the error if the retry call itself fails", async () => {
      const { completer } = scripted(text("nope"), err(brainError("network", "dropped")));
      expect(expectErr(await createAdapterBrain(completer).think(request)).kind).toBe("network");
    });
  });

  describe("timeouts and cancelling", () => {
    it("gives each attempt a signal that times out at the priority's limit", async () => {
      const completer: Completer = (call) =>
        new Promise((resolve) => {
          call.signal.addEventListener("abort", () => resolve(err(brainError("timeout", "slow"))), {
            once: true,
          });
        });
      const brain = createAdapterBrain(completer, { timeoutsMs: { near: 15 } });
      const started = Date.now();
      const error = expectErr(await brain.think(request));
      expect(error.kind).toBe("timeout");
      expect(Date.now() - started).toBeLessThan(2000);
    });

    it("uses a separate timeout per priority", async () => {
      let seen: AbortSignal | undefined;
      const completer: Completer = (call) => {
        seen = call.signal;
        return Promise.resolve(text(GOOD_DECISION));
      };
      const brain = createAdapterBrain(completer, {
        timeoutsMs: { player: 5, background: 60_000 },
      });
      await brain.think({ ...request, priority: "background" });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(seen?.aborted).toBe(false);
      await brain.think({ ...request, priority: "player" });
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(seen?.aborted).toBe(true);
    });

    it("passes the caller's cancel through to the completer", async () => {
      const controller = new AbortController();
      let seen: AbortSignal | undefined;
      const completer: Completer = (call) => {
        seen = call.signal;
        return Promise.resolve(text(GOOD_DECISION));
      };
      await createAdapterBrain(completer).think({ ...request, signal: controller.signal });
      expect(seen?.aborted).toBe(false);
      controller.abort();
      expect(seen?.aborted).toBe(true);
    });

    it("returns aborted at once, without calling the model, if already cancelled", async () => {
      const controller = new AbortController();
      controller.abort();
      const { completer, calls } = scripted(text(GOOD_DECISION));
      const error = expectErr(
        await createAdapterBrain(completer).think({ ...request, signal: controller.signal }),
      );
      expect(error.kind).toBe("aborted");
      expect(calls).toHaveLength(0);
    });

    it("works with the real combineSignals for a stubbed slow call", async () => {
      const slow: Completer = (call) =>
        new Promise((resolve) => {
          call.signal.addEventListener(
            "abort",
            () =>
              resolve(
                err(
                  call.signal.reason instanceof Error && call.signal.reason.name === "TimeoutError"
                    ? brainError("timeout", "t")
                    : brainError("aborted", "a"),
                ),
              ),
            { once: true },
          );
        });
      const brain = createAdapterBrain(slow, { timeoutsMs: { far: 10 } });
      expect(expectErr(await brain.think({ ...request, priority: "far" })).kind).toBe("timeout");
      expect(combineSignals(undefined, 1)).toBeInstanceOf(AbortSignal);
    });
  });

  it("returns a config error, not an exception, for a schema a model cannot take", async () => {
    const { completer, calls } = scripted(text({}));
    const bad = { ...request, schema: z.object({ at: z.date() }) } as ThinkRequest<{ at: Date }>;
    const error = expectErr(await createAdapterBrain(completer).think(bad));
    expect(error.kind).toBe("config");
    expect(error.message).toContain("decision");
    expect(calls).toHaveLength(0);
  });
});
