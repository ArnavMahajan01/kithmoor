import { describe, expect, it } from "vitest";
import {
  abortError,
  brainError,
  BrainErrorSchema,
  BRAIN_ERROR_KINDS,
  describeBrainError,
  messageOf,
} from "./errors";

describe("brainError", () => {
  it("builds a plain object and leaves out extras that were not given", () => {
    expect(brainError("timeout", "slow")).toEqual({ kind: "timeout", message: "slow" });
    expect(brainError("http", "bad", { status: 500 })).toEqual({
      kind: "http",
      message: "bad",
      status: 500,
    });
    expect(brainError("invalid_output", "no", { raw: "text" })).toEqual({
      kind: "invalid_output",
      message: "no",
      raw: "text",
    });
  });

  it("is plain JSON and passes its own schema", () => {
    const error = brainError("http", "bad", { status: 503 });
    expect(BrainErrorSchema.parse(JSON.parse(JSON.stringify(error)))).toEqual(error);
  });

  it("rejects unknown kinds and extra fields in the schema", () => {
    expect(BrainErrorSchema.safeParse({ kind: "nope", message: "x" }).success).toBe(false);
    expect(BrainErrorSchema.safeParse({ kind: "http", message: "x", extra: 1 }).success).toBe(
      false,
    );
  });

  it("has a short readable one-line form", () => {
    expect(describeBrainError(brainError("timeout", "no reply in 20 ms"))).toBe(
      "timeout: no reply in 20 ms",
    );
    expect(BRAIN_ERROR_KINDS).toContain("replay_mismatch");
  });
});

describe("abortError", () => {
  it("is a timeout when the signal came from AbortSignal.timeout", async () => {
    const signal = AbortSignal.timeout(1);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(abortError(signal).kind).toBe("timeout");
  });

  it("is aborted when the caller cancelled, with or without a reason", () => {
    const plain = new AbortController();
    plain.abort();
    expect(abortError(plain.signal).kind).toBe("aborted");

    const withReason = new AbortController();
    withReason.abort("player left");
    expect(abortError(withReason.signal).kind).toBe("aborted");
  });

  it("keeps the timeout kind through AbortSignal.any", async () => {
    const caller = new AbortController();
    const combined = AbortSignal.any([caller.signal, AbortSignal.timeout(1)]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(abortError(combined).kind).toBe("timeout");
  });
});

describe("messageOf", () => {
  it("reads errors and other thrown values, and shortens long ones", () => {
    expect(messageOf(new Error("boom"))).toBe("boom");
    expect(messageOf("plain")).toBe("plain");
    expect(messageOf(new Error("x".repeat(500))).length).toBeLessThan(250);
  });
});
