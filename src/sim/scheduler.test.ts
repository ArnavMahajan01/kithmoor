import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import type { GameTime } from "./clock";
import { dueThinkers, tick } from "./scheduler";
import { starterWorld } from "./test-world";
import type { WorldState } from "./world";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const at = (minute: number, day = 1): GameTime => ({ day, minute });

function withNpc(
  world: WorldState,
  id: typeof mara,
  changes: Partial<WorldState["npcs"][typeof mara]>,
) {
  const npc = world.npcs[id];
  if (!npc) throw new Error(`no ${id}`);
  return { ...world, npcs: { ...world.npcs, [id]: { ...npc, ...changes } } } as WorldState;
}

describe("tick", () => {
  it("advances the clock and rolls over midnight", () => {
    const world = starterWorld();
    expect(tick(world, 30).time).toEqual(at(390));
    expect(tick(world, 0).time).toEqual(at(360));
    expect(tick(tick(world, 1080), 30).time).toEqual(at(30, 2));
  });

  it("rejects negative or fractional minutes", () => {
    expect(() => tick(starterWorld(), -1)).toThrow(RangeError);
    expect(() => tick(starterWorld(), 0.5)).toThrow(RangeError);
  });

  it("completes actions that have finished and frees the actor", () => {
    let world = withNpc(starterWorld(), mara, { busyUntil: at(390), activity: "walking" });
    expect(tick(world, 29).npcs[mara]).toMatchObject({ busyUntil: at(390), activity: "walking" });
    expect(tick(world, 30).npcs[mara]).toMatchObject({ busyUntil: null, activity: "idle" });
    expect(tick(world, 100).npcs[mara]).toMatchObject({ busyUntil: null, activity: "idle" });
    world = { ...world, player: { ...world.player, busyUntil: at(361), activity: "digging" } };
    expect(tick(world, 1).player).toMatchObject({ busyUntil: null, activity: "idle" });
  });

  it("leaves other actors and the rest of the world alone", () => {
    const world = withNpc(starterWorld(), mara, { busyUntil: at(390), activity: "walking" });
    const next = tick(world, 30);
    // Tom only changes by getting hungrier and more tired as the half hour passes.
    const before = world.npcs[tom]!;
    expect({ ...next.npcs[tom], energy: before.energy, hunger: before.hunger }).toEqual(before);
    expect(next.placements).toEqual(world.placements);
    expect(next.graph).toBe(world.graph);
    expect(next.events).toBe(world.events);
  });

  it("does not change the world it was given", () => {
    const world = withNpc(starterWorld(), mara, { busyUntil: at(390) });
    const before = structuredClone(world);
    tick(world, 60);
    expect(world).toEqual(before);
  });

  it("is deterministic", () => {
    const world = withNpc(starterWorld(), mara, { busyUntil: at(400), activity: "walking" });
    expect(tick(world, 45)).toEqual(tick(structuredClone(world), 45));
    expect(tick(tick(world, 20), 25)).toEqual(tick(world, 45));
  });

  it("checks the invariants after the tick in dev and tests, and can skip them", () => {
    const broken: WorldState = {
      ...starterWorld(),
      placements: {
        ...starterWorld().placements,
        [objectId("obj:lantern")]: { at: locationId("loc:nowhere") },
      },
    };
    expect(() => tick(broken, 1)).toThrow(/obj:lantern is at unknown location loc:nowhere/);
    expect(tick(broken, 1, { checkInvariants: false }).time).toEqual(at(361));
  });
});

describe("dueThinkers", () => {
  it("lists every villager at the start, in id order", () => {
    expect(dueThinkers(starterWorld())).toEqual([elda, mara, tom]);
  });

  it("leaves out villagers whose think time is still ahead", () => {
    let world = withNpc(starterWorld(), mara, { nextThinkAt: at(361) });
    expect(dueThinkers(world)).toEqual([elda, tom]);
    expect(dueThinkers(tick(world, 1))).toEqual([elda, mara, tom]);
    world = withNpc(world, tom, { nextThinkAt: at(0, 2) });
    expect(dueThinkers(world)).toEqual([elda]);
  });

  it("includes villagers whose think time has passed", () => {
    expect(dueThinkers(withNpc(starterWorld(), mara, { nextThinkAt: at(100) }))).toContain(mara);
  });

  it("leaves out villagers who are busy, until their action ends", () => {
    const world = withNpc(starterWorld(), tom, { busyUntil: at(380), activity: "walking" });
    expect(dueThinkers(world)).toEqual([elda, mara]);
    expect(dueThinkers(tick(world, 19))).toEqual([elda, mara]);
    expect(dueThinkers(tick(world, 20))).toEqual([elda, mara, tom]);
  });

  it("leaves out villagers who are waiting on a model call", () => {
    const world = withNpc(starterWorld(), mara, { thinking: true, thinkingSince: at(360) });
    expect(dueThinkers(world)).toEqual([elda, tom]);
    expect(dueThinkers(withNpc(world, mara, { thinking: false, thinkingSince: null }))).toContain(
      mara,
    );
  });

  it("treats a busy time that has already passed as not busy", () => {
    expect(dueThinkers(withNpc(starterWorld(), tom, { busyUntil: at(300) }))).toContain(tom);
  });

  it("breaks ties by id whatever order villagers were added in", () => {
    const world = starterWorld();
    const reversed: WorldState = {
      ...world,
      npcs: { [tom]: world.npcs[tom]!, [mara]: world.npcs[mara]!, [elda]: world.npcs[elda]! },
    };
    expect(dueThinkers(reversed)).toEqual([elda, mara, tom]);
  });

  it("does not change the world", () => {
    const world = starterWorld();
    const before = structuredClone(world);
    dueThinkers(world);
    expect(world).toEqual(before);
  });
});
