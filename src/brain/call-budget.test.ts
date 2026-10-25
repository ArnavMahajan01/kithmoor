import { describe, expect, it } from "vitest";
import { ok } from "@shared/result";
import { createCallBudget } from "./call-budget";
import { createBrainQueue } from "./queue";

describe("game-hour queue admission", () => {
  it("bounds low-priority starts under a 100-request parallel stress load and resets at the hour", async () => {
    let minute = 360;
    const budget = createCallBudget(() => minute, { maxCallsPerGameHour: 7 });
    const queue = createBrainQueue({ admission: budget, maxConcurrent: 4 });
    let started = 0;
    const batch = () =>
      Promise.all(
        Array.from({ length: 100 }, (_, i) =>
          queue.run({
            priority: i % 2 ? "far" : "background",
            start: () => Promise.resolve(ok(++started)),
          }),
        ),
      );
    const first = await batch();
    expect(started).toBe(7);
    expect(first.filter((r) => !r.ok && r.error.kind === "deferred")).toHaveLength(93);
    expect(queue.stats().failures).toBe(0);
    minute = 419;
    expect((await batch()).every((r) => !r.ok)).toBe(true);
    minute = 420;
    await batch();
    expect(started).toBe(14);
    expect(budget.stats()).toEqual({ hour: 7, calls: 7, limit: 7 });
  });

  it("never defers player or near work, counts it, and does not count cancelled waiting work", async () => {
    const budget = createCallBudget(() => 360, { maxCallsPerGameHour: 1 });
    const queue = createBrainQueue({ admission: budget });
    let release!: () => void;
    const held = queue.run<number>({
      priority: "far",
      start: () =>
        new Promise((r) => {
          release = () => r(ok(1));
        }),
    });
    const abort = new AbortController();
    const cancelled = queue.run({
      priority: "far",
      signal: abort.signal,
      start: () => Promise.resolve(ok(1)),
    });
    abort.abort();
    const deferred = queue.run({ priority: "far", start: () => Promise.resolve(ok(1)) });
    const urgent = ["player", "near"].map((priority) =>
      queue.run({ priority: priority as "player" | "near", start: () => Promise.resolve(ok(1)) }),
    );
    release();
    expect((await Promise.all(urgent)).every((r) => r.ok)).toBe(true);
    expect(await deferred).toMatchObject({ ok: false, error: { kind: "deferred" } });
    expect(await cancelled).toMatchObject({ ok: false, error: { kind: "aborted" } });
    await held;
    expect(budget.stats().calls).toBe(3);
    budget.reset();
    expect(budget.stats().calls).toBe(0);
  });

  it("validates configuration and handles a restored earlier hour", () => {
    expect(() => createCallBudget(() => 0, { maxCallsPerGameHour: 0 })).toThrow(RangeError);
    let minute = 420;
    const budget = createCallBudget(() => minute);
    budget.started("far");
    minute = 360;
    expect(budget.stats().calls).toBe(0);
  });
});
