import { expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { createLogger } from "@shared/logger";
import { locationId } from "@shared/ids";
import { createAdaptiveTime } from "./adaptive-time";
import { startingWorld } from "./starting-world";
import type { FromWorker } from "./protocol";
import { createWorkerHost } from "./worker-host";

const nearWorld = () => {
  const world = startingWorld(1, null);
  return {
    ...world,
    npcs: Object.fromEntries(
      Object.entries(world.npcs).map(([id, npc]) => [
        id,
        { ...npc, location: world.player.location },
      ]),
    ),
  };
};

it("slows to half speed while nearby decisions wait, keeps ticking, and recovers", async () => {
  let now = 0,
    release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const mock = createMockBrain(() => ({
    thought: "A quiet morning.",
    intent: "wait",
    say: null,
    plan: [],
  }));
  const posted: FromWorker[] = [];
  const host = createWorkerHost({
    post: (message) => posted.push(message),
    now: () => now,
    startingWorld: nearWorld,
    logger: createLogger("test", { sink: () => {} }),
    createBrain: () => ({
      model: "slow",
      brain: {
        think: async (request) => {
          await gate;
          return mock.think(request);
        },
      },
    }),
  });
  host.receive({ type: "init", seed: 1, mystery: null });
  host.step();
  expect(Object.values(host.world()!.npcs).some((npc) => npc.thinking)).toBe(true);
  now = 6000;
  for (let i = 0; i < 20; i++) host.step();
  expect(host.world()?.time.minute).toBe(361);
  const latest = () => posted.filter((m) => m.type === "snapshot").at(-1);
  expect(latest()).toMatchObject({
    snapshot: { speed: 0.5, requestedSpeed: 1, adaptiveTimeScale: 0.5, paused: false },
  });
  release();
  await host.idle();
  for (let i = 0; i < 20; i++) host.step();
  expect(host.world()?.time.minute).toBe(363);
  expect(latest()).toMatchObject({
    snapshot: { speed: 1, requestedSpeed: 1, adaptiveTimeScale: 1, paused: false },
  });
});

it("ignores distant waiting, reacts to approach, clears completed observations and validates the floor", () => {
  const controller = createAdaptiveTime();
  const initial = nearWorld();
  const far = {
    ...initial,
    npcs: Object.fromEntries(
      Object.entries(initial.npcs).map(([id, npc]) => [
        id,
        { ...npc, thinking: true, location: locationId("loc:forest-edge") },
      ]),
    ),
  };
  expect(controller.observe(far, 0)).toBe(1);
  expect(controller.observe(far, 6000)).toBe(1);
  const approached = { ...far, player: { ...far.player, location: locationId("loc:forest-edge") } };
  expect(controller.observe(approached, 6000)).toBe(0.5);
  expect(controller.observe(initial, 6001)).toBe(1);
  controller.reset();
  expect(controller.observe(approached, 6002)).toBe(1);
  expect(() => createAdaptiveTime({ waitMs: 5000, minimumFactor: 0 })).toThrow(RangeError);
});
