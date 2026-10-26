import { afterEach, describe, expect, it, vi } from "vitest";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { LocationId, NpcId } from "@shared/ids";
import type { WorldEvent } from "@sim/events";
import { STARTER_NPCS } from "@content/npcs";
import { starterLocations } from "@content/locations";
import { createSimClient } from "@bridge/sim-client";
import { createWorkerHost } from "@bridge/worker-host";
import { startingWorld } from "@bridge/starting-world";
import type { WorldState } from "@sim/world";
import { createLogger } from "@shared/logger";
import { testGame, type TestGame, type TestWorker } from "../test-context";
import { loadGlbFile, storeLayoutVillage } from "../map/test-village";
import { createWorldState, type WorldGameState } from "../states/world-state";
import { pageSeconds, paginate } from "../bubbles/speech-text";

// Phase 17 end to end, without a GPU: the layout village, the three villager models and the real sim worker in this
// thread, stepped 100 ms at a time with the real time faked to match, so routines send villagers out of their homes.

let game: TestGame | undefined;
afterEach(() => {
  game?.dispose();
  game = undefined;
  vi.restoreAllMocks();
});

const INDOORS = new Set(starterLocations.filter((l) => l.indoors).map((l) => l.id as string));

/**
 * The real worker host in this thread, starting from `start` (the mock brain keeps villagers at home doing their
 * routine, so a test that needs a walk scripts one).
 */
function scriptedWorker(start: (world: WorldState) => WorldState): TestWorker {
  const quiet = createLogger("test", { sink: () => {} });
  const worker: TestWorker = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage: (message) => host.receive(structuredClone(message)),
    terminate: () => {
      worker.terminated = true;
    },
    host: undefined as unknown as TestWorker["host"],
    terminated: false,
  };
  const host = createWorkerHost({
    post: (message) =>
      worker.onmessage?.({ data: structuredClone(message) } as MessageEvent<unknown>),
    startingWorld: (seed, mystery) => start(startingWorld(seed, mystery, "starter")),
    logger: quiet,
  });
  worker.host = host;
  return worker;
}

/** Tom's plan at the start: out of his cottage to the square, then on to the river. */
function tomWalks(world: WorldState): WorldState {
  const tom = world.npcs["npc:tom" as NpcId]!;
  return {
    ...world,
    npcs: {
      ...world.npcs,
      [tom.id]: {
        ...tom,
        plan: [
          { type: "move_to", to: "loc:square" as LocationId },
          { type: "move_to", to: "loc:river" as LocationId },
        ],
      },
    },
  };
}

async function villageWorld(script?: (world: WorldState) => WorldState): Promise<{
  world: WorldGameState;
  step: (n?: number) => Promise<void>;
  events: WorldEvent[];
}> {
  game = testGame();
  const { assets, scene } = game.context;
  await storeLayoutVillage(assets, scene);
  assets.setModel("player", await loadGlbFile(scene, "assets/art/characters/player.glb"));
  for (const npc of STARTER_NPCS)
    assets.setModel(
      npc.look!.modelKey,
      await loadGlbFile(scene, `assets/art/characters/${npc.look!.modelKey}.glb`),
    );
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const worker = script ? scriptedWorker(script) : null;
  const context = worker
    ? {
        ...game.context,
        createSimClient: () =>
          createSimClient({ createWorker: () => worker, logger: game!.context.logger }),
      }
    : game.context;
  const world = createWorldState({ ...context, start: { ...context.start, cast: "starter" } });
  await world.enter();
  const events: WorldEvent[] = [];
  world.services!.sim.onEvents((batch) => events.push(...batch));
  const host = (worker ?? game.workers[0]!).host;
  // One 100 ms step at a time, letting the step's round of (mock) model work finish, as real time would.
  const step = async (n = 1) => {
    for (let i = 0; i < n; i += 1) {
      host.step();
      await host.idle();
      now += 100;
      world.services!.villagers!.update(0.1);
    }
  };
  return { world, step, events };
}

