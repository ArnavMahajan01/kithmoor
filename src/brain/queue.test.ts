import { describe, expect, it } from "vitest";
import { err, ok } from "@shared/result";
import { brainError } from "./errors";
import { createBrainQueue, createQueuedBrain, immediateScheduler, type QueuedJob } from "./queue";
import { GOOD_DECISION, TestDecisionSchema, expectErr, expectOk } from "./test-support";
import type { Brain, Priority, ThinkRequest, ThinkResult } from "./types";

/** A job that finishes only when the test says so. */
function manualJob(priority: Priority, label: string, started: string[], signal?: AbortSignal) {
  let finish: (succeeded: boolean) => void = () => undefined;
  const job: QueuedJob<string> = {
    priority,
    signal,
    start: () => {
      started.push(label);
      return new Promise((resolve) => {
        finish = (succeeded) => resolve(succeeded ? ok(label) : err(brainError("network", label)));
      });
    },
  };
  return { job, finish: (succeeded = true) => finish(succeeded) };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createBrainQueue ordering", () => {
  it("runs one job at a time by default and the rest in order", async () => {
    const queue = createBrainQueue();
    const started: string[] = [];
    const a = manualJob("far", "a", started);
    const b = manualJob("far", "b", started);
    const c = manualJob("far", "c", started);
    const results = [queue.run(a.job), queue.run(b.job), queue.run(c.job)];

    expect(started).toEqual(["a"]);
    a.finish();
    await tick();
    expect(started).toEqual(["a", "b"]);
    b.finish();
    await tick();
    c.finish();
    expect((await Promise.all(results)).map(expectOk)).toEqual(["a", "b", "c"]);
  });

  it("lets a player request jump ahead of queued far requests", async () => {
    const queue = createBrainQueue();
    const started: string[] = [];
    const running = manualJob("far", "running", started);
    const far1 = manualJob("far", "far1", started);
    const far2 = manualJob("far", "far2", started);
    const near = manualJob("near", "near", started);
    const player = manualJob("player", "player", started);

    const all = [running, far1, far2, near, player].map((entry) => queue.run(entry.job));
    expect(started).toEqual(["running"]);

    for (const entry of [running, player, near, far1, far2]) {
      entry.finish();
      await tick();
    }
    expect(started).toEqual(["running", "player", "near", "far1", "far2"]);
    await Promise.all(all);
  });

  it("puts background work last of all", async () => {
    const queue = createBrainQueue();
    const started: string[] = [];
    const first = manualJob("far", "first", started);
    const background = manualJob("background", "background", started);
    const far = manualJob("far", "far", started);
    const all = [first, background, far].map((entry) => queue.run(entry.job));
    for (const entry of [first, far, background]) {
      entry.finish();
      await tick();
    }
    expect(started).toEqual(["first", "far", "background"]);
    await Promise.all(all);
  });

  it("keeps first-come-first-served within a priority, even after many jobs", async () => {
    const queue = createBrainQueue();
    const order: number[] = [];
    const jobs = Array.from({ length: 200 }, (_, i): QueuedJob<number> => ({
      priority: "near",
      start: () => {
        order.push(i);
        return Promise.resolve(ok(i));
      },
    }));
    await Promise.all(jobs.map((job) => queue.run(job)));
    expect(order).toEqual(Array.from({ length: 200 }, (_, i) => i));
  });

  it("runs up to maxConcurrent jobs at once", async () => {
    const queue = createBrainQueue({ maxConcurrent: 2 });
    const started: string[] = [];
    const jobs = ["a", "b", "c"].map((label) => manualJob("near", label, started));
    const all = jobs.map((entry) => queue.run(entry.job));
    expect(started).toEqual(["a", "b"]);
    expect(queue.stats().inFlight).toBe(2);
    jobs[0]?.finish();
    await tick();
    expect(started).toEqual(["a", "b", "c"]);
    jobs[1]?.finish();
    jobs[2]?.finish();
    await Promise.all(all);
  });

  it("rejects a maxConcurrent that is not a positive whole number", () => {
    expect(() => createBrainQueue({ maxConcurrent: 0 })).toThrow(RangeError);
    expect(() => createBrainQueue({ maxConcurrent: 1.5 })).toThrow(RangeError);
  });
});

