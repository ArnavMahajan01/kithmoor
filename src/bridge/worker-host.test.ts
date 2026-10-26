import { deserializeSave } from "@persistence/serialize";
import { describe, expect, it } from "vitest";
import { createMockBrain, type MockHandler } from "@brain/adapters/mock";
import type { Brain } from "@brain/types";
import { REPLY_PURPOSE } from "@minds/conversation/turns";
import { DECISION_PURPOSE } from "@minds/decide/decide";
import { decision, moveNpc } from "@minds/test-support";
import { locationId, npcId, objectId } from "@shared/ids";
import { createLogger } from "@shared/logger";
import { PLAYER } from "@sim/actors";
import { toTotalMinutes } from "@sim/clock";
import { eventNumber } from "@sim/event-log";
import type { WorldEvent } from "@sim/events";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { startingWorld } from "./starting-world";
import { FromWorkerSchema, type FromWorker, type ToWorker } from "./protocol";
import { createWorkerHost, MAX_FAILED_STEPS, SNAPSHOT_MS, STEP_MS } from "./worker-host";

const quiet = createLogger("test", { sink: () => {} });
const INIT: ToWorker = { type: "init", seed: 1, mystery: "stolen-relic", cast: "starter" };
const STEPS_PER_MINUTE = 1000 / STEP_MS;

/** Villagers say good morning; everything else gets no answer (and so the fallbacks). */
const greeter: MockHandler = (call) =>
  call.purpose === DECISION_PURPOSE ? decision({ say: "Good morning to you." }) : undefined;

/** A brain that never answers: every call stays pending. */
const silent: Brain = { think: () => new Promise(() => {}) };

/** A brain that holds every call until `open` is called, then answers with `inner`. */
function gated(inner: Brain): { brain: Brain; open: () => void } {
  let open = () => {};
  const gate = new Promise<void>((resolve) => (open = resolve));
  return {
    brain: {
      think: async (request) => {
        await gate;
        return inner.think(request);
      },
    },
    open,
  };
}

function setup(
  options: {
    brain?: Brain;
    tick?: (world: WorldState, minutes: number) => WorldState;
    world?: WorldState;
  } = {},
) {
  const posted: FromWorker[] = [];
  const brain = options.brain ?? createMockBrain(greeter);
  const host = createWorkerHost({
    post: (message) => posted.push(structuredClone(message)),
    createBrain: () => ({ brain, model: "test" }),
    tick: options.tick,
    startingWorld: options.world ? () => options.world as WorldState : undefined,
    logger: quiet,
  });
  const of = <T extends FromWorker["type"]>(type: T) =>
    posted.filter((message): message is Extract<FromWorker, { type: T }> => message.type === type);
  const steps = (count: number) => {
    for (let i = 0; i < count; i += 1) host.step();
  };
  const minute = () => toTotalMinutes(host.world()?.time ?? { day: 1, minute: 0 });
  const events = (): WorldEvent[] => of("events").flatMap((message) => message.events);
  return { host, posted, of, steps, minute, events };
}

describe("worker host: start (spec 200)", () => {
  it("answers init with ready, then a snapshot", () => {
    const { host, posted, of } = setup();
    host.receive(INIT);
    expect(posted[0]?.type).toBe("ready");
    const ready = of("ready")[0];
    expect(ready?.model).toBe("test");
    expect(ready?.people.map((person) => person.name)).toEqual(["Elda", "Mara", "Tom"]);
    expect(of("snapshot")).toHaveLength(1);
    for (const message of posted) expect(FromWorkerSchema.safeParse(message).success).toBe(true);
  });

  it("refuses bad messages, messages before init, and a second init, and keeps going", () => {
    const { host, of } = setup();
    host.receive({ type: "pause" });
    host.receive({ type: "explode" });
    host.receive("not even an object");
    host.receive(INIT);
    host.receive(INIT);
    const errors = of("error").map((error) => error.message);
    expect(errors).toHaveLength(4);
    expect(errors[0]).toContain('"pause" arrived before "init"');
    expect(errors[1]).toContain("Bad message to the worker");
    expect(errors[3]).toContain("already started");
    expect(of("ready")).toHaveLength(1);
  });

  it("reports an unknown mystery instead of starting", () => {
    const { host, of } = setup();
    host.receive({ type: "init", seed: 1, mystery: "no-such-mystery" });
    expect(of("ready")).toHaveLength(0);
    expect(of("error")[0]?.message).toContain('Unknown mystery "no-such-mystery"');
  });
});

