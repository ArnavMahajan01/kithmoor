import { describe, expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import { createQueuedBrain } from "@brain/queue";
import type { Brain } from "@brain/types";
import { createLogger } from "@shared/logger";
import { err, ok } from "@shared/result";
import {
  PROBE_AFTER_QUIET_MS,
  PROBE_WHEN_DOWN_MS,
  STATUS_EVERY_STEPS,
  type ModelStatus,
} from "./model-status";
import type { FromWorker, ToWorker } from "./protocol";
import { createWorkerHost } from "./worker-host";

// The model status the worker posts for the HUD's dot (spec 279), with a stand-in "server" that the test switches
// off and on and a clock the test moves.

const quiet = createLogger("test", { sink: () => {} });
const INIT: ToWorker = { type: "init", seed: 1, mystery: "stolen-relic" };

function setup(provider: string) {
  let down = false;
  let clock = 1_000;
  const asked: string[] = [];
  const server = createMockBrain((call) => (call.purpose === "health" ? { ok: true } : undefined));
  const reachable: Brain = {
    think: async (request) => {
      asked.push(request.purpose);
      return down ? err(brainError("network", "connection refused")) : server.think(request);
    },
  };
  const queued = createQueuedBrain(reachable, { now: () => clock });
  const posted: FromWorker[] = [];
  const host = createWorkerHost({
    post: (message) => posted.push(structuredClone(message)),
    createBrain: () => ({ brain: queued, model: "qwen2.5:1.5b", provider, stats: queued.stats }),
    now: () => clock,
    logger: quiet,
  });
  const statuses = (): ModelStatus[] =>
    posted.flatMap((message) => (message.type === "modelStatus" ? [message.status] : []));
  const steps = (count: number) => {
    for (let i = 0; i < count; i += 1) host.step();
  };
  return {
    host,
    asked,
    statuses,
    steps,
    last: () => statuses().at(-1),
    setDown: (value: boolean) => {
      down = value;
    },
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

describe("the model status the worker posts (spec 279)", () => {
  it("says offline for the offline mock brain, and never probes it", async () => {
    const t = setup("mock");
    t.host.receive(INIT);
    t.host.receive({ type: "pause" });
    t.steps(STATUS_EVERY_STEPS * 3);
    await t.host.idle();
    expect(t.statuses().length).toBe(4);
    expect(t.statuses().every((status) => status.state === "offline")).toBe(true);
    expect(t.asked).toEqual([]);
  });

  it("says offline for a brain with no queue to ask", () => {
    const posted: FromWorker[] = [];
    const host = createWorkerHost({
      post: (message) => posted.push(message),
      createBrain: () => ({ brain: createMockBrain(() => undefined), model: "test" }),
      logger: quiet,
    });
    host.receive(INIT);
    const status = posted.find((message) => message.type === "modelStatus");
    expect(status).toMatchObject({ status: { state: "offline", model: "test" } });
  });

  it("starts as checking, probes the model at once, and is ready when it answers", async () => {
    const t = setup("ollama");
    t.host.receive(INIT);
    t.host.receive({ type: "pause" });
    expect(t.statuses()[0]).toMatchObject({ state: "checking", model: "qwen2.5:1.5b" });
    await t.host.idle();
    expect(t.asked).toEqual(["health"]);
    expect(t.last()).toMatchObject({ state: "ready", queued: 0 });
  });

  it("warms a local model before checking it without blocking worker steps", async () => {
    const purposes: string[] = [];
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const queued = createQueuedBrain(
      createMockBrain((call) => {
        purposes.push(call.purpose);
        return { ok: true };
      }),
    );
    const brain = {
      ...queued,
      warmUp: async (options?: { signal?: AbortSignal | undefined }) => {
        expect(options?.signal).toBeInstanceOf(AbortSignal);
        purposes.push("warm");
        await held;
        return ok({ model: "local", latencyMs: 1 });
      },
    };
    const posted: FromWorker[] = [];
    const host = createWorkerHost({
      post: (m) => posted.push(m),
      createBrain: () => ({ brain, provider: "ollama", model: "local", stats: queued.stats }),
      logger: quiet,
    });
    host.receive(INIT);
    host.receive({ type: "pause" });
    host.step();
    expect(purposes).toEqual(["warm"]);
    expect(posted.some((m) => m.type === "snapshot")).toBe(true);
    release();
    await host.idle();
    expect(purposes).toEqual(["warm", "health"]);
    expect(posted.filter((m) => m.type === "modelStatus").at(-1)).toMatchObject({
      status: { state: "ready" },
    });
  });

  it("keeps posting every two seconds while the game is paused", () => {
    const t = setup("ollama");
    t.host.receive(INIT);
    t.host.receive({ type: "pause" });
    const before = t.statuses().length;
    t.steps(STATUS_EVERY_STEPS - 1);
    expect(t.statuses().length).toBe(before);
    t.steps(1);
    expect(t.statuses().length).toBe(before + 1);
  });

  it("turns down when the server goes away: a probe after 30 quiet seconds fails", async () => {
    const t = setup("ollama");
    t.host.receive(INIT);
    t.host.receive({ type: "pause" });
    await t.host.idle();
    expect(t.last()?.state).toBe("ready");

    t.setDown(true);
    t.advance(PROBE_AFTER_QUIET_MS - 1);
    t.steps(STATUS_EVERY_STEPS);
    await t.host.idle();
    expect(t.last()?.state).toBe("ready");
    expect(t.asked).toEqual(["health"]);

    t.advance(1);
    t.steps(STATUS_EVERY_STEPS);
    await t.host.idle();
    expect(t.asked).toEqual(["health", "health"]);
    expect(t.last()?.state).toBe("down");
  });

  it("probes every 10 seconds while down, and turns ready again when the server returns", async () => {
    const t = setup("ollama");
    t.host.receive(INIT);
    t.host.receive({ type: "pause" });
    await t.host.idle();
    t.setDown(true);
    t.advance(PROBE_AFTER_QUIET_MS);
    t.steps(STATUS_EVERY_STEPS);
    await t.host.idle();
    expect(t.last()?.state).toBe("down");

    t.advance(PROBE_WHEN_DOWN_MS - 1);
    t.steps(STATUS_EVERY_STEPS);
    await t.host.idle();
    expect(t.asked.length).toBe(2);
    expect(t.last()?.state).toBe("down");

    t.setDown(false);
    t.advance(1);
    t.steps(STATUS_EVERY_STEPS);
    await t.host.idle();
    expect(t.asked.length).toBe(3);
    expect(t.last()?.state).toBe("ready");
  });

  it("turns down at once when the model is already off at the start", async () => {
    const t = setup("ollama");
    t.setDown(true);
    t.host.receive(INIT);
    t.host.receive({ type: "pause" });
    await t.host.idle();
    expect(t.last()?.state).toBe("down");
  });
});
