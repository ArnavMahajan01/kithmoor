import { describe, expect, it } from "vitest";
import { abortError } from "./errors";
import { combineSignals, DEFAULT_TIMEOUT_MS, resolveTimeoutMs } from "./timeouts";

describe("resolveTimeoutMs", () => {
  it("defaults to 20 seconds for every priority", () => {
    for (const priority of ["player", "near", "far", "background"] as const) {
      expect(resolveTimeoutMs(priority)).toBe(20_000);
    }
    expect(DEFAULT_TIMEOUT_MS).toBe(20_000);
  });

  it("uses an override for just that priority", () => {
    expect(resolveTimeoutMs("player", { player: 5000 })).toBe(5000);
    expect(resolveTimeoutMs("far", { player: 5000 })).toBe(20_000);
  });

  it("rejects a timeout that is not a positive whole number", () => {
    expect(() => resolveTimeoutMs("near", { near: 0 })).toThrow(RangeError);
    expect(() => resolveTimeoutMs("near", { near: 1.5 })).toThrow(RangeError);
  });
});

describe("combineSignals", () => {
  it("aborts with a timeout when time runs out", async () => {
    const signal = combineSignals(undefined, 5);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(signal.aborted).toBe(true);
    expect(abortError(signal).kind).toBe("timeout");
  });

  it("aborts at once when the caller cancels, and says so", () => {
    const caller = new AbortController();
    const signal = combineSignals(caller.signal, 60_000);
    expect(signal.aborted).toBe(false);
    caller.abort();
    expect(signal.aborted).toBe(true);
    expect(abortError(signal).kind).toBe("aborted");
  });

  it("is already aborted if the caller's signal already was", () => {
    const caller = new AbortController();
    caller.abort();
    expect(combineSignals(caller.signal, 60_000).aborted).toBe(true);
  });
});
