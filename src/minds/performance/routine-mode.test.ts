import { expect, it, vi } from "vitest";
import { z } from "zod";
import { createQueuedBrain } from "@brain/queue";
import { createMockBrain } from "@brain/adapters/mock";
import { ok } from "@shared/result";
import { checkInvariants } from "@sim/invariants";
import { memoriesOf } from "@sim/memory/store";
import { tick } from "@sim/scheduler";
import { cast, world, tom, mara, elda, moveNpc, decision } from "../test-support";
import { profileOf } from "../cast";
import { runMindStepOn } from "../mind-loop";
import { worldRef } from "../world-ref";
import { followRoutine, ROUTINE_MODE, shouldFollowRoutine } from "./routine-mode";
it("uses only backed-up far unpinned villagers and records a checked code-authored activity memory", () => {
  const initial = world();
  expect(shouldFollowRoutine(initial, tom, 4, ROUTINE_MODE)).toBe(false);
  expect(shouldFollowRoutine(initial, tom, 5, ROUTINE_MODE)).toBe(true);
  expect(
    shouldFollowRoutine(moveNpc(initial, tom, initial.player.location), tom, 5, ROUTINE_MODE),
  ).toBe(false);
  const protectedWorld = {
    ...initial,
    npcs: {
      ...initial.npcs,
      [tom]: { ...initial.npcs[tom]!, pinnedGoals: ["Find the missing relic"] },
    },
  };
  expect(shouldFollowRoutine(protectedWorld, tom, 5, ROUTINE_MODE)).toBe(false);
  const result = followRoutine(initial, tom, profileOf(cast, tom), ROUTINE_MODE);
  expect(result.npcs[tom]?.activity).toBe("fishing");
  expect(memoriesOf(result, tom)).toContainEqual(
    expect.objectContaining({ text: "Routine: settled into fishing.", importance: 2 }),
  );
  expect(result.events).toContainEqual(
    expect.objectContaining({ type: "waited", minutes: 30, activity: "fishing" }),
  );
  expect(checkInvariants(result)).toEqual([]);
  expect(followRoutine(initial, tom, profileOf(cast, tom), ROUTINE_MODE)).toEqual(result);
});
it("keeps ticking and serves player/near requests ahead of a real far backlog while protecting mystery work", async () => {
  const initial = world();
  const placed = moveNpc(initial, tom, initial.player.location);
  const ref = worldRef({
    ...placed,
    npcs: {
      ...placed.npcs,
      [mara]: { ...placed.npcs[mara]!, pinnedGoals: ["Find the relic"], goals: ["Find the relic"] },
    },
  });
  const served: string[] = [];
  const mock = createMockBrain((call) =>
    call.purpose === "player-probe" ? { ok: true } : decision(),
  );
  const brain = createQueuedBrain({
    think: (request) => {
      served.push(request.priority);
      return mock.think(request);
    },
  });
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const running = brain.run({
    priority: "far",
    start: async () => {
      await gate;
      return ok(0);
    },
  });
  const backlog = Array.from({ length: 5 }, () =>
    brain.run({ priority: "far", start: () => Promise.resolve(ok(0)) }),
  );
  const pending = runMindStepOn(ref, brain, {
    cast,
    farQueueDepth: () => brain.stats().queued.far,
  });
  await vi.waitFor(() => expect(brain.stats().queued.near).toBe(1));
  expect(memoriesOf(ref.get(), elda).some((memory) => memory.text.startsWith("Routine:"))).toBe(
    true,
  );
  expect(ref.get().npcs[mara]?.thinking).toBe(true);
  const probe = brain.think({
    purpose: "player-probe",
    system: "A queue check",
    messages: [],
    schema: z.strictObject({ ok: z.literal(true) }),
    priority: "player",
  });
  ref.set(tick(ref.get(), 1));
  expect(ref.get().time.minute).toBe(361);
  release();
  await Promise.all([running, ...backlog, pending]);
  expect((await probe).ok).toBe(true);
  expect(served).toEqual(["player", "near", "far"]);
  expect(mock.calls.filter((call) => call.purpose === "decision")).toHaveLength(2);
  expect(ref.get().time.minute).toBe(361);
  expect(checkInvariants(ref.get())).toEqual([]);
});

it("admits routine work when this round fills the actual queue, and replays the recorded choices exactly", async () => {
  const { STARTER_NPCS } = await import("@content/npcs");
  const { npcId } = await import("@shared/ids");
  const { createWorld } = await import("@sim/world");
  const { starterWorldInput } = await import("@sim/test-world");
  const { createCast } = await import("../cast");
  const { runMindStep } = await import("../mind-loop");
  const { createMemoryCallLog, withCallLog } = await import("@brain/call-log");
  const { createReplayBrain } = await import("@brain/adapters/replay");
  const { hashWorld } = await import("@sim/hash");
  const profiles = [
    ...STARTER_NPCS,
    ...Array.from({ length: 5 }, (_, i) => ({
      ...profileOf(cast, tom),
      id: npcId(`npc:visitor-${i}`),
      name: `Visitor${i}`,
    })),
  ];
  const customCast = createCast(profiles),
    initial = createWorld({ ...starterWorldInput(), npcs: profiles });
  const choices: { id: typeof tom; phase: "initial" | "prepared" }[] = [];
  const log = createMemoryCallLog(),
    mock = createMockBrain(() => decision());
  let release = () => {},
    calls = 0;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const brain = createQueuedBrain(
    withCallLog(
      {
        think: async (request) => {
          if (++calls === 1) await gate;
          return mock.think(request);
        },
      },
      log,
      { runId: "routine-replay" },
    ),
  );
  const ref = worldRef(initial);
  const pending = runMindStepOn(ref, brain, {
    cast: customCast,
    farQueueDepth: () => brain.stats().queued.far,
    onRoutine: (id, _time, phase) => choices.push({ id, phase }),
  });
  await vi.waitFor(() => expect(choices.some((choice) => choice.phase === "prepared")).toBe(true));
  expect(
    choices.every((choice) =>
      memoriesOf(ref.get(), choice.id).some((memory) => memory.text.startsWith("Routine:")),
    ),
  ).toBe(true);
  release();
  await pending;
  expect(calls).toBeLessThan(profiles.length);
  const replay = await runMindStep(initial, createReplayBrain(log.entries()), {
    cast: customCast,
    routineChoice: (_world, id, phase) =>
      choices.some((choice) => choice.id === id && choice.phase === phase),
  });
  expect(hashWorld(replay)).toBe(hashWorld(ref.get()));
  expect(checkInvariants(replay)).toEqual([]);
});
