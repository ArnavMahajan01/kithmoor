import { describe, expect, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import { starterLocationEdges } from "@content/locations";
import { PLAYER } from "../actors";
import { assertInvariants } from "../invariants";
import { findRoute } from "../pathing";
import { perceive } from "../perception";
import { dueThinkers, tick } from "../scheduler";
import { scheduleNextThink } from "../think-schedule";
import { starterWorld, starterWorldInput } from "../test-world";
import { createWorld, type WorldState } from "../world";
import { checkMoveTo, execMoveTo } from "./move-to";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const square = locationId("loc:square");
const chapel = locationId("loc:chapel");
const tavern = locationId("loc:tavern");
const maraHome = locationId("loc:cottage-mara");
const at = (minute: number, day = 1) => ({ day, minute });

const walk = (world: WorldState, who: typeof mara | typeof PLAYER, to = square) => {
  const result = execMoveTo(world, who, to);
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
};

/** The starter village with one path changed to a different length. */
function withPath(a: string, b: string, minutes: number): WorldState {
  const edges = starterLocationEdges.map((edge) =>
    (edge.from === a && edge.to === b) || (edge.from === b && edge.to === a)
      ? { ...edge, minutes }
      : edge,
  );
  return createWorld({ ...starterWorldInput(), edges });
}

describe("checkMoveTo", () => {
  const world = starterWorld();

  it("returns the shortest route when the actor can go", () => {
    const check = checkMoveTo(world, mara, square);
    expect(check).toEqual({
      ok: true,
      value: { steps: [maraHome, chapel, square], minutes: 13 },
    });
    expect(check.ok && check.value).toEqual(
      (() => {
        const route = findRoute(world.graph, maraHome, square);
        return route.ok ? route.value : undefined;
      })(),
    );
  });

  it("rejects an unknown location (unknown_place)", () => {
    expect(checkMoveTo(world, mara, locationId("loc:atlantis"))).toEqual({
      ok: false,
      error: { code: "unknown_place", message: "You don't know where that is." },
    });
  });

  it("rejects going where the actor already is (already_there)", () => {
    expect(checkMoveTo(world, mara, maraHome)).toEqual({
      ok: false,
      error: { code: "already_there", message: "You are already at Mara's Cottage." },
    });
  });

  it("rejects a place with no way to it (unreachable)", () => {
    const island = locationId("loc:island");
    const cut: WorldState = {
      ...world,
      graph: {
        locations: {
          ...world.graph.locations,
          [island]: {
            id: island,
            name: "The Island",
            description: "A rock in the river.",
            tags: [],
            indoors: false,
          },
        },
        neighbors: { ...world.graph.neighbors, [island]: [] },
      },
    };
    expect(checkMoveTo(cut, mara, island)).toEqual({
      ok: false,
      error: { code: "unreachable", message: "You can't find a way to The Island." },
    });
  });

  it("rejects an actor who is still busy (busy)", () => {
    const walking = walk(world, mara, chapel).world;
    expect(checkMoveTo(walking, mara, square)).toMatchObject({
      ok: false,
      error: { code: "busy" },
    });
    const busyByHand = {
      ...world,
      npcs: { ...world.npcs, [tom]: { ...world.npcs[tom]!, busyUntil: at(400) } },
    };
    expect(checkMoveTo(busyByHand, tom, square)).toMatchObject({
      ok: false,
      error: { code: "busy" },
    });
  });

  it("covers every rejection code movement can produce", () => {
    const codes = new Set<string>();
    const collect = (result: ReturnType<typeof checkMoveTo>) => {
      if (!result.ok) codes.add(result.error.code);
    };
    collect(checkMoveTo(world, mara, locationId("loc:atlantis")));
    collect(checkMoveTo(world, mara, maraHome));
    collect(checkMoveTo(walk(world, mara, chapel).world, mara, square));
    expect([...codes].sort()).toEqual(["already_there", "busy", "unknown_place"]);
  });

  it("works for the player", () => {
    expect(checkMoveTo(world, PLAYER, chapel)).toMatchObject({ ok: true });
    expect(checkMoveTo(world, PLAYER, square)).toMatchObject({
      ok: false,
      error: { code: "already_there" },
    });
  });

  it("throws for an actor who does not exist, and does not change the world", () => {
    expect(() => checkMoveTo(world, npcId("npc:nobody"), square)).toThrow(RangeError);
    const before = structuredClone(world);
    checkMoveTo(world, mara, square);
    expect(world).toEqual(before);
  });
});

describe("execMoveTo", () => {
  const world = starterWorld();

  it("makes the actor busy until now plus the route's minutes, without moving them yet", () => {
    const { world: after } = walk(world, mara);
    const maraNow = after.npcs[mara]!;
    expect(maraNow.busyUntil).toEqual(at(373));
    expect(maraNow.pending).toEqual({ type: "move_to", from: maraHome, to: square });
    expect(maraNow.activity).toBe("walking to Village Square");
    expect(maraNow.location).toBe(maraHome);
  });

  it("emits one moved event, at the start, from where the actor was", () => {
    const outcome = walk(world, mara);
    expect(outcome.events).toEqual([
      {
        id: "evt:1",
        type: "moved",
        time: at(360),
        actorId: mara,
        locationId: maraHome,
        to: square,
        minutes: 13,
      },
    ]);
    expect(outcome.world.events).toEqual(outcome.events);
  });

  it("leaves everyone else and the rest of the world alone", () => {
    const { world: after } = walk(world, mara);
    expect(after.npcs[tom]).toBe(world.npcs[tom]);
    expect(after.placements).toBe(world.placements);
    expect(after.time).toBe(world.time);
  });

  it("returns the rejection and leaves the world untouched when the actor can't go", () => {
    const result = execMoveTo(world, mara, maraHome);
    expect(result).toMatchObject({ ok: false, error: { code: "already_there" } });
    const busy = walk(world, mara).world;
    const again = execMoveTo(busy, mara, chapel);
    expect(again).toMatchObject({ ok: false, error: { code: "busy" } });
    expect(busy.events).toHaveLength(1);
  });

  it("does not change the world it was given", () => {
    const before = structuredClone(world);
    walk(world, mara);
    expect(world).toEqual(before);
  });

  it("finishes at once when the route takes no time", () => {
    const quick = withPath("loc:tavern", "loc:cottage-elda", 0);
    const outcome = walk(quick, elda, tavern);
    expect(outcome.events.map((e) => e.type)).toEqual(["moved", "arrived"]);
    expect(outcome.world.npcs[elda]).toMatchObject({
      location: tavern,
      activity: "idle",
      busyUntil: null,
      pending: null,
    });
  });

  it("lets the player walk too", () => {
    const { world: after } = walk(world, PLAYER, chapel);
    expect(after.player.location).toBe(square);
    expect(after.player.pending).toEqual({ type: "move_to", from: square, to: chapel });
    expect(after.player.busyUntil).toEqual(at(368));
  });
});

describe("walking with the scheduler", () => {
  const started = walk(starterWorld(), mara).world; // Mara sets off for the square at 06:00; arrives 06:13

  it("changes the location only when the walk completes", () => {
    const almost = tick(started, 12);
    expect(almost.npcs[mara]!.location).toBe(maraHome);
    expect(almost.npcs[mara]!.busyUntil).toEqual(at(373));
    expect(almost.events).toHaveLength(1);

    const arrived = tick(almost, 1);
    expect(arrived.npcs[mara]).toMatchObject({
      location: square,
      activity: "idle",
      busyUntil: null,
      pending: null,
    });
  });

  it("emits arrived at the minute the walk ended, from where it began, at the destination", () => {
    const arrived = tick(started, 13);
    expect(arrived.events.at(-1)).toEqual({
      id: "evt:2",
      type: "arrived",
      time: at(373),
      actorId: mara,
      locationId: square,
      from: maraHome,
    });
  });

  it("stamps arrived with the end of the walk even when the tick jumps far past it", () => {
    const later = tick(started, 90);
    expect(later.time).toEqual(at(450));
    expect(later.events.at(-1)).toMatchObject({ type: "arrived", time: at(373) });
    expect(later.npcs[mara]!.location).toBe(square);
  });

  it("keeps events in time order when several walks end in one tick", () => {
    // Elda to the square takes 10 minutes and Mara 13, but Mara set off first.
    let world = started;
    world = walk(world, elda, square).world;
    const done = tick(world, 30);
    const arrivals = done.events.filter((e) => e.type === "arrived");
    expect(arrivals.map((e) => e.actorId)).toEqual([elda, mara]);
    expect(arrivals.map((e) => e.time)).toEqual([at(370), at(373)]);
    const times = done.events.map((e) => e.time.minute);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it("breaks ties between walks that end the same minute by id", () => {
    let world = starterWorld();
    world = walk(world, mara, chapel).world; // 5 minutes
    world = walk(world, elda, tavern).world; // 5 minutes
    const arrivals = tick(world, 5).events.filter((e) => e.type === "arrived");
    expect(arrivals.map((e) => e.actorId)).toEqual([elda, mara]);
  });

  it("keeps a walker out of the due list until they arrive", () => {
    const thinking = scheduleNextThink(started, mara, "plan_finished");
    expect(dueThinkers(thinking)).not.toContain(mara);
    expect(dueThinkers(tick(thinking, 12))).not.toContain(mara);
    expect(dueThinkers(tick(thinking, 13))).toContain(mara);
  });

  it("shows the villager their old surroundings until they arrive", () => {
    expect(perceive(tick(started, 12), mara).location).toBe(maraHome);
    expect(perceive(tick(started, 13), mara).location).toBe(square);
  });

  it("keeps the world valid the whole way (the tick checks the invariants in tests)", () => {
    let world = started;
    for (let i = 0; i < 15; i++) {
      world = tick(world, 1);
      expect(() => assertInvariants(world)).not.toThrow();
    }
  });

  it("lets a villager walk again straight after arriving", () => {
    const arrived = tick(started, 13);
    expect(execMoveTo(arrived, mara, chapel)).toMatchObject({ ok: true });
  });

  it("is deterministic", () => {
    expect(tick(started, 40)).toEqual(tick(structuredClone(started), 40));
    expect(tick(tick(started, 5), 35)).toEqual(tick(started, 40));
  });

  it("completes a player's walk too", () => {
    const player = walk(starterWorld(), PLAYER, chapel).world;
    const done = tick(player, 8);
    expect(done.player).toMatchObject({ location: chapel, busyUntil: null, pending: null });
    expect(done.events.at(-1)).toMatchObject({
      type: "arrived",
      actorId: PLAYER,
      locationId: chapel,
    });
  });
});
