import { expect, it } from "vitest";
import { z } from "zod";
import { createMockBrain } from "@brain/adapters/mock";
import { createQueuedBrain, type QueuedBrain } from "@brain/queue";
import { createLogger } from "@shared/logger";
import { createWorkerHost } from "./worker-host";

it("releases the next game-hour allowance through ordinary worker ticks", async () => {
  let queued!: QueuedBrain;
  const admitted: number[] = [];
  const host = createWorkerHost({
    maxCallsPerGameHour: 1,
    post: () => {},
    logger: createLogger("test", { sink: () => {} }),
    createBrain: (_id, _configuration, options) => {
      const admission = options?.admission;
      if (!admission) throw new Error("Worker must supply its budget");
      queued = createQueuedBrain(
        createMockBrain(() => ({ ok: true })),
        {
          admission: {
            canStart: (priority) => admission.canStart(priority),
            started: (priority) => {
              admission.started(priority);
              admitted.push(host.world()?.time.minute ?? 0);
            },
          },
        },
      );
      return {
        brain: queued,
        model: "test",
        provider: "mock",
        stats: queued.stats,
      };
    },
  });
  host.receive({ type: "init", seed: 1, mystery: null });
  const ask = () =>
    queued.think({
      purpose: "budget-check",
      system: "",
      messages: [],
      schema: z.strictObject({ ok: z.boolean() }),
      priority: "far",
    });
  expect((await ask()).ok).toBe(true);
  expect(await ask()).toMatchObject({ ok: false, error: { kind: "deferred" } });
  host.receive({ type: "setSpeed", minutesPerSecond: 12 });
  // All the game's ordinary work can finish or defer; none waits on a paused clock.
  for (let i = 0; i < 50; i++) host.step();
  await host.idle();
  expect(host.world()?.time.minute).toBe(420);
  expect(admitted.some((minute) => minute >= 420)).toBe(true);
  host.receive({ type: "pause" });
  expect(await ask()).toMatchObject({ ok: false, error: { kind: "deferred" } });
  await host.idle();
});
