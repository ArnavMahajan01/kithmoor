import { describe, expect, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import { PLAYER, type ActorId } from "./actors";
import {
  appendEvent,
  EVENT_LOG_CONFIG,
  eventNumber,
  eventsAfter,
  eventsAt,
  eventsBy,
  eventsSince,
} from "./event-log";
import type { NewEvent } from "./events";
import { starterWorld } from "./test-world";

const chapel = locationId("loc:chapel");
const square = locationId("loc:square");
const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const at = (minute: number, day = 1) => ({ day, minute });

const said = (
  actorId: ActorId,
  locationId: typeof chapel,
  minute: number,
  text = "Hi.",
): NewEvent => ({
  type: "said",
  time: at(minute),
  actorId,
  locationId,
  text,
  toId: null,
});

/** Mara (chapel, 6:00), Tom (square, 6:05), Mara (chapel, 6:05), player (square, 6:10). */
function busyWorld() {
  let world = starterWorld();
  world = appendEvent(world, said(mara, chapel, 360, "one"));
  world = appendEvent(world, said(tom, square, 365, "two"));
  world = appendEvent(world, said(mara, chapel, 365, "three"));
  world = appendEvent(world, said(PLAYER, square, 370, "four"));
  return world;
}

const texts = (events: readonly { type: string; text?: string }[]) => events.map((e) => e.text);

describe("appendEvent", () => {
  it("returns a new world with the event added and an id from the counters", () => {
    const world = starterWorld();
    const next = appendEvent(world, said(mara, chapel, 360));
    expect(world.events).toEqual([]);
    expect(world.counters.evt).toBe(0);
    expect(next.events).toHaveLength(1);
    expect(next.events[0]).toMatchObject({ id: "evt:1", type: "said", actorId: "npc:mara" });
    expect(next.counters.evt).toBe(1);
    expect(next).not.toBe(world);
  });

  it("numbers events in order", () => {
    expect(busyWorld().events.map((e) => e.id)).toEqual(["evt:1", "evt:2", "evt:3", "evt:4"]);
  });

  it("keeps the other parts of the world untouched", () => {
    const world = starterWorld();
    const next = appendEvent(world, said(mara, chapel, 360));
    expect(next.npcs).toBe(world.npcs);
    expect(next.graph).toBe(world.graph);
  });

  it("rejects an event older than the last one, but allows the same minute", () => {
    const world = appendEvent(starterWorld(), said(mara, chapel, 400));
    expect(() => appendEvent(world, said(mara, chapel, 399))).toThrow(RangeError);
    expect(appendEvent(world, said(mara, chapel, 400)).events).toHaveLength(2);
  });

  it("drops the oldest events once the log is over its cap", () => {
    let world = starterWorld();
    for (let i = 0; i < 5; i++) world = appendEvent(world, said(mara, chapel, 360 + i, `n${i}`), 3);
    expect(world.events).toHaveLength(3);
    expect(texts(world.events)).toEqual(["n2", "n3", "n4"]);
    expect(world.events.map((e) => e.id)).toEqual(["evt:3", "evt:4", "evt:5"]);
    expect(world.counters.evt).toBe(5);
  });

  it("has a configurable default cap and rejects a bad one", () => {
    expect(EVENT_LOG_CONFIG.maxEvents).toBeGreaterThan(0);
    expect(() => appendEvent(starterWorld(), said(mara, chapel, 360), 0)).toThrow(RangeError);
    expect(() => appendEvent(starterWorld(), said(mara, chapel, 360), 2.5)).toThrow(RangeError);
  });

  it("works with a cap of one", () => {
    let world = starterWorld();
    world = appendEvent(world, said(mara, chapel, 360, "a"), 1);
    world = appendEvent(world, said(mara, chapel, 361, "b"), 1);
    expect(texts(world.events)).toEqual(["b"]);
  });
});

describe("queries", () => {
  const world = busyWorld();

  it("eventsSince returns events from a time onward, in time order", () => {
    expect(texts(eventsSince(world, at(0)))).toEqual(["one", "two", "three", "four"]);
    expect(texts(eventsSince(world, at(365)))).toEqual(["two", "three", "four"]);
    expect(texts(eventsSince(world, at(366)))).toEqual(["four"]);
    expect(eventsSince(world, at(371))).toEqual([]);
    expect(eventsSince(world, at(0, 2))).toEqual([]);
  });

  it("eventsAt returns only events at that location, in time order", () => {
    expect(texts(eventsAt(world, chapel, at(0)))).toEqual(["one", "three"]);
    expect(texts(eventsAt(world, square, at(366)))).toEqual(["four"]);
    expect(eventsAt(world, locationId("loc:river"), at(0))).toEqual([]);
  });

  it("eventsBy returns only that actor's events, in time order", () => {
    expect(texts(eventsBy(world, mara, at(0)))).toEqual(["one", "three"]);
    expect(texts(eventsBy(world, tom, at(0)))).toEqual(["two"]);
    expect(texts(eventsBy(world, PLAYER, at(365)))).toEqual(["four"]);
    expect(eventsBy(world, npcId("npc:elda"), at(0))).toEqual([]);
  });

  it("returns events in non-decreasing time order", () => {
    for (const events of [eventsSince(world, at(0)), eventsAt(world, chapel, at(0))]) {
      for (let i = 1; i < events.length; i++) {
        const [before, after] = [events[i - 1], events[i]];
        expect(before && after && before.time.minute <= after.time.minute).toBe(true);
      }
    }
  });

  it("finds the right start in a long log", () => {
    let long = starterWorld();
    for (let minute = 0; minute < 1000; minute++) {
      long = appendEvent(long, said(mara, chapel, minute, `m${minute}`), 5000);
    }
    expect(eventsSince(long, at(997)).length).toBe(3);
    expect(eventsSince(long, at(0)).length).toBe(1000);
    expect(eventsSince(long, at(1000))).toEqual([]);
  });

  it("does not change the world", () => {
    const before = structuredClone(world);
    eventsSince(world, at(0));
    eventsAt(world, chapel, at(0));
    eventsBy(world, mara, at(0));
    expect(world).toEqual(before);
  });
});

describe("eventNumber and eventsAfter", () => {
  const world = busyWorld();

  it("reads the number out of an event id", () => {
    expect(eventNumber("evt:1" as never)).toBe(1);
    expect(eventNumber("evt:120" as never)).toBe(120);
    expect(() => eventNumber("evt:abc" as never)).toThrow(RangeError);
  });

  it("returns the events numbered higher, oldest first", () => {
    expect(texts(eventsAfter(world, 0))).toEqual(["one", "two", "three", "four"]);
    expect(texts(eventsAfter(world, 2))).toEqual(["three", "four"]);
    expect(eventsAfter(world, 4)).toEqual([]);
    expect(eventsAfter(world, 99)).toEqual([]);
  });

  it("splits events in the same minute by number", () => {
    // "two" and "three" share minute 365; the number still tells them apart.
    expect(texts(eventsAfter(world, 2))).toEqual(["three", "four"]);
  });

  it("works after the log has dropped old events", () => {
    let capped = starterWorld();
    for (let i = 0; i < 6; i++)
      capped = appendEvent(capped, said(mara, chapel, 360 + i, `n${i}`), 3);
    expect(capped.events.map((e) => e.id)).toEqual(["evt:4", "evt:5", "evt:6"]);
    expect(texts(eventsAfter(capped, 0))).toEqual(["n3", "n4", "n5"]);
    expect(texts(eventsAfter(capped, 5))).toEqual(["n5"]);
  });

  it("finds the right start in a long log", () => {
    let long = starterWorld();
    for (let i = 0; i < 1000; i++) long = appendEvent(long, said(mara, chapel, 360, `m${i}`), 5000);
    expect(eventsAfter(long, 997)).toHaveLength(3);
    expect(eventsAfter(long, 0)).toHaveLength(1000);
  });
});