describe("createBrainQueue cancelling", () => {
  it("drops a queued request whose signal aborts before it starts", async () => {
    const queue = createBrainQueue();
    const started: string[] = [];
    const running = manualJob("far", "running", started);
    const controller = new AbortController();
    const doomed = manualJob("far", "doomed", started, controller.signal);
    const after = manualJob("far", "after", started);

    const runningResult = queue.run(running.job);
    const doomedResult = queue.run(doomed.job);
    const afterResult = queue.run(after.job);
    expect(queue.stats().queued.far).toBe(2);
    controller.abort();

    expect(expectErr(await doomedResult).kind).toBe("aborted");
    expect(queue.stats().queued.far).toBe(1);

    running.finish();
    await tick();
    after.finish();
    await Promise.all([runningResult, afterResult]);
    expect(started).toEqual(["running", "after"]);
  });

  it("returns aborted at once, without queueing, if the signal was already aborted", async () => {
    const queue = createBrainQueue();
    const controller = new AbortController();
    controller.abort();
    const started: string[] = [];
    const entry = manualJob("near", "x", started, controller.signal);
    expect(expectErr(await queue.run(entry.job)).kind).toBe("aborted");
    expect(started).toEqual([]);
    expect(queue.stats().queued.near).toBe(0);
  });

  it("lets a running job carry on when its signal aborts later (the job handles it)", async () => {
    const queue = createBrainQueue();
    const started: string[] = [];
    const controller = new AbortController();
    const entry = manualJob("near", "run", started, controller.signal);
    const result = queue.run(entry.job);
    controller.abort();
    entry.finish();
    expect(expectOk(await result)).toBe("run");
  });
});

describe("createBrainQueue stats", () => {
  it("counts waiting jobs per priority, and in-flight", async () => {
    const queue = createBrainQueue();
    const started: string[] = [];
    const entries = [
      manualJob("far", "running", started),
      manualJob("far", "f", started),
      manualJob("player", "p", started),
      manualJob("background", "b", started),
      manualJob("background", "b2", started),
    ];
    const all = entries.map((entry) => queue.run(entry.job));
    expect(queue.stats()).toMatchObject({
      queued: { player: 1, near: 0, far: 1, background: 2 },
      inFlight: 1,
      failures: 0,
    });
    for (const entry of [entries[0], entries[2], entries[1], entries[3], entries[4]]) {
      entry?.finish();
      await tick();
    }
    await Promise.all(all);
    expect(queue.stats()).toMatchObject({
      queued: { player: 0, near: 0, far: 0, background: 0 },
      inFlight: 0,
    });
  });

  it("counts failures, including a job that throws", async () => {
    const queue = createBrainQueue();
    const failing = manualJob("near", "bad", []);
    const pending = queue.run(failing.job);
    failing.finish(false);
    await pending;
    const thrown = await queue.run({
      priority: "near",
      start: () => {
        throw new Error("boom");
      },
    });
    expect(expectErr(thrown).kind).toBe("internal");
    expect(queue.stats().failures).toBe(2);
    expect(queue.stats().inFlight).toBe(0);
  });

  it("counts jobs in a row that could not reach the server, and when the last job succeeded", async () => {
    let clock = 100;
    const queue = createBrainQueue({ now: () => clock });
    const finishing = (
      outcome:
        ReturnType<typeof ok<string>> | ReturnType<typeof err<ReturnType<typeof brainError>>>,
    ) => queue.run({ priority: "near", start: () => Promise.resolve(outcome) });
    expect(queue.stats()).toMatchObject({ unreachableStreak: 0, lastSuccessAt: null });
    await finishing(err(brainError("network", "down")));
    await finishing(err(brainError("timeout", "slow")));
    await finishing(err(brainError("http", "503", { status: 503 })));
    expect(queue.stats()).toMatchObject({ unreachableStreak: 3, lastSuccessAt: null, failures: 3 });
    clock = 250;
    await finishing(ok("answered"));
    expect(queue.stats()).toMatchObject({ unreachableStreak: 0, lastSuccessAt: 250 });
  });

  it("resets the streak when the server answered badly, and ignores cancelled jobs", async () => {
    const queue = createBrainQueue();
    const finishing = (error: ReturnType<typeof brainError>) =>
      queue.run({ priority: "near", start: () => Promise.resolve(err(error)) });
    await finishing(brainError("network", "down"));
    await finishing(brainError("network", "down"));
    await finishing(brainError("aborted", "cancelled"));
    expect(queue.stats().unreachableStreak).toBe(2);
    await finishing(brainError("invalid_output", "not json"));
    expect(queue.stats().unreachableStreak).toBe(0);
  });

  it("averages the latency of the last 50 finished jobs", async () => {
    let clock = 0;
    const durations: number[] = [];
    const queue = createBrainQueue({ now: () => clock });
    const run = (ms: number) => {
      durations.push(ms);
      return queue.run({
        priority: "near",
        start: () => {
          clock += ms;
          return Promise.resolve(ok(ms));
        },
      });
    };
    expect(queue.stats().averageLatencyMs).toBe(0);
    await run(100);
    await run(300);
    expect(queue.stats().averageLatencyMs).toBe(200);

    for (let i = 0; i < 48; i += 1) await run(10); // 50 jobs total: 100, 300, then 48 tens
    expect(queue.stats().averageLatencyMs).toBeCloseTo((100 + 300 + 480) / 50);
    await run(10); // the 100 drops out
    expect(queue.stats().averageLatencyMs).toBeCloseTo((300 + 490) / 50);
    await run(10); // the 300 drops out
    expect(queue.stats().averageLatencyMs).toBeCloseTo(10);
  });

  it("stats update as calls finish", async () => {
    const queue = createBrainQueue();
    const entry = manualJob("near", "x", []);
    const pending = queue.run(entry.job);
    expect(queue.stats().inFlight).toBe(1);
    entry.finish();
    await pending;
    await tick();
    expect(queue.stats().inFlight).toBe(0);
  });
});

