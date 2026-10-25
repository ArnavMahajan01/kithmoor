import { expect, it } from "vitest";
import { z } from "zod";
import { createMockBrain } from "@brain/adapters/mock";
import { createQueuedBrain, type QueuedBrain } from "@brain/queue";
import { createLogger } from "@shared/logger";
import { createWorkerHost } from "./worker-host";
import type { FromWorker } from "./protocol";
import { WorkerPerformanceSchema } from "./worker-performance";

it("reports actual per-priority queue load, logical hour admissions and fallback totals", async () => {
  let queue!: QueuedBrain, release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const posted: FromWorker[] = [];
  const mock = createMockBrain(() => ({ ok: true }));
  const host = createWorkerHost({
    post: (message) => posted.push(message),
    logger: createLogger("test", { sink: () => {} }),
    createBrain: (_id, _config, options) => {
      queue = createQueuedBrain(
        {
          think: async (request) => {
            await gate;
            return mock.think(request);
          },
        },
        options,
      );
      return { brain: queue, model: "test", provider: "mock", stats: queue.stats };
    },
  });
  host.receive({ type: "init", seed: 1, mystery: null });
  host.receive({ type: "pause" });
  const ask = (priority: "far" | "near") =>
    queue.think({
      purpose: "test",
      system: "",
      messages: [],
      schema: z.strictObject({ ok: z.boolean() }),
      priority,
    });
  const requests = [ask("far"), ask("near"), ask("far")];
  for (let i = 0; i < 20; i++) host.step();
  const latest = () =>
    posted.filter((message) => message.type === "performance").at(-1)?.performance;
  expect(latest()).toMatchObject({
    queued: { near: 1, far: 1 },
    inFlight: 1,
    callsThisHour: 1,
    fallbacks: 0,
  });
  release();
  await Promise.all(requests);
  for (let i = 0; i < 20; i++) host.step();
  expect(latest()).toMatchObject({
    queued: { player: 0, near: 0, far: 0, background: 0 },
    inFlight: 0,
    callsThisHour: 3,
  });
  expect(WorkerPerformanceSchema.safeParse({ ...latest(), callsThisHour: -1 }).success).toBe(false);
});
