import "fake-indexeddb/auto";
import { deleteDB } from "idb";
import { createSaveStore, type SaveStore } from "@persistence/idb-store";
import { deserializeSave } from "@persistence/serialize";
import { err } from "@shared/result";
import { startingWorld } from "./starting-world";
import { serializeSave } from "@persistence/serialize";
import { afterEach, describe, expect, it, vi } from "vitest";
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

let databaseSerial = 0;
const stores: { name: string; store: SaveStore }[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const { name, store } of stores.splice(0)) {
    await store.close();
    await deleteDB(name);
  }
});
function setup() {
  const worker = inProcessWorker();
  const name = `kithmoor-client-save-${++databaseSerial}`,
    store = createSaveStore(name);
  stores.push({ name, store });
  const client = createSimClient({ createWorker: () => worker, logger: quiet, saveStore: store });
  return { worker, client, store };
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
    const saved = deserializeSave(await client.save());
    expect(saved.ok && saved.value.world.time).toEqual({ day: 1, minute: 360 });
  });

  it("writes the checked worker envelope to the selected main-thread slot", async () => {
    const { client, store, worker } = setup();
    await client.start({ seed: 42, mystery: "stolen-relic" });
    client.send({ type: "addNote", text: "A queued note before saving." });
    const json = await client.save("manual-2");
    expect(await store.get("manual-2")).toEqual({ ok: true, value: json });
    expect(await store.get("manual-1")).toEqual({ ok: true, value: undefined });
    const save = deserializeSave(json);
    expect(save.ok && save.value.world.journal.notes).toEqual(["A queued note before saving."]);
    const time = worker.host.world()?.time;
    for (let i = 0; i < 20; i++) worker.host.step();
    expect(worker.host.world()?.time).toEqual(time);
  });

  it("rejects a failed storage write without replacing the running world", async () => {
    const { client, store, worker } = setup();
    await client.start({ seed: 42, mystery: null });
    const before = worker.host.world();
    vi.spyOn(store, "put").mockResolvedValueOnce(err("Save storage quota exceeded"));
    await expect(client.save("manual-3")).rejects.toThrow("quota exceeded");
    expect(worker.host.world()).toBe(before);
  });

  it("loads a stored world, notifies the renderer and keeps the current world on corruption", async () => {
    const { client, worker, store } = setup();
    await client.start({ seed: 42, mystery: "stolen-relic" });
    await client.save("manual-1");
    client.resume();
    client.send({ type: "addNote", text: "After the save" });
    worker.host.step();
    expect(worker.host.world()?.journal.notes).toEqual(["After the save"]);
    const loaded: RenderSnapshot[] = [];
    client.onLoaded((snapshot) => loaded.push(snapshot));
    await client.load("manual-1");
    expect(worker.host.world()?.journal.notes).toEqual([]);
    expect(loaded.at(-1)?.paused).toBe(true);
    const before = worker.host.world();
    await store.put("manual-2", "corrupt");
    await expect(client.load("manual-2")).rejects.toThrow("can't be loaded");
    expect(worker.host.world()).toBe(before);
  });

  it("persists an unsolicited dawn autosave without consuming a manual save response (321)", async () => {
    const { client, worker, store } = setup();
    await client.start({ seed: 42, mystery: null });
    const json = serializeSave(startingWorld(42, null));
    if (!json.ok) throw new Error(json.error);
    worker.raw({ type: "autosaved", slot: "auto", data: json.value });
    const manual = await client.save("manual-1");
    expect(await store.get("auto")).toEqual({ ok: true, value: json.value });
    expect(await store.get("manual-1")).toEqual({ ok: true, value: manual });
    const list = await store.list();
    expect(list.ok && list.value.map((entry) => entry.slot)).toEqual(["auto", "manual-1"]);
  });

  it("keeps tampered save data available for export and deletes only the selected slot (324)", async () => {
    const { client, store } = setup();
    await client.start({ seed: 42, mystery: null });
    await client.save("manual-1");
    const raw = '{"version":1,"tampered":true}';
    await store.put("manual-2", raw);
    const slots = await client.listSaves();
    expect(slots.find((slot) => slot.slot === "manual-2")?.status).toBe("invalid");
    expect(await client.exportSave("manual-2")).toBe(raw);
    await client.deleteSave("manual-2");
    expect((await client.listSaves()).find((slot) => slot.slot === "manual-2")?.status).toBe(
      "empty",
    );
    expect((await client.listSaves()).find((slot) => slot.slot === "manual-1")?.status).toBe(
      "valid",
    );
  });

  it("imports an exported save and rejects invalid replacements before writing (325)", async () => {
    const { client, store } = setup();
    await client.start({ seed: 42, mystery: "stolen-relic" });
    await client.save("manual-1");
    const json = await client.exportSave("manual-1");
    await client.importSave("manual-2", json);
    expect(await client.exportSave("manual-2")).toBe(json);
    await expect(client.importSave("manual-2", "tampered")).rejects.toThrow("can't be loaded");
    expect(await client.exportSave("manual-2")).toBe(json);
    await expect(client.importSave("manual-2", '{"version":2}')).rejects.toThrow("newer version");
    expect(await store.get("manual-2")).toEqual({ ok: true, value: json });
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

it("acknowledges a model configuration without restarting the worker world", async () => {
  const { client, worker } = setup();
  await client.start({ seed: 7, mystery: "stolen-relic" });
  const before = worker.host.world();
  await expect(
    client.configureBrain({
      provider: "ollama",
      ollamaUrl: "http://localhost:11434",
      ollamaModel: "replacement",
    }),
  ).resolves.toBe("mock");
  expect(worker.host.world()).toBe(before);
});

it("rejects malformed model configuration before queuing a worker request", async () => {
  const { client } = setup();
  await client.start({ seed: 1, mystery: null });
  await expect(
    client.configureBrain({
      provider: "ollama",
      ollamaUrl: "file:///tmp/model",
      ollamaModel: "test",
    }),
  ).rejects.toThrow("Invalid model configuration");
  await expect(
    client.configureBrain({
      provider: "ollama",
      ollamaUrl: "http://localhost:11434",
      ollamaModel: "test",
    }),
  ).resolves.toBe("mock");
});
