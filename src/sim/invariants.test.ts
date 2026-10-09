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
