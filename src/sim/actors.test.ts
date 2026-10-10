import { describe, expect, expectTypeOf, it } from "vitest";
import { locationId, npcId, type NpcId } from "@shared/ids";
import {
  actorsAt,
  ActorIdSchema,
  getActor,
  IDLE_ACTIVITY,
  isBusy,
  PLAYER,
  type ActorId,
  type ActorState,
  type ActorWorld,
} from "./actors";

const square = locationId("loc:square");
const tavern = locationId("loc:tavern");
const chapel = locationId("loc:chapel");
const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");

const actor = (id: ActorId, location = square, extra: Partial<ActorState> = {}): ActorState => ({
  id,
  location,
  activity: IDLE_ACTIVITY,
  busyUntil: null,
  pending: null,
  ...extra,
});

const world: ActorWorld = {
  npcs: {
    [tom]: actor(tom, square),
    [mara]: actor(mara, chapel),
    [elda]: actor(elda, square),
  },
  player: actor(PLAYER, square),
};

describe("actorsAt", () => {
  it("returns exactly the actors at a location, sorted by id", () => {
    expect(actorsAt(world, square).map((a) => a.id)).toEqual([elda, tom, PLAYER]);
    expect(actorsAt(world, chapel).map((a) => a.id)).toEqual([mara]);
  });

  it("returns nobody for an empty location", () => {
    expect(actorsAt(world, tavern)).toEqual([]);
  });

  it("finds the player alone at a location", () => {
    const moved: ActorWorld = { ...world, player: actor(PLAYER, tavern) };
    expect(actorsAt(moved, tavern).map((a) => a.id)).toEqual([PLAYER]);
    expect(actorsAt(moved, square).map((a) => a.id)).toEqual([elda, tom]);
  });

  it("returns the same order whatever order the villagers were added in", () => {
    const reversed: ActorWorld = {
      ...world,
      npcs: { [elda]: actor(elda), [mara]: actor(mara, chapel), [tom]: actor(tom) },
    };
    expect(actorsAt(reversed, square)).toEqual(actorsAt(world, square));
  });

  it("does not change the world", () => {
    const before = structuredClone(world);
    actorsAt(world, square);
    expect(world).toEqual(before);
  });
});

describe("getActor", () => {
  it("finds villagers and the player by id", () => {
    expect(getActor(world, tom)?.id).toBe(tom);
    expect(getActor(world, PLAYER)?.id).toBe(PLAYER);
    expect(getActor(world, npcId("npc:nobody"))).toBeUndefined();
  });
});

describe("isBusy", () => {
  const now = { day: 1, minute: 400 };

  it("is false with no busy time or once it has passed", () => {
    expect(isBusy(actor(tom), now)).toBe(false);
    expect(isBusy(actor(tom, square, { busyUntil: { day: 1, minute: 399 } }), now)).toBe(false);
    expect(isBusy(actor(tom, square, { busyUntil: now }), now)).toBe(false);
  });

  it("is true until the busy time", () => {
    expect(isBusy(actor(tom, square, { busyUntil: { day: 1, minute: 401 } }), now)).toBe(true);
    expect(isBusy(actor(tom, square, { busyUntil: { day: 2, minute: 0 } }), now)).toBe(true);
  });
});

describe("ActorIdSchema", () => {
  it("accepts villagers and the player, and nothing else", () => {
    expect(ActorIdSchema.safeParse("npc:mara").success).toBe(true);
    expect(ActorIdSchema.safeParse("player").success).toBe(true);
    expect(ActorIdSchema.safeParse("obj:mara").success).toBe(false);
    expect(ActorIdSchema.safeParse("Player").success).toBe(false);
  });

  it("types ids as NpcId or the player literal", () => {
    expectTypeOf<ActorId>().toEqualTypeOf<NpcId | "player">();
  });
});

describe("actor state", () => {
  it("is plain data", () => {
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
  });
});
