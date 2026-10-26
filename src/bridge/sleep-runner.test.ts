import { expect, it } from "vitest";
import { INN_BED } from "@content/objects";
import { TAVERN } from "@content/locations";
import { createCast } from "@minds/cast";
import { worldRef } from "@minds/world-ref";
import { createHarnessMockBrain } from "../../tools/sim-cli/mock-brain";
import { tick } from "@sim/scheduler";
import { checkInvariants } from "@sim/invariants";
import { startingWorld, profilesForWorld } from "./starting-world";
import { runSleepTransition } from "./sleep-runner";
import { createWorkerHost } from "./worker-host";
import { createMockBrain } from "@brain/adapters/mock";
import type { FromWorker } from "./protocol";
import { hashWorld } from "@sim/hash";
const night = () => {
  const base = tick(startingWorld(42, "stolen-relic"), 16 * 60);
  return { ...base, player: { ...base.player, location: TAVERN } };
};
it("runs ordinary NPC stages through the night and completes all present villagers' reflections at06:00", async () => {
  const ref = worldRef(night()),
    cast = createCast(profilesForWorld(ref.get())),
    brain = createHarnessMockBrain({ seed: 42, cast, world: () => ref.get() });
  const time = await runSleepTransition(ref, brain, INN_BED, { cast });
  expect(time).toEqual({ day: 2, minute: 360 });
  expect(ref.get().player.busyUntil).toBeNull();
  expect(Object.values(ref.get().reflections)).toHaveLength(9);
  expect(Object.values(ref.get().reflections).every((job) => job?.status === "done")).toBe(true);
  expect(checkInvariants(ref.get())).toEqual([]);
});
it("rejects an invalid worker request without pausing or modifying the running world", async () => {
  const messages: FromWorker[] = [],
    host = createWorkerHost({
      post: (message) => messages.push(message),
      createBrain: () => ({ brain: createMockBrain({}), model: "mock", provider: "mock" }),
    });
  host.receive({ type: "init", seed: 42, mystery: "stolen-relic" });
  const before = hashWorld(host.world()!);
  host.receive({ type: "sleep", objectId: INN_BED });
  await host.idle();
  expect(messages.some((m) => m.type === "sleepFailed" && m.message.includes("inn bed"))).toBe(
    true,
  );
  expect(hashWorld(host.world()!)).toBe(before);
  const last = messages.filter((m) => m.type === "snapshot").at(-1);
  expect(last?.type === "snapshot" && last.snapshot.paused).toBe(false);
});
