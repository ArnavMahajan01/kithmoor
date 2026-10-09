import { describe, expect, it } from "vitest";
import {
  locationId,
  npcId,
  objectId,
  type LocationId,
  type NpcId,
  type ObjectId,
} from "@shared/ids";
import { PLAYER } from "./actors";
import { appendEvent } from "./event-log";
import type { NewEvent } from "./events";
import type { Placement } from "./placement";
import { perceive, visibleObjectsAt } from "./perception";
import { starterWorld } from "./test-world";
import type { WorldState } from "./world";

const chapel = locationId("loc:chapel");
const river = locationId("loc:river");
const tavern = locationId("loc:tavern");
const square = locationId("loc:square");
const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const relic = objectId("obj:relic");
const reliquary = objectId("obj:reliquary");
const ring = objectId("obj:ring");
const basket = objectId("obj:basket");
const bread = objectId("obj:bread");
const candle = objectId("obj:candle");
const prayerBook = objectId("obj:prayer-book");
const chapelKey = objectId("obj:chapel-key");

// Small helpers to change a world without mutating it.
const moveNpc = (world: WorldState, id: NpcId, location: LocationId): WorldState => {
  const npc = world.npcs[id];
  if (!npc) throw new Error(`no ${id}`);
  return { ...world, npcs: { ...world.npcs, [id]: { ...npc, location } } };
};
const place = (world: WorldState, id: ObjectId, placement: Placement): WorldState => ({
  ...world,
  placements: { ...world.placements, [id]: placement },
});
const setProperties = (world: WorldState, id: ObjectId, properties: object): WorldState => {
  const object = world.objects[id];
  if (!object) throw new Error(`no ${id}`);
  return {
    ...world,
    objects: {
      ...world.objects,
      [id]: { ...object, properties: { ...object.properties, ...properties } },
    },
  };
};
const say = (
  world: WorldState,
  who: NpcId | typeof PLAYER,
  where: LocationId,
  minute: number,
  text: string,
) =>
  appendEvent(world, {
    type: "said",
    time: { day: 1, minute },
    actorId: who,
    locationId: where,
    text,
    toId: null,
  } satisfies NewEvent);
const thinkAt = (world: WorldState, id: NpcId, minute: number): WorldState => {
  const npc = world.npcs[id];
  if (!npc) throw new Error(`no ${id}`);
  return { ...world, npcs: { ...world.npcs, [id]: { ...npc, lastThinkAt: { day: 1, minute } } } };
};

describe("perceive: what an actor sees", () => {
  const world = moveNpc(starterWorld(), mara, chapel);

  it("reports time, time of day, place, and the NPC's own state", () => {
    const seen = perceive(world, mara);
    expect(seen.time).toEqual({ day: 1, minute: 360 });
    expect(seen.timeOfDay).toBe("dawn");
    expect(seen.location).toBe(chapel);
    expect(seen.self).toBe(world.npcs[mara]);
  });

  it("lists the visible objects in the room, sorted, without the contents of the locked reliquary", () => {
    expect(perceive(world, mara).objectsHere).toEqual([candle, prayerBook, reliquary]);
  });

  it("never shows hidden objects", () => {
    const atRiver = moveNpc(starterWorld(), tom, river);
    expect(atRiver.placements[ring]).toEqual({ at: river });
    expect(perceive(atRiver, tom).objectsHere).not.toContain(ring);
    expect(visibleObjectsAt(atRiver, river)).toEqual([]);
    const revealed = setProperties(atRiver, ring, { hidden: false });
    expect(perceive(revealed, tom).objectsHere).toEqual([ring]);
  });

  it("hides everything inside a hidden container", () => {
    const hiddenBasket = setProperties(starterWorld(), basket, { hidden: true });
    expect(visibleObjectsAt(hiddenBasket, tavern)).not.toContain(basket);
    expect(visibleObjectsAt(hiddenBasket, tavern)).not.toContain(bread);
  });

  it("hides what is inside a closed container and shows it once the container is open", () => {
    expect(visibleObjectsAt(world, chapel)).not.toContain(relic);
    const unlocked = setProperties(world, reliquary, { locked: false, open: true });
    expect(visibleObjectsAt(unlocked, chapel)).toEqual([candle, prayerBook, relic, reliquary]);
    const unlockedButShut = setProperties(world, reliquary, { locked: false });
    expect(visibleObjectsAt(unlockedButShut, chapel)).not.toContain(relic);
    const lockedOpen = setProperties(world, reliquary, { locked: true, open: true });
    expect(visibleObjectsAt(lockedOpen, chapel)).not.toContain(relic);
  });

  it("shows what is inside a container with no open or closed state, such as a basket", () => {
    expect(visibleObjectsAt(starterWorld(), tavern)).toEqual(
      expect.arrayContaining([basket, bread]),
    );
  });

  it("sees nested containers only when every container on the way is open", () => {
    const nested = place(starterWorld(), basket, { inside: reliquary });
    const moved = place(nested, reliquary, { at: tavern });
    expect(visibleObjectsAt(moved, tavern)).not.toContain(basket);
    expect(visibleObjectsAt(moved, tavern)).not.toContain(bread);
    const opened = setProperties(moved, reliquary, { locked: false, open: true });
    expect(visibleObjectsAt(opened, tavern)).toEqual(
      expect.arrayContaining([reliquary, basket, bread]),
    );
  });

  it("does not list held objects as lying in the room", () => {
    expect(perceive(world, mara).objectsHere).not.toContain(chapelKey);
    const held = place(world, candle, { heldBy: tom });
    expect(perceive(held, mara).objectsHere).not.toContain(candle);
  });

  it("lists what the NPC carries", () => {
    expect(perceive(world, mara).carrying).toEqual([chapelKey]);
    expect(perceive(world, tom).carrying).toEqual([]);
  });

  it("lists everyone else here with what they are doing, never the NPC itself", () => {
    const busy = moveNpc(moveNpc(world, tom, chapel), elda, chapel);
    const withActivity = {
      ...busy,
      npcs: { ...busy.npcs, [tom]: { ...busy.npcs[tom]!, activity: "praying" } },
      player: { ...busy.player, location: chapel },
    };
    expect(perceive(withActivity, mara).actorsHere).toEqual([
      { id: elda, activity: "idle" },
      { id: tom, activity: "praying" },
      { id: PLAYER, activity: "idle" },
    ]);
  });

  it("sees an empty room when alone", () => {
    expect(perceive(world, mara).actorsHere).toEqual([]);
    expect(perceive(moveNpc(world, mara, river), mara).objectsHere).toEqual([]);
  });

  it("includes the player", () => {
    const atSquare = moveNpc(world, mara, square);
    expect(perceive(atSquare, mara).actorsHere).toEqual([{ id: PLAYER, activity: "idle" }]);
  });

  it("throws for an unknown villager and does not change the world", () => {
    expect(() => perceive(world, npcId("npc:nobody"))).toThrow(RangeError);
    const before = structuredClone(world);
    perceive(world, mara);
    expect(world).toEqual(before);
  });
});