describe("createQueuedBrain", () => {
  const request = (priority: Priority, purpose: string): ThinkRequest<typeof GOOD_DECISION> => ({
    purpose,
    system: "s",
    messages: [],
    schema: TestDecisionSchema,
    priority,
  });

  it("wraps any brain as a brain, ordering its think calls by priority", async () => {
    const seen: string[] = [];
    const releases: (() => void)[] = [];
    const inner: Brain = {
      think: <T>(req: ThinkRequest<T>) => {
        seen.push(req.purpose);
        return new Promise<ThinkResult<T>>((resolve) => {
          releases.push(() =>
            resolve(
              ok({
                value: GOOD_DECISION as unknown as T,
                raw: "",
                latencyMs: 1,
                tokens: { prompt: 0, completion: 0 },
                model: "m",
                attempts: 1,
              }),
            ),
          );
        });
      },
    };
    const brain = createQueuedBrain(inner);
    const all = [
      brain.think(request("far", "far-1")),
      brain.think(request("far", "far-2")),
      brain.think(request("player", "player-1")),
    ];
    for (let i = 0; i < 3; i += 1) {
      releases[i]?.();
      await tick();
    }
    await Promise.all(all);
    expect(seen).toEqual(["far-1", "player-1", "far-2"]);
  });

  it("passes the caller's signal so a queued think can be dropped", async () => {
    const inner: Brain = {
      think: () => new Promise(() => undefined),
    };
    const brain = createQueuedBrain(inner);
    void brain.think(request("far", "blocker"));
    const controller = new AbortController();
    const dropped = brain.think({ ...request("far", "dropped"), signal: controller.signal });
    controller.abort();
    expect(expectErr(await dropped).kind).toBe("aborted");
  });

  it("shares its queue with other work through run", async () => {
    const brain = createQueuedBrain({ think: () => Promise.reject(new Error("unused")) });
    expect(
      expectOk(await brain.run({ priority: "background", start: () => Promise.resolve(ok(7)) })),
    ).toBe(7);
  });
});

describe("immediateScheduler", () => {
  it("just runs the job", async () => {
    expect(
      expectOk(await immediateScheduler({ priority: "far", start: () => Promise.resolve(ok(1)) })),
    ).toBe(1);
  });
});