describe("worker host: the loop (spec 201)", () => {
  it("moves game time on while model calls are pending", () => {
    const { host, of, steps, minute } = setup({ brain: silent });
    host.receive(INIT);
    const start = minute();
    steps(1);
    const waiting = of("thinking").at(-1)?.npcIds ?? [];
    expect(waiting.length).toBeGreaterThan(0);

    steps(5 * STEPS_PER_MINUTE);
    expect(minute()).toBe(start + 5);
    const world = host.world();
    for (const id of waiting) expect(world?.npcs[id]?.thinking).toBe(true);
  });

  it("applies answers to the world as it is when they arrive, without undoing the ticks", async () => {
    const { brain, open } = gated(createMockBrain(greeter));
    const { host, steps, minute, events } = setup({ brain });
    host.receive(INIT);
    const start = minute();
    steps(3 * STEPS_PER_MINUTE);
    expect(minute()).toBe(start + 3);

    open();
    await host.idle();
    expect(minute()).toBe(start + 3);
    // A decision's line is said by its plan, which starts at the next tick.
    steps(STEPS_PER_MINUTE);
    await host.idle();
    expect(minute()).toBe(start + 4);
    const world = host.world();
    expect(Object.values(world?.npcs ?? {}).some((npc) => npc.lastThought !== null)).toBe(true);
    const types = events().map((event) => event.type);
    expect(types).toContain("think_finished");
    expect(types).toContain("said");
  });

  it("runs at the speed it is set to, and stands still while paused", () => {
    const { host, of, steps, minute } = setup();
    host.receive(INIT);
    const start = minute();
    host.receive({ type: "setSpeed", minutesPerSecond: 10 });
    steps(STEPS_PER_MINUTE);
    expect(minute()).toBe(start + 10);

    host.receive({ type: "pause" });
    expect(of("snapshot").at(-1)?.snapshot.paused).toBe(true);
    steps(50);
    expect(minute()).toBe(start + 10);

    host.receive({ type: "resume" });
    steps(STEPS_PER_MINUTE);
    expect(minute()).toBe(start + 20);
  });

  it("sends a snapshot four times a second while running", () => {
    const { host, of, steps } = setup();
    host.receive(INIT);
    const before = of("snapshot").length;
    steps(1000 / STEP_MS);
    expect(of("snapshot").length - before).toBe(1000 / SNAPSHOT_MS);
  });

  it("carries out player commands, and a villager answers the player in a conversation", async () => {
    const mara = npcId("npc:mara");
    const start = startingWorld(1, "stolen-relic");
    const { host, events } = setup({
      world: moveNpc(start, mara, start.player.location),
      brain: createMockBrain((call) =>
        call.purpose === REPLY_PURPOSE
          ? { say: "Welcome, stranger.", thought: "A new face.", endConversation: false }
          : greeter(call),
      ),
    });
    host.receive(INIT);
    const villager = { id: mara };

    host.receive({ type: "command", command: { type: "talk", to: villager.id } });
    host.step();
    await host.idle();
    host.receive({ type: "command", command: { type: "say", text: "Hello there!" } });
    host.step();
    await host.idle();
    host.step();

    const said = events().filter((event) => event.type === "said");
    expect(said.some((event) => event.actorId === PLAYER && event.text === "Hello there!")).toBe(
      true,
    );
    expect(
      said.some((event) => event.actorId === villager.id && event.text === "Welcome, stranger."),
    ).toBe(true);
  });
});

describe("worker host: the event stream (spec 204)", () => {
  it("sends every event once, in order, with speech, thoughts and property changes", async () => {
    const { host, steps, events } = setup();
    host.receive(INIT);
    host.receive({ type: "setSpeed", minutesPerSecond: 60 });
    host.receive({ type: "command", command: { type: "move_to", to: locationId("loc:chapel") } });
    for (let i = 0; i < 20; i += 1) {
      steps(1);
      await host.idle();
    }
    host.receive({ type: "command", command: { type: "use", objectId: objectId("obj:candle") } });
    for (let i = 0; i < 5; i += 1) {
      steps(1);
      await host.idle();
    }

    const numbers = events().map((event) => eventNumber(event.id));
    for (let i = 1; i < numbers.length; i += 1) {
      expect(numbers[i]).toBeGreaterThan(numbers[i - 1] ?? 0);
    }
    const types = new Set(events().map((event) => event.type));
    expect(types).toContain("said");
    expect(types).toContain("thought");
    expect(types).toContain("property_changed");
  });
});

