import { describe, expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { npcId } from "@shared/ids";
import { createLogger } from "@shared/logger";
import type { WorldEvent } from "@sim/events";
import type { ToWorker } from "./protocol";
import type { RenderSnapshot } from "./render-snapshot";
import { createSimClient, type SimError, type WorkerLike } from "./sim-client";
import { createWorkerHost, type WorkerHost } from "./worker-host";

const quiet = createLogger("test", { sink: () => {} });

/**
 * A worker that runs the real host in this thread. Messages are structured-cloned both ways, as `postMessage` would,
 * and delivered at once; `step` drives the loop instead of a timer.
 */
function inProcessWorker(): WorkerLike & { host: WorkerHost; raw(data: unknown): void } {
  const worker: WorkerLike & { host: WorkerHost; raw(data: unknown): void } = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage: (message: ToWorker) => host.receive(structuredClone(message)),
    terminate: () => {},
    host: undefined as unknown as WorkerHost,
    raw: (data) => worker.onmessage?.({ data } as MessageEvent<unknown>),
  };
  const host = createWorkerHost({
    post: (message) => worker.raw(structuredClone(message)),
    createBrain: () => ({ brain: createMockBrain(() => undefined), model: "mock" }),
    logger: quiet,
  });
  worker.host = host;
  return worker;
}

function setup() {
  const worker = inProcessWorker();
  const client = createSimClient({ createWorker: () => worker, logger: quiet });
  return { worker, client };
}

describe("sim client (spec 202)", () => {
  it("starts the worker and resolves with ready", async () => {
    const { client } = setup();
    const ready = await client.start({ seed: 3, mystery: "stolen-relic" });
    expect(ready.seed).toBe(3);
    expect(ready.places.length).toBeGreaterThan(0);
    await expect(client.start({ seed: 3, mystery: null })).rejects.toThrow("already started");
  });

  it("hands snapshots, events and thinking to listeners, and stops when a listener is removed", async () => {
    const { client, worker } = setup();
    const snapshots: RenderSnapshot[] = [];
    const events: WorldEvent[] = [];
    const thinking: (readonly string[])[] = [];
    const removeSnapshots = client.onSnapshot((snapshot) => snapshots.push(snapshot));
    client.onEvents((batch) => events.push(...batch));
    client.onThinking((ids) => thinking.push(ids));
    await client.start({ seed: 1, mystery: "stolen-relic" });

    for (let i = 0; i < 20; i += 1) worker.host.step();
    await worker.host.idle();
    expect(snapshots.length).toBeGreaterThanOrEqual(8);
    expect(events.length).toBeGreaterThan(0);
    expect(thinking.length).toBeGreaterThan(0);

    removeSnapshots();
    const seen = snapshots.length;
    for (let i = 0; i < 10; i += 1) worker.host.step();
    expect(snapshots).toHaveLength(seen);
  });

  it("hands on the model status and stops when the listener is removed (spec 279)", async () => {
    const { client, worker } = setup();
    const statuses: string[] = [];
    const remove = client.onModelStatus((status) =>
      statuses.push(`${status.state}:${status.model}`),
    );
    await client.start({ seed: 1, mystery: "stolen-relic" });
    // The first status goes out with `ready`; the next two seconds later (20 steps), also while paused.
    expect(statuses).toEqual(["offline:mock"]);
    for (let i = 0; i < 20; i += 1) worker.host.step();
    expect(statuses).toHaveLength(2);
    remove();
    for (let i = 0; i < 20; i += 1) worker.host.step();
    expect(statuses).toHaveLength(2);
  });

  it("answers inspectNpc and save", async () => {
    const { client } = setup();
    await client.start({ seed: 1, mystery: "stolen-relic" });
    const mind = await client.inspectNpc(npcId("npc:elda"));
    expect(mind?.relationships.length).toBeGreaterThan(0);
    expect(await client.inspectNpc(npcId("npc:nobody"))).toBeNull();
    const saved = JSON.parse(await client.save()) as { time: unknown };
    expect(saved.time).toEqual({ day: 1, minute: 360 });
  });

  it("reports a message that fails validation instead of passing it on", async () => {
    const { client, worker } = setup();
    const errors: SimError[] = [];
    client.onError((error) => errors.push(error));
    await client.start({ seed: 1, mystery: null });
    worker.raw({ type: "snapshot", snapshot: { time: "noon" } });
    expect(errors[0]?.message).toContain("Bad message from the worker");
  });

  it("rejects start when the worker fails before ready", async () => {
    const worker: WorkerLike = {
      onmessage: null,
      onerror: null,
      onmessageerror: null,
      postMessage: () =>
        worker.onerror?.({ message: "script failed", preventDefault: () => {} } as ErrorEvent),
      terminate: () => {},
    };
    const client = createSimClient({ createWorker: () => worker, logger: quiet });
    await expect(client.start({ seed: 1, mystery: null })).rejects.toThrow("script failed");
  });
});

it("queries only the player's journal through the checked protocol", async () => {
  const { client, worker } = setup();
  await client.start({ seed: 3, mystery: "stolen-relic" });
  const journal = await client.getJournal();
  expect(journal.clues).toEqual(worker.host.world()?.journal.clues);
  expect(journal.notes).toEqual(worker.host.world()?.journal.notes);
  expect(journal).not.toHaveProperty("facts");
  expect(journal).not.toBe(worker.host.world()?.journal);
  client.stop();
});
