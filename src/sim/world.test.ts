import { describe, expect, expectTypeOf, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import type { ContainsNonPlain } from "@shared/plain-data";
import { restoreRng } from "@shared/rng";
import { sortedKeys } from "@shared/records";
import { starterLocations } from "@content/locations";
import { STARTER_NPCS } from "@content/npcs";
import { starterObjects, starterPlacements } from "@content/objects";
import { starterWorld, starterWorldInput } from "./test-world";
import { createWorld, PLAYER_START, START_TIME, type WorldState } from "./world";

describe("WorldState", () => {
  it("contains no classes, functions, Maps, or Sets", () => {
    expectTypeOf<ContainsNonPlain<WorldState>>().toEqualTypeOf<false>();
  });

  it("has exactly the fields the spec lists, with locations inside the graph", () => {
    expect(sortedKeys(starterWorld())).toEqual([
      "claimCounts",
      "claimsCheckedUpTo",
      "conversationCooldowns",
      "conversations",
      "counters",
      "events",
      "facts",
      "graph",
      "journal",
      "knowledge",
      "lies",
      "memories",
      "mystery",
      "npcs",
      "objects",
      "observedUpTo",
      "outcome",
      "placements",
      "player",
      "refereeCalls",
      "reflections",
      "relationships",
      "rngState",
      "rumors",
      "secrets",
      "time",
      "useRules",
    ]);
    expect(sortedKeys(starterWorld().graph)).toEqual(["locations", "neighbors"]);
  });

  it("does not store inventories or container contents", () => {
    expectTypeOf<"inventory">().not.toExtend<keyof WorldState>();
    expectTypeOf<"contents">().not.toExtend<keyof WorldState>();
  });

  it("round-trips through JSON unchanged", () => {
    const world = starterWorld();
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
  });
});

describe("createWorld", () => {
  it("starts at Day 1, 06:00", () => {
    expect(START_TIME).toEqual({ day: 1, minute: 360 });
    expect(starterWorld().time).toEqual(START_TIME);
  });

  it("places every villager at home, idle, and due to think", () => {
    const world = starterWorld();
    expect(sortedKeys(world.npcs)).toEqual(["npc:elda", "npc:mara", "npc:tom"]);
    for (const profile of STARTER_NPCS) {
      const npc = world.npcs[profile.id];
      expect(npc?.location, profile.id).toBe(profile.homeId);
      expect(npc?.activity).toBe("idle");
      expect(npc?.busyUntil).toBeNull();
      expect(npc?.nextThinkAt).toEqual(START_TIME);
    }
  });

  it("places the player at the square", () => {
    expect(PLAYER_START).toBe("loc:square");
    expect(starterWorld().player).toEqual({
      id: "player",
      location: "loc:square",
      activity: "idle",
      busyUntil: null,
      pending: null,
    });
  });

  it("lets the input choose another starting place for the player", () => {
    const world = createWorld({ ...starterWorldInput(), playerStart: locationId("loc:tavern") });
    expect(world.player.location).toBe("loc:tavern");
  });

  it("builds the graph, objects, and placements from content", () => {
    const world = starterWorld();
    expect(sortedKeys(world.graph.locations)).toEqual(starterLocations.map((l) => l.id).sort());
    expect(sortedKeys(world.objects)).toHaveLength(starterObjects.length);
    expect(world.placements).toEqual(starterPlacements);
    expect(world.events).toEqual([]);
  });

  it("starts the id counters at zero", () => {
    expect(starterWorld().counters).toEqual({ evt: 0, mem: 0, fact: 0, conv: 0, rumor: 0 });
  });

  it("takes the RNG state from the seed", () => {
    const world = starterWorld(42);
    expect(world.rngState).toHaveLength(4);
    expect(restoreRng(world.rngState).state()).toEqual(world.rngState);
    expect(starterWorld(43).rngState).not.toEqual(world.rngState);
  });

  it("makes two worlds with the same seed deep-equal", () => {
    expect(starterWorld(7)).toEqual(starterWorld(7));
  });

  it("makes worlds with different seeds differ only in RNG state", () => {
    const a = starterWorld(1);
    const b = starterWorld(2);
    expect({ ...a, rngState: [] }).toEqual({ ...b, rngState: [] });
    expect(a.rngState).not.toEqual(b.rngState);
  });

  it("shares no objects with its input", () => {
    const input = starterWorldInput();
    const world = createWorld(input);
    expect(world.placements).not.toBe(input.placements);
    const rope = input.objects.find((object) => object.id === objectId("obj:rope"));
    expect(world.objects[objectId("obj:rope")]).toEqual(rope);
    expect(world.objects[objectId("obj:rope")]).not.toBe(rope);
    expect(world.npcs[npcId("npc:mara")]).not.toBe(STARTER_NPCS[0]);
    const before = structuredClone(input);
    createWorld(input);
    expect(input).toEqual(before);
  });
});

describe("createWorld rejects inconsistent content", () => {
  const create = (overrides: Partial<ReturnType<typeof starterWorldInput>>) => () =>
    createWorld({ ...starterWorldInput(), ...overrides });

  it("lists every problem in one error", () => {
    expect(
      create({
        seed: 1.5,
        playerStart: locationId("loc:nowhere"),
        placements: {
          ...starterPlacements,
          [objectId("obj:ghost")]: { at: locationId("loc:square") },
        },
        npcs: [...STARTER_NPCS, { ...STARTER_NPCS[0]!, homeId: locationId("loc:atlantis") }],
      }),
    ).toThrow(
      /seed must be an integer[\s\S]*duplicate npc npc:mara[\s\S]*player's start loc:nowhere[\s\S]*obj:ghost is placed but is not a known object/,
    );
  });

  it("rejects a bad graph", () => {
    expect(
      create({
        edges: [{ from: locationId("loc:square"), to: locationId("loc:atlantis"), minutes: 5 }],
      }),
    ).toThrow(/unknown location loc:atlantis/);
  });

  it("rejects an unknown home", () => {
    const stranded = { ...STARTER_NPCS[1]!, homeId: locationId("loc:atlantis") };
    expect(create({ npcs: [STARTER_NPCS[0]!, stranded] })).toThrow(
      "npc:tom has unknown home loc:atlantis",
    );
  });

  it("rejects duplicate objects and objects without a placement", () => {
    expect(create({ objects: [...starterObjects, starterObjects[0]!] })).toThrow(
      "duplicate object obj:relic",
    );
    expect(create({ objects: starterObjects.slice(0, 3), placements: {} })).toThrow(
      /obj:relic has no placement/,
    );
  });

  it("rejects an object held by a villager who does not exist", () => {
    expect(create({ npcs: [STARTER_NPCS[1]!, STARTER_NPCS[2]!] })).toThrow(
      "obj:chapel-key is held by unknown npc:mara",
    );
  });
});