describe("worker host: the inspector (spec 205)", () => {
  it("answers inspectNpc with that villager's mind, or null", () => {
    const { host, of } = setup();
    host.receive(INIT);
    host.receive({ type: "inspectNpc", npcId: npcId("npc:mara") });
    host.receive({ type: "inspectNpc", npcId: npcId("npc:nobody") });
    const [mara, nobody] = of("npcMind");
    expect(mara?.npcId).toBe("npc:mara");
    expect(mara?.mind?.goals.length).toBeGreaterThan(0);
    expect(nobody?.mind).toBeNull();
  });
});

describe("worker host: errors (spec 206)", () => {
  it("reports a thrown error and keeps the loop running", () => {
    let calls = 0;
    const { host, of, steps, minute } = setup({
      tick: (world, minutes) => {
        calls += 1;
        if (calls === 1) throw new Error("test error in the tick");
        return tick(world, minutes);
      },
    });
    host.receive(INIT);
    const start = minute();
    steps(STEPS_PER_MINUTE);
    expect(of("error")).toEqual([
      { type: "error", message: "test error in the tick", stopped: false },
    ]);
    steps(2 * STEPS_PER_MINUTE);
    expect(minute()).toBeGreaterThan(start);
  });

  it("pauses itself when the same step keeps failing, and says so", () => {
    const { host, of, steps } = setup({
      tick: () => {
        throw new Error("broken clock");
      },
    });
    host.receive(INIT);
    steps(MAX_FAILED_STEPS * STEPS_PER_MINUTE);
    const errors = of("error");
    expect(errors).toHaveLength(MAX_FAILED_STEPS);
    expect(errors.at(-1)?.stopped).toBe(true);
    expect(errors.slice(0, -1).every((error) => !error.stopped)).toBe(true);
  });

  it("reports a round of model work that throws, and nobody is left thinking", async () => {
    const throwing: Brain = {
      think: () => {
        throw new Error("brain bug");
      },
    };
    const { host, of, steps } = setup({ brain: throwing });
    host.receive(INIT);
    steps(1);
    await host.idle();
    expect(of("error")[0]?.message).toBe("brain bug");
    expect(Object.values(host.world()?.npcs ?? {}).every((npc) => !npc.thinking)).toBe(true);
    expect(of("thinking").at(-1)?.npcIds).toEqual([]);
  });
});

describe("render-side player location (233)", () => {
  it("applies the checked command and publishes the updated player in snapshots", () => {
    const { host, of, steps } = setup();
    host.receive(INIT);
    const destination = locationId("loc:farm");
    host.receive({
      type: "command",
      command: { type: "setPlayerLocation", locationId: destination },
    });
    steps(5);
    expect(host.world()?.player.location).toBe(destination);
    expect(of("snapshot").at(-1)?.snapshot.player.location).toBe(destination);
    expect(
      of("events")
        .flatMap((message) => message.events)
        .some(
          (event) =>
            event.type === "arrived" &&
            event.actorId === "player" &&
            event.locationId === destination,
        ),
    ).toBe(true);
  });
});

describe("worker save (319)", () => {
  it("pauses and serializes earlier queued commands into a checked save envelope", () => {
    const { host, of, steps } = setup();
    host.receive(INIT);
    host.receive({
      type: "command",
      command: { type: "addNote", text: "Follow the lantern clue." },
    });
    host.receive({ type: "save", slot: "manual-3" });
    const message = of("saved").at(-1);
    expect(message?.slot).toBe("manual-3");
    const saved = deserializeSave(message?.data ?? "");
    expect(saved.ok && saved.value.world.journal.notes).toEqual(["Follow the lantern clue."]);
    expect(of("snapshot").at(-1)?.snapshot.paused).toBe(true);
    steps(30);
    expect(host.world()?.time).toEqual({ day: 1, minute: 360 });
  });
  it("reports a serialization failure with the requested slot", () => {
    const world = startingWorld(1, "stolen-relic"),
      { host, of } = setup({ world: { ...world, rngState: [] } });
    host.receive(INIT);
    host.receive({ type: "save", slot: "manual-1" });
    expect(of("saved")).toEqual([]);
    expect(of("saveFailed").at(-1)?.slot).toBe("manual-1");
  });
});

