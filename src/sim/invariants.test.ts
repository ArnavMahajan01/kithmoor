import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { PLAYER } from "./actors";
import { appendEvent } from "./event-log";
import { assertInvariants, checkInvariants } from "./invariants";
import type { Placements } from "./placement";
import { starterWorld } from "./test-world";
import type { WorldState } from "./world";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const reliquary = objectId("obj:reliquary");
const basket = objectId("obj:basket");
const lantern = objectId("obj:lantern");
const square = locationId("loc:square");

const withPlacements = (world: WorldState, changes: Placements): WorldState => ({
  ...world,
  placements: { ...world.placements, ...changes },
});

describe("checkInvariants", () => {
  it("finds nothing wrong with a fresh starter world", () => {
    expect(checkInvariants(starterWorld())).toEqual([]);
    expect(() => assertInvariants(starterWorld())).not.toThrow();
  });

  it("finds nothing wrong after normal changes", () => {
    let world = starterWorld();
    world = appendEvent(world, {
      type: "waited",
      time: { day: 1, minute: 360 },
      actorId: mara,
      locationId: locationId("loc:cottage-mara"),
      minutes: 5,
      activity: "waiting",
    });
    world = withPlacements(world, { [lantern]: { heldBy: PLAYER } });
    expect(checkInvariants(world)).toEqual([]);
  });

  it("reports an object with no placement and a placement with no object", () => {
    const world = starterWorld();
    const broken: WorldState = {
      ...world,
      objects: {
        ...world.objects,
        [objectId("obj:orphan")]: { ...world.objects[lantern]!, id: objectId("obj:orphan") },
      },
      placements: { ...world.placements, [objectId("obj:ghost")]: { at: square } },
    };
    expect(checkInvariants(broken)).toEqual([
      "obj:ghost is placed but is not a known object",
      "obj:orphan has no placement",
    ]);
  });

  it("reports a placement cycle", () => {
    const broken = withPlacements(starterWorld(), {
      [reliquary]: { inside: basket },
      [basket]: { inside: reliquary },
    });
    expect(checkInvariants(broken)).toEqual([
      "placement cycle: obj:basket is inside obj:reliquary is inside obj:basket",
    ]);
  });

  it("reports an actor at an unknown location, for villagers and the player", () => {
    const world = starterWorld();
    const broken: WorldState = {
      ...world,
      npcs: { ...world.npcs, [tom]: { ...world.npcs[tom]!, location: locationId("loc:atlantis") } },
      player: { ...world.player, location: locationId("loc:nowhere") },
    };
    expect(checkInvariants(broken)).toEqual([
      "npc:tom is at unknown location loc:atlantis",
      "player is at unknown location loc:nowhere",
    ]);
  });

  it("reports a state filed under the wrong id", () => {
    const world = starterWorld();
    const broken: WorldState = {
      ...world,
      npcs: { ...world.npcs, [tom]: { ...world.npcs[tom]!, id: mara } },
    };
    expect(checkInvariants(broken)).toEqual(["villager npc:tom has a state with id npc:mara"]);
  });

  it("reports a carry limit exceeded, but not one at the limit", () => {
    const items = ["lantern", "ale-mug", "knife", "shovel", "rope", "candle", "prayer-book"].map(
      (name) => objectId(`obj:${name}`),
    );
    const tomHolds = (count: number): Placements =>
      Object.fromEntries(items.slice(0, count).map((id) => [id, { heldBy: tom }]));
    expect(checkInvariants(withPlacements(starterWorld(), tomHolds(6)))).toEqual([]);
    expect(checkInvariants(withPlacements(starterWorld(), tomHolds(7)))).toEqual([
      "npc:tom carries 7 items but the limit is 6",
    ]);
  });

  it("reports a walk that is inconsistent", () => {
    const world = starterWorld();
    const mara_ = world.npcs[mara]!;
    const pending = { type: "move_to" as const, from: locationId("loc:cottage-mara"), to: square };
    const broken = (changes: object): WorldState => ({
      ...world,
      npcs: { ...world.npcs, [mara]: { ...mara_, ...changes } },
    });
    expect(checkInvariants(broken({ pending }))).toEqual([
      "npc:mara has a pending move but is not busy",
    ]);
    expect(
      checkInvariants(broken({ pending, busyUntil: { day: 1, minute: 400 }, location: square })),
    ).toEqual(["npc:mara is mid-move from loc:cottage-mara but is at loc:square"]);
    expect(
      checkInvariants(
        broken({
          pending: { ...pending, to: locationId("loc:atlantis") },
          busyUntil: { day: 1, minute: 400 },
        }),
      ),
    ).toEqual(["npc:mara is moving to unknown location loc:atlantis"]);
    expect(checkInvariants(broken({ pending, busyUntil: { day: 1, minute: 400 } }))).toEqual([]);
  });

  it("reports energy or hunger outside 0–100, including NaN", () => {
    const world = starterWorld();
    const set = (changes: object): WorldState => ({
      ...world,
      npcs: { ...world.npcs, [mara]: { ...world.npcs[mara]!, ...changes } },
    });
    expect(checkInvariants(set({ energy: -1 }))).toEqual(["npc:mara has energy -1, outside 0–100"]);
    expect(checkInvariants(set({ hunger: 101 }))).toEqual([
      "npc:mara has hunger 101, outside 0–100",
    ]);
    expect(checkInvariants(set({ energy: NaN }))).toEqual([
      "npc:mara has energy NaN, outside 0–100",
    ]);
    expect(checkInvariants(set({ energy: 0, hunger: 100 }))).toEqual([]);
  });

  it("reports a plan longer than the limit", () => {
    const world = starterWorld();
    const step = { type: "wait" as const, minutes: 5 };
    const long: WorldState = {
      ...world,
      npcs: {
        ...world.npcs,
        [mara]: { ...world.npcs[mara]!, plan: Array.from({ length: 6 }, () => step) },
      },
    };
    expect(checkInvariants(long)).toEqual(["npc:mara has a plan of 6 steps; the most is 5"]);
  });

  it("reports too many goals, too many remembered intents, and a bad fallback count", () => {
    const world = starterWorld();
    const npc = world.npcs[mara]!;
    const bad = (changes: Partial<typeof npc>): WorldState => ({
      ...world,
      npcs: { ...world.npcs, [mara]: { ...npc, ...changes } },
    });
    expect(checkInvariants(bad({ goals: ["a", "b", "c", "d", "e", "f"] }))).toEqual([
      "npc:mara has 6 goals; the most is 5",
    ]);
    expect(checkInvariants(bad({ goals: ["a", "b", "c", "d", "e"] }))).toEqual([]);
    expect(checkInvariants(bad({ recentIntents: ["a", "b", "c", "d"] }))).toEqual([
      "npc:mara remembers 4 recent intents; the most is 3",
    ]);
    expect(checkInvariants(bad({ fallbacks: -1 }))).toEqual([
      "npc:mara has fallbacks -1; expected a whole number >= 0",
    ]);
    expect(checkInvariants(bad({ fallbacks: 1.5 }))).toHaveLength(1);
  });

  it("reports referee call counts that make no sense", () => {
    const world = starterWorld();
    const withCalls = (refereeCalls: WorldState["refereeCalls"]): WorldState => ({
      ...world,
      refereeCalls,
    });
    expect(checkInvariants(withCalls({ "1": { [mara]: 2 } }))).toEqual([]);
    expect(checkInvariants(withCalls({ "1": { [mara]: 0 } }))).toEqual([
      "npc:mara has 0 referee calls on day 1; expected a whole number >= 1",
    ]);
    expect(checkInvariants(withCalls({ "1": { [mara]: 1.5 } }))).toHaveLength(1);
    expect(checkInvariants(withCalls({ "1": { [npcId("npc:nobody")]: 1 } }))).toEqual([
      "referee calls are counted for unknown villager npc:nobody",
    ]);
    expect(checkInvariants(withCalls({ "9": { [mara]: 1 } }))).toEqual([
      'referee calls are counted for day "9", which is not a day that has started',
    ]);
    expect(checkInvariants(withCalls({ today: { [mara]: 1 } }))).toHaveLength(1);
  });

  it("reports an object held by someone who does not exist", () => {
    const broken = withPlacements(starterWorld(), { [lantern]: { heldBy: npcId("npc:nobody") } });
    expect(checkInvariants(broken)).toEqual(["obj:lantern is held by unknown npc:nobody"]);
  });

  it("reports event times that go backwards", () => {
    const world = starterWorld();
    const event = (id: string, minute: number) => ({
      type: "waited" as const,
      id: `evt:${id}` as WorldState["events"][number]["id"],
      time: { day: 1, minute },
      actorId: mara,
      locationId: square,
      minutes: 1,
      activity: "waiting",
    });
    const broken: WorldState = {
      ...world,
      events: [event("1", 400), event("2", 399), event("3", 500)],
    };
    expect(checkInvariants(broken)).toEqual([
      "event times go backwards: evt:1 at Day 1, 06:40 comes before evt:2 at Day 1, 06:39",
    ]);
  });

  it("reports every violation of a hand-broken world together", () => {
    const world = starterWorld();
    const broken: WorldState = {
      ...withPlacements(world, {
        [reliquary]: { inside: basket },
        [basket]: { inside: reliquary },
      }),
      player: { ...world.player, location: locationId("loc:nowhere") },
    };
    const violations = checkInvariants(broken);
    expect(violations).toHaveLength(2);
    expect(violations[0]).toMatch(/placement cycle/);
    expect(violations[1]).toBe("player is at unknown location loc:nowhere");
  });

  it("gives the same violations in the same order every time", () => {
    const broken = withPlacements(starterWorld(), { [lantern]: { heldBy: npcId("npc:nobody") } });
    expect(checkInvariants(broken)).toEqual(checkInvariants(structuredClone(broken)));
  });

  it("does not change the world", () => {
    const world = starterWorld();
    const before = structuredClone(world);
    checkInvariants(world);
    expect(world).toEqual(before);
  });
});

describe("assertInvariants", () => {
  it("throws one error listing every violation", () => {
    const broken = withPlacements(starterWorld(), {
      [reliquary]: { inside: basket },
      [basket]: { inside: reliquary },
      [lantern]: { heldBy: npcId("npc:nobody") },
    });
    expect(() => assertInvariants(broken)).toThrow(
      /World invariants violated:\n {2}- obj:lantern is held by unknown npc:nobody\n {2}- placement cycle/,
    );
  });
});