describe("perceive: what an actor heard", () => {
  const base = moveNpc(moveNpc(starterWorld(), mara, chapel), tom, chapel);

  it("includes speech at the NPC's location, with speaker, text, and time", () => {
    const world = say(base, tom, chapel, 365, "Morning, Mara.");
    expect(perceive(world, mara).heard).toEqual([
      { eventId: "evt:1", speakerId: tom, text: "Morning, Mara.", time: { day: 1, minute: 365 } },
    ]);
  });

  it("leaves out speech from another location", () => {
    let world = say(base, elda, tavern, 365, "Ale's on the house.");
    world = say(world, elda, square, 366, "Anyone seen Tom?");
    expect(perceive(world, mara).heard).toEqual([]);
  });

  it("leaves out the NPC's own speech and private thoughts", () => {
    let world = say(base, mara, chapel, 365, "Hello.");
    world = appendEvent(world, {
      type: "thought",
      time: { day: 1, minute: 366 },
      actorId: tom,
      locationId: chapel,
      text: "She seems tense.",
    });
    expect(perceive(world, mara).heard).toEqual([]);
  });

  it("includes only speech since the NPC last thought, oldest first", () => {
    let world = say(base, tom, chapel, 360, "old news");
    world = say(world, tom, chapel, 380, "fresh one");
    world = say(world, PLAYER, chapel, 390, "fresh two");
    world = thinkAt(world, mara, 370);
    expect(perceive(world, mara).heard.map((h) => h.text)).toEqual(["fresh one", "fresh two"]);
    expect(perceive(thinkAt(world, mara, 391), mara).heard).toEqual([]);
  });

  it("includes speech from the minute of the last think, which readers can skip by id", () => {
    const world = thinkAt(say(base, tom, chapel, 370, "same minute"), mara, 370);
    expect(perceive(world, mara).heard).toHaveLength(1);
  });

  it("includes everything on record when the NPC has never thought", () => {
    let world = say(base, tom, chapel, 361, "first");
    world = say(world, tom, chapel, 362, "second");
    expect(base.npcs[mara]?.lastThinkAt).toBeNull();
    expect(perceive(world, mara).heard.map((h) => h.text)).toEqual(["first", "second"]);
  });

  it("hears other NPCs' speech separately, based on each one's own last think", () => {
    let world = say(base, mara, chapel, 380, "Welcome.");
    world = thinkAt(thinkAt(world, tom, 385), mara, 0);
    expect(perceive(world, tom).heard).toEqual([]);
    expect(perceive(world, mara).heard).toEqual([]);
    const toTom = say(thinkAt(base, tom, 370), mara, chapel, 380, "Welcome.");
    expect(perceive(toTom, tom).heard.map((h) => h.text)).toEqual(["Welcome."]);
  });
});