describe("worker load (320)", () => {
  it("restores a complete world and rejects a corrupt load without replacing it", () => {
    const { host, of } = setup();
    host.receive(INIT);
    host.receive({
      type: "command",
      command: { type: "addNote", text: "Keep this investigation." },
    });
    host.receive({ type: "save", slot: "manual-1" });
    const data = of("saved").at(-1)?.data ?? "";
    host.receive({ type: "load", data });
    expect(of("loaded").at(-1)?.snapshot.time).toEqual({ day: 1, minute: 360 });
    expect(host.world()?.journal.notes).toEqual(["Keep this investigation."]);
    const restored = host.world();
    host.receive({ type: "load", data: "corrupt" });
    expect(host.world()).toBe(restored);
    expect(of("loadFailed").at(-1)?.message).toContain("can't be loaded");
  });
  it("clears saved thinking state and ignores late results from the abandoned generation", async () => {
    const gate = gated(createMockBrain(greeter));
    const { host, of, steps } = setup({ brain: gate.brain });
    host.receive(INIT);
    steps(10);
    await Promise.resolve();
    expect(Object.values(host.world()?.npcs ?? {}).some((npc) => npc.thinking)).toBe(true);
    host.receive({ type: "save", slot: "manual-1" });
    const data = of("saved").at(-1)?.data ?? "";
    host.receive({ type: "load", data });
    const loaded = host.world();
    expect(
      Object.values(loaded?.npcs ?? {}).every((npc) => !npc.thinking && npc.thinkingSince === null),
    ).toBe(true);
    const snapshots = of("snapshot").length;
    gate.open();
    await host.idle();
    expect(host.world()).toBe(loaded);
    expect(of("snapshot")).toHaveLength(snapshots);
  });
});

it("autosaves once on the first tick crossing 06:00 without pausing play (321)", () => {
  const world = tick(startingWorld(42, "stolen-relic"), 1439),
    { host, of, steps } = setup({ world });
  host.receive(INIT);
  expect(of("autosaved")).toEqual([]);
  steps(10);
  expect(of("autosaved")).toHaveLength(1);
  const data = of("autosaved")[0]?.data ?? "",
    saved = deserializeSave(data);
  expect(saved.ok && saved.value.world.time).toEqual({ day: 2, minute: 360 });
  expect(of("snapshot").at(-1)?.snapshot.paused).toBe(false);
  steps(10);
  expect(of("autosaved")).toHaveLength(1);
  expect(host.world()?.time).toEqual({ day: 2, minute: 361 });
});

it("rebuilds the configured brain between calls while the clock keeps moving", async () => {
  const held = gated(createMockBrain(greeter));
  const posted: FromWorker[] = [];
  const configurations: string[] = [];
  const host = createWorkerHost({
    post: (message) => posted.push(message),
    logger: quiet,
    createBrain: (_id, configuration) => {
      configurations.push(configuration?.ollamaModel ?? "initial");
      return {
        brain: configuration ? createMockBrain(greeter) : held.brain,
        model: configuration?.ollamaModel ?? "initial",
      };
    },
  });
  host.receive(INIT);
  host.step();
  host.receive({
    type: "configureBrain",
    configuration: {
      provider: "ollama",
      ollamaUrl: "http://localhost:11434",
      ollamaModel: "replacement",
    },
  });
  for (let i = 0; i < 30; i++) host.step();
  expect(configurations).toEqual(["initial"]);
  expect(toTotalMinutes(host.world()!.time)).toBeGreaterThan(360);
  held.open();
  await host.idle();
  expect(configurations).toEqual(["initial", "replacement"]);
  expect(posted).toContainEqual({ type: "brainConfigured", model: "replacement" });
  host.step();
  await host.idle();
});
it("keeps the old world and brain when a replacement cannot be built", () => {
  const posted: FromWorker[] = [];
  const host = createWorkerHost({
    post: (message) => posted.push(message),
    logger: quiet,
    createBrain: (_id, config) => {
      if (config) throw Error("unavailable provider");
      return { brain: createMockBrain(greeter), model: "initial" };
    },
  });
  host.receive(INIT);
  const before = host.world();
  host.receive({
    type: "configureBrain",
    configuration: {
      provider: "cloud",
      ollamaUrl: "http://localhost:11434",
      ollamaModel: "unused",
    },
  });
  expect(host.world()).toBe(before);
  expect(posted).toContainEqual({ type: "brainConfigureFailed", message: "unavailable provider" });
});

it("acknowledges preset values without changing the current world", () => {
  const { host, of } = setup();
  host.receive(INIT);
  const before = host.world();
  host.receive({ type: "configurePerformance", preset: "low" });
  expect(host.world()).toBe(before);
  expect(of("performanceConfigured").at(-1)).toEqual({
    type: "performanceConfigured",
    profile: { memories: 4, thinkGapMinutes: 60, conversationTurns: 4, quickReplies: false },
  });
});

it("publishes a speed change immediately while paused without advancing time", () => {
  const { host, of } = setup();
  host.receive(INIT);
  host.receive({ type: "pause" });
  const before = host.world()!.time;
  host.receive({ type: "setSpeed", minutesPerSecond: 2 });
  expect(of("snapshot").at(-1)?.snapshot).toMatchObject({ speed: 2, paused: true, time: before });
});
