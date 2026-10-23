import { describe, expect, it } from "vitest";
import type { QueueStats } from "@brain/queue";
import {
  assessModelStatus,
  describeModelStatus,
  ModelStatusSchema,
  PROBE_AFTER_QUIET_MS,
  PROBE_WHEN_DOWN_MS,
  shouldProbe,
} from "./model-status";

const idle: QueueStats = {
  queued: { player: 0, near: 0, far: 0, background: 0 },
  inFlight: 0,
  averageLatencyMs: 0,
  failures: 0,
  unreachableStreak: 0,
  lastSuccessAt: null,
};
const stats = (change: Partial<QueueStats> = {}): QueueStats => ({ ...idle, ...change });
const real = { provider: "ollama", model: "qwen2.5:1.5b" } as const;

describe("assessModelStatus", () => {
  it("is offline for the mock brain, a replay, and a brain with no queue", () => {
    expect(
      assessModelStatus({ provider: "mock", model: "mock", stats: stats(), probe: null }).state,
    ).toBe("offline");
    expect(
      assessModelStatus({ provider: "replay", model: "replay", stats: stats(), probe: null }).state,
    ).toBe("offline");
    expect(
      assessModelStatus({ provider: null, model: "mock", stats: null, probe: null }).state,
    ).toBe("offline");
  });

  it("is checking until a call or a probe has answered", () => {
    expect(assessModelStatus({ ...real, stats: stats(), probe: null }).state).toBe("checking");
  });

  it("is ready after a success, with nothing waiting", () => {
    const status = assessModelStatus({ ...real, stats: stats({ lastSuccessAt: 5 }), probe: null });
    expect(status).toEqual({
      state: "ready",
      model: "qwen2.5:1.5b",
      queued: 0,
      inFlight: 0,
      averageLatencyMs: 0,
    });
  });

  it("is ready after a good probe even before any call", () => {
    expect(assessModelStatus({ ...real, stats: stats(), probe: { ok: true, at: 1 } }).state).toBe(
      "ready",
    );
  });

  it("is busy at three waiting calls (any priority), or when calls average over 10 s", () => {
    const waiting = stats({
      lastSuccessAt: 1,
      queued: { player: 1, near: 1, far: 0, background: 1 },
    });
    expect(assessModelStatus({ ...real, stats: waiting, probe: null })).toMatchObject({
      state: "busy",
      queued: 3,
    });
    const two = stats({ lastSuccessAt: 1, queued: { player: 0, near: 0, far: 2, background: 0 } });
    expect(assessModelStatus({ ...real, stats: two, probe: null }).state).toBe("ready");
    const slow = stats({ lastSuccessAt: 1, averageLatencyMs: 10_001 });
    expect(assessModelStatus({ ...real, stats: slow, probe: null }).state).toBe("busy");
    expect(
      assessModelStatus({
        ...real,
        stats: stats({ lastSuccessAt: 1, averageLatencyMs: 10_000 }),
        probe: null,
      }).state,
    ).toBe("ready");
  });

  it("is down after three calls in a row could not reach the model, even with a long queue", () => {
    const failing = stats({
      lastSuccessAt: 1,
      unreachableStreak: 3,
      queued: { player: 0, near: 5, far: 0, background: 0 },
    });
    expect(assessModelStatus({ ...real, stats: failing, probe: null }).state).toBe("down");
    expect(
      assessModelStatus({
        ...real,
        stats: stats({ lastSuccessAt: 1, unreachableStreak: 2 }),
        probe: null,
      }).state,
    ).toBe("ready");
  });

  it("is down when the health probe failed and nothing has succeeded since", () => {
    const failedProbe = { ok: false, at: 100 };
    expect(
      assessModelStatus({ ...real, stats: stats({ lastSuccessAt: 50 }), probe: failedProbe }).state,
    ).toBe("down");
    expect(assessModelStatus({ ...real, stats: stats(), probe: failedProbe }).state).toBe("down");
    // a call answered after the failed probe: the model is back
    expect(
      assessModelStatus({ ...real, stats: stats({ lastSuccessAt: 150 }), probe: failedProbe })
        .state,
    ).toBe("ready");
  });

  it("produces something the protocol accepts", () => {
    const status = assessModelStatus({ ...real, stats: stats({ lastSuccessAt: 1 }), probe: null });
    expect(ModelStatusSchema.safeParse(status).success).toBe(true);
  });
});

describe("shouldProbe", () => {
  const base = { ...real, probing: false };

  it("probes at once at the start, and never for an offline brain", () => {
    expect(shouldProbe({ ...base, stats: stats(), probe: null, now: 0 })).toBe(true);
    expect(
      shouldProbe({
        provider: "mock",
        model: "mock",
        probing: false,
        stats: stats(),
        probe: null,
        now: 0,
      }),
    ).toBe(false);
    expect(
      shouldProbe({
        provider: null,
        model: "mock",
        probing: false,
        stats: null,
        probe: null,
        now: 0,
      }),
    ).toBe(false);
  });

  it("waits while a probe or a call is running", () => {
    expect(shouldProbe({ ...base, probing: true, stats: stats(), probe: null, now: 0 })).toBe(
      false,
    );
    expect(shouldProbe({ ...base, stats: stats({ inFlight: 1 }), probe: null, now: 0 })).toBe(
      false,
    );
  });

  it("probes after 30 s without a sign of life, counting calls and probes", () => {
    const answered = stats({ lastSuccessAt: 1_000 });
    expect(
      shouldProbe({ ...base, stats: answered, probe: null, now: 1_000 + PROBE_AFTER_QUIET_MS - 1 }),
    ).toBe(false);
    expect(
      shouldProbe({ ...base, stats: answered, probe: null, now: 1_000 + PROBE_AFTER_QUIET_MS }),
    ).toBe(true);
    const probed = { ok: true, at: 20_000 };
    expect(
      shouldProbe({
        ...base,
        stats: answered,
        probe: probed,
        now: 20_000 + PROBE_AFTER_QUIET_MS - 1,
      }),
    ).toBe(false);
  });

  it("probes every 10 s while the model is down", () => {
    const probe = { ok: false, at: 5_000 };
    expect(
      shouldProbe({ ...base, stats: stats(), probe, now: 5_000 + PROBE_WHEN_DOWN_MS - 1 }),
    ).toBe(false);
    expect(shouldProbe({ ...base, stats: stats(), probe, now: 5_000 + PROBE_WHEN_DOWN_MS })).toBe(
      true,
    );
  });
});

describe("describeModelStatus", () => {
  const status = { model: "qwen2.5:1.5b", queued: 4, inFlight: 1, averageLatencyMs: 12_400 };
  it("says what the dot means, with the queue on hover", () => {
    expect(describeModelStatus({ ...status, state: "ready" })).toBe(
      "qwen2.5:1.5b is ready. 4 waiting, 1 running.",
    );
    expect(describeModelStatus({ ...status, state: "busy" })).toBe(
      "qwen2.5:1.5b is busy. 4 waiting, 1 running, calls take about 12 s.",
    );
    expect(describeModelStatus({ ...status, state: "down" })).toContain("not answering");
    expect(describeModelStatus({ ...status, state: "checking" })).toBe("Checking qwen2.5:1.5b…");
    expect(describeModelStatus({ ...status, state: "offline" })).toContain("no language model");
  });
});
