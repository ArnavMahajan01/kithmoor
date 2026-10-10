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
import { markPerceived, perceive, visibleObjectsAt } from "./perception";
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
const sayDraft = (
  who: NpcId | typeof PLAYER,
  where: LocationId,
  minute: number,
  text: string,
): NewEvent => ({
  type: "said",
  time: { day: 1, minute },
  actorId: who,
  locationId: where,
  text,
  toId: null,
});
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
  const texts = (world: WorldState, id: NpcId) => perceive(world, id).heard.map((h) => h.text);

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

  it("returns oldest first and includes the player's speech", () => {
    let world = say(base, tom, chapel, 380, "one");
    world = say(world, PLAYER, chapel, 390, "two");
    expect(texts(world, mara)).toEqual(["one", "two"]);
  });

  it("returns a line of speech once: after markPerceived it is not heard again", () => {
    const world = say(base, tom, chapel, 360, "same minute as everything else");
    const first = perceive(world, mara);
    expect(first.heard).toHaveLength(1);
    const after = markPerceived(world, mara, first);
    expect(perceive(after, mara).heard).toEqual([]);
    expect(perceive(after, mara).eventCursor).toBe(first.eventCursor);
  });

  it("hears only what was said since the last time it was marked", () => {
    let world = say(base, tom, chapel, 360, "old");
    world = markPerceived(world, mara, perceive(world, mara));
    world = say(world, tom, chapel, 360, "new, even in the same minute");
    world = say(world, PLAYER, chapel, 361, "newer");
    expect(texts(world, mara)).toEqual(["new, even in the same minute", "newer"]);
  });

  it("does not lose speech that arrives between perceiving and marking", () => {
    let world = say(base, tom, chapel, 360, "before");
    const looked = perceive(world, mara);
    world = say(world, tom, chapel, 361, "during the slow work");
    world = markPerceived(world, mara, looked);
    expect(texts(world, mara)).toEqual(["during the slow work"]);
  });

  it("hears everything on record for a villager who has never been marked", () => {
    let world = say(base, tom, chapel, 361, "first");
    world = say(world, tom, chapel, 362, "second");
    expect(base.npcs[mara]?.heardUpTo).toBe(0);
    expect(texts(world, mara)).toEqual(["first", "second"]);
  });

  it("keeps a separate cursor for each villager", () => {
    let world = say(base, elda, chapel, 380, "Welcome.");
    world = markPerceived(world, tom, perceive(world, tom));
    expect(texts(world, tom)).toEqual([]);
    expect(texts(world, mara)).toEqual(["Welcome."]);
  });

  it("still works after the log has dropped old events", () => {
    let world = appendEvent(base, { ...sayDraft(tom, chapel, 360, "dropped") }, 2);
    world = appendEvent(world, sayDraft(tom, chapel, 361, "kept one"), 2);
    world = appendEvent(world, sayDraft(tom, chapel, 362, "kept two"), 2);
    expect(texts(world, mara)).toEqual(["kept one", "kept two"]);
    const marked = markPerceived(world, mara, perceive(world, mara));
    expect(marked.npcs[mara]?.heardUpTo).toBe(3);
    expect(texts(marked, mara)).toEqual([]);
  });
});

describe("perceive: eventCursor", () => {
  const base = moveNpc(starterWorld(), mara, chapel);

  it("is 0 for an empty log and the number of the last event otherwise", () => {
    expect(perceive(base, mara).eventCursor).toBe(0);
    const world = say(say(base, tom, tavern, 361, "a"), tom, tavern, 362, "b");
    expect(perceive(world, mara).eventCursor).toBe(2);
  });

  it("counts events at other locations and private thoughts too", () => {
    const world = say(base, elda, tavern, 365, "far away");
    expect(perceive(world, mara).heard).toEqual([]);
    expect(perceive(world, mara).eventCursor).toBe(1);
  });
});

describe("markPerceived", () => {
  const base = say(moveNpc(starterWorld(), mara, chapel), "player", chapel, 360, "Hello");

  it("sets the villager's cursor and leaves everything else alone", () => {
    const marked = markPerceived(base, mara, perceive(base, mara));
    expect(marked.npcs[mara]?.heardUpTo).toBe(1);
    expect(marked.npcs[tom]).toBe(base.npcs[tom]);
    expect({ ...marked, npcs: base.npcs }).toEqual(base);
  });

  it("never moves the cursor backwards, and returns the same world when nothing is new", () => {
    const marked = markPerceived(base, mara, perceive(base, mara));
    const stale = perceive(base, mara);
    expect(markPerceived(marked, mara, stale)).toBe(marked);
  });

  it("rejects an unknown villager and another villager's perception", () => {
    expect(() => markPerceived(base, npcId("npc:nobody"), perceive(base, mara))).toThrow(
      RangeError,
    );
    expect(() => markPerceived(base, tom, perceive(base, mara))).toThrow(RangeError);
  });

  it("does not change the world it was given", () => {
    const before = structuredClone(base);
    markPerceived(base, mara, perceive(base, mara));
    expect(base).toEqual(before);
  });
});