describe("villagers on screen (phase 17)", () => {
  it("keeps every page of nearby speech visible when the speaker arrives indoors", async () => {
    const tomId = "npc:tom" as NpcId;
    const square = "loc:square" as LocationId;
    const tavern = "loc:tavern" as LocationId;
    const { world } = await villageWorld((start) => ({
      ...start,
      npcs: { ...start.npcs, [tomId]: { ...start.npcs[tomId]!, location: square } },
    }));
    const { villagers, player, places, latest } = world.services!;
    const tom = villagers!.actors.get(tomId)!;
    const text =
      "I saw someone near the chapel last night, carrying a lantern. They hurried toward the river before I could see who it was.";
    const pages = paginate(text);
    expect(pages.length).toBeGreaterThan(1);
    // A said/arrival batch can put the speaker at a door before their speech has been read.
    player!.position.copyFrom(places!.spawns.doors.get(tavern)!.position);
    villagers!.events([
      {
        type: "said",
        id: "evt:9001" as WorldEvent["id"],
        actorId: tomId,
        locationId: square,
        time: latest!.time,
        text,
        toId: null,
      },
      {
        type: "moved",
        id: "evt:9002" as WorldEvent["id"],
        actorId: tomId,
        locationId: square,
        time: latest!.time,
        to: tavern,
        minutes: 0,
      },
    ]);
    for (let page = 0; page < pages.length; page += 1) {
      expect(villagers!.bubbles.view(tomId)).toMatchObject({ page: page + 1, lines: pages[page] });
      villagers!.update(pageSeconds(pages[page]!));
      expect(tom.opacity).toBe(1);
    }
    expect(villagers!.bubbles.view(tomId)).toBeNull();
    villagers!.update(1);
    expect(tom.opacity).toBe(0);
    expect(tom.root.isEnabled()).toBe(false);
    // Departing later makes him visible again, so going inside hasn't removed the actor.
    villagers!.events([
      {
        type: "moved",
        id: "evt:9003" as WorldEvent["id"],
        actorId: tomId,
        locationId: tavern,
        time: latest!.time,
        to: square,
        minutes: 5,
      },
    ]);
    villagers!.update(1);
    expect(tom.opacity).toBe(1);
    expect(tom.root.isEnabled()).toBe(true);
    world.exit();
  }, 60_000);

  it("puts one model per villager at their place, hidden at the door while at home (238, 250)", async () => {
    const { world, step } = await villageWorld();
    await step(3); // the first snapshot
    const villagers = world.services!.villagers!;
    const places = world.services!.places!;
    expect([...villagers.actors.keys()].sort()).toEqual(["npc:elda", "npc:mara", "npc:tom"]);
    for (const [id, actor] of villagers.actors) {
      const location = villagers.moves.locationOf(id)!;
      expect(INDOORS.has(location), `${id} starts at home`).toBe(true);
      const door = places.spawns.doors.get(location)!;
      expect(Vector3.Distance(actor.position, door.position), id).toBeLessThan(0.01);
      expect(actor.opacity, id).toBe(0);
      expect(actor.root.isEnabled()).toBe(false);
      // About 1.6 m tall, shared geometry, its own animation groups.
      const bounds = actor.root.getHierarchyBoundingVectors(true);
      expect(bounds.max.y - bounds.min.y).toBeCloseTo(1.6, 1);
      expect(actor.animator?.standingClip).toBe("idle");
    }
    world.exit();
    expect(game!.context.scene.meshes).toHaveLength(0);
    expect(game!.context.scene.animationGroups).toHaveLength(0);
  }, 60_000);

  it("walks a villager out when the sim says, on time, and stops them mid-step when paused (241, 251)", async () => {
    const { world, step, events } = await villageWorld(tomWalks);
    const { sim, villagers } = world.services!;
    sim.setSpeed(10);
    await step(3);
    const start = (e: WorldEvent): e is Extract<WorldEvent, { type: "moved" }> =>
      e.type === "moved" && e.actorId.startsWith("npc:") && e.minutes > 0;
    for (let i = 0; i < 100 && !events.some(start); i += 1) await step();
    const move = events.find(start);
    expect(move, "a villager set off").toBeDefined();
    const id = move!.actorId as NpcId;
    const actor = villagers!.actors.get(id)!;
    expect(villagers!.moves.isWalking(id)).toBe(true);
    await step(5);
    expect(actor.opacity).toBeGreaterThan(0);
    expect(actor.animator!.walkWeight).toBeGreaterThan(0);
    // Pause mid-walk: the model and its clips hold.
    sim.pause();
    await step(3);
    const held = actor.position.clone();
    const ratio = actor.animator!.walkWeight;
    await step(10);
    expect(actor.position.equals(held)).toBe(true);
    expect(actor.animator!.walkWeight).toBe(ratio);
    expect(
      game!.context.scene.animationGroups
        .filter((g) => g.name.startsWith(id) && g.isPlaying)
        .every((g) => g.speedRatio === 0),
    ).toBe(true);
    sim.resume();
    // Arrives when the sim says: once the render clock reaches the walk's end, the model stands at its anchor of the
    // square, with no snap needed, and `arrived` comes then (he sets off for the river in the same batch).
    const end = move!.time.minute + move!.minutes;
    const arrival = (e: WorldEvent) =>
      e.type === "arrived" && e.actorId === id && e.locationId === move!.to;
    const anchors = world.services!.places!.spawns.anchors.get(move!.to)!;
    const distance = () =>
      Math.min(...anchors.map((s) => Vector3.Distance(actor.position, s.position)));
    let previous = Infinity;
    let atEnd: number | null = null;
    for (let i = 0; i < 300 && atEnd === null; i += 1) {
      await step();
      if (villagers!.clock.minutes(performance.now()) >= end) atEnd = distance();
      else {
        // Closing in steadily on the way.
        expect(distance()).toBeLessThanOrEqual(previous + 0.01);
        previous = distance();
      }
    }
    expect(atEnd).not.toBeNull();
    expect(atEnd!).toBeLessThan(0.5);
    await step();
    expect(events.some(arrival)).toBe(true);
    // The path was asked once per walk, and repeated walks reuse it.
    expect(villagers!.paths.stats.computed).toBeGreaterThan(0);
    world.exit();
  }, 120_000);
});
